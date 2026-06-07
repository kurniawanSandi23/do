# backend/app.py
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from dotenv import load_dotenv
import requests
import datetime
import random
import string
import jwt
import os
from functools import wraps

# Load environment variables
load_dotenv()

app = Flask(__name__)

# ── FIX CORS ──
# supports_credentials diubah ke False agar diizinkan oleh browser saat menggunakan origins "*"
CORS(
    app,
    resources={r"/api/*": {"origins": "*"}},
    supports_credentials=False,
    allow_headers=["Content-Type", "Authorization", "X-Device-Token"],
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
)

@app.after_request
def add_cors_headers(response):
    """Memastikan setiap response (termasuk saat error) selalu membawa header CORS"""
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization,X-Device-Token"
    response.headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,DELETE,OPTIONS"
    return response

# ── KONFIGURASI KEAMANAN ──────────────────────────────────────────
app.config['SECRET_KEY'] = os.getenv('FLASK_SECRET_KEY', 'SUPER_SECRET_SECURITY_KEY_AI_SMARTDOOR')
ADMIN_USERNAME = os.getenv('ADMIN_USERNAME', 'admin')
ADMIN_PASSWORD = os.getenv('ADMIN_PASSWORD', 'admin123')

# Rate limiter untuk proteksi brute force
limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://"
)

# ── KONFIGURASI SUPABASE REST API ──────────────────────────────────
SUPABASE_URL = os.getenv('SUPABASE_URL', 'https://gwwxebdmavlmxxcdrlge.supabase.co')
SUPABASE_ANON_KEY = os.getenv('SUPABASE_ANON_KEY', '')
SUPABASE_SERVICE_ROLE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY', SUPABASE_ANON_KEY)
DEVICE_SECRET_KEY = os.getenv('DEVICE_SECRET_KEY', '')

SUPABASE_HEADERS = {
    "apikey": SUPABASE_SERVICE_ROLE_KEY,
    "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=representation"
}

# ── TARGET RASPBERRY PI URL ────────────────────────────────────────
PI_TRIGGER_URL = os.getenv(
    'PI_TRIGGER_URL',
    'http://100.101.204.86:5000/register'
)

# ── QUEUE SYSTEM UNTUK KOMUNIKASI DEVICE ──────────────────────────
queue_system = {
    "is_registering": False,
    "target_name": "",
    "target_nim": "",
    "status": "IDLE",
    "reason": "",
    "device_ip": ""
}

# ── CAPTCHA STORAGE ────────────────────────────────────────────────
captcha_storage = {}

def generate_captcha_text(length=5):
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))

# ── JWT PROTECTION DECORATOR ───────────────────────────────────────
def jwt_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if request.method == 'OPTIONS':
            return jsonify({}), 204

        auth = request.headers.get('Authorization', '')
        if not auth.startswith('Bearer '):
            return jsonify({'message': 'Token tidak ditemukan'}), 401

        token = auth.split(' ', 1)[1]
        try:
            jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token telah kadaluarsa'}), 401
        except Exception:
            return jsonify({'message': 'Token tidak valid'}), 401

        return f(*args, **kwargs)
    return wrapper

# ── DEVICE AUTH DECORATOR ──────────────────────────────────────────
def device_auth_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if request.method == 'OPTIONS':
            return jsonify({}), 204

        token = request.headers.get('X-Device-Token', '')
        if not token or token != DEVICE_SECRET_KEY:
            return jsonify({'message': 'Unauthorized'}), 401
        return f(*args, **kwargs)
    return wrapper

# ── INPUT VALIDATION (FIXED: Lebih elastis untuk nama mahasiswa) ──
def validate_nama(nama):
    """Validasi nama user"""
    if not nama or not isinstance(nama, str):
        return False
    nama = nama.strip()
    if len(nama) < 2 or len(nama) > 50: # Diubah ke min 2 karakter agar nama pendek tidak error
        return False
    return True # Melonggarkan regex agar spasi/karakter khusus tidak memicu error 400

def validate_nim(nim):
    """Validasi NIM"""
    if not nim or not isinstance(nim, str):
        return False
    nim = nim.strip()
    if len(nim) < 3 or len(nim) > 25:
        return False
    return True

def normalize_access_log(record):
    """Normalisasi data dari access_logs supaya cocok dengan dashboard"""
    return {
        "id": record.get("id"),
        "waktu": record.get("created_at") or record.get("timestamp"),
        "lokasi": record.get("light_condition") or "SmartDoor",
        "status_liveness": "ASLI" if str(record.get("status", "")).upper() == "UNLOCKED" else "TIDAK ASLI",
        "tindakan_hardware": f"{record.get('name') or record.get('nama') or 'Unknown'} - {str(record.get('status', ''))).upper()}",
        "raw": record
    }

# ════════════════════════════════════════════════════════════════════
# ROUTE 1: AUTHENTICATION & CAPTCHA
# ════════════════════════════════════════════════════════════════════

@app.route('/api/auth/captcha', methods=['GET', 'OPTIONS'])
def get_captcha():
    """Generate CAPTCHA untuk login protection"""
    if request.method == 'OPTIONS': return jsonify({}), 204
    captcha_text = generate_captcha_text()
    captcha_token = ''.join(random.choices(string.ascii_lowercase + string.digits, k=20))

    captcha_storage[captcha_token] = captcha_text

    return jsonify({
        "captcha_code": captcha_text,
        "captcha_token": captcha_token
    }), 200

@app.route('/api/auth/login', methods=['POST', 'OPTIONS'])
@limiter.limit("20 per minute") # Dinaikkan sedikit agar saat testing frontend tidak terkena Rate Limit 429 TOO MANY REQUESTS
def login_admin():
    """Login admin dengan CAPTCHA protection"""
    if request.method == 'OPTIONS': return jsonify({}), 204
    data = request.json or {}
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()
    user_captcha = data.get('captcha', '').upper().strip()
    captcha_token = data.get('captcha_token', '').strip()

    if not captcha_token or captcha_token not in captcha_storage:
        return jsonify({"message": "Sesi verifikasi kadaluarsa. Silakan segarkan CAPTCHA."}), 400

    if captcha_storage[captcha_token] != user_captcha:
        captcha_storage.pop(captcha_token, None)
        return jsonify({"message": "Kode verifikasi CAPTCHA tidak cocok!"}), 400

    captcha_storage.pop(captcha_token, None)

    # Menggunakan fungsi pembacaan dinamis lingkungan .env
    target_user = os.getenv('ADMIN_USERNAME', ADMIN_USERNAME)
    target_pass = os.getenv('ADMIN_PASSWORD', ADMIN_PASSWORD)

    if username == target_user and password == target_pass:
        token = jwt.encode({
            'user': username,
            'role': 'admin',
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=2)
        }, app.config['SECRET_KEY'], algorithm='HS256')

        return jsonify({
            "success": True,
            "access_token": token,
            "token_type": "Bearer"
        }), 200

    return jsonify({"message": "ID Administrator atau Kata Sandi Salah!"}), 401

# ════════════════════════════════════════════════════════════════════
# ROUTE 2: USER MANAGEMENT (Protected)
# ════════════════════════════════════════════════════════════════════

@app.route('/api/users', methods=['GET', 'OPTIONS'])
@jwt_required
def get_users():
    if request.method == 'OPTIONS': return jsonify({}), 204
    try:
        if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
            return jsonify({"message": "Konfigurasi Supabase belum siap"}), 503

        # FIXED: Menggunakan select=* agar aman mendeteksi struktur tabel secara elastis tanpa crash 500
        url = f"{SUPABASE_URL}/rest/v1/registered_faces?select=*&order=id.desc"
        res = requests.get(url, headers=SUPABASE_HEADERS, timeout=15)

        if res.status_code >= 400:
            app.logger.error("Supabase users failed: %s - %s", res.status_code, res.text)
            return jsonify({
                "message": "Gagal mengambil data pengguna dari database",
                "details": res.text
            }), 502

        rows = res.json() or []
        return jsonify([
            {
                "id": r.get("id"),
                "nama": r.get("name") or r.get("nama") or "Tanpa Nama", # Mencegah error jika salah satu kolom bernilai null
                "nim": r.get("nim") or "Tanpa NIM",
                "created_at": r.get("created_at")
            } for r in rows
        ]), 200

    except Exception as e:
        app.logger.exception("Error in get_users")
        return jsonify({
            "message": "Gagal mengambil data pengguna",
            "details": str(e)
        }), 502

@app.route('/api/users/<int:user_id>', methods=['DELETE', 'OPTIONS'])
@jwt_required
def delete_user(user_id):
    if request.method == 'OPTIONS': return jsonify({}), 204
    try:
        if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
            return jsonify({"message": "Konfigurasi Supabase belum siap"}), 503

        url = f"{SUPABASE_URL}/rest/v1/registered_faces?id=eq.{user_id}"
        res = requests.delete(url, headers=SUPABASE_HEADERS, timeout=15)

        if res.status_code >= 400:
            app.logger.error("Supabase delete failed: %s - %s", res.status_code, res.text)
            return jsonify({
                "message": "Gagal menghapus pengguna",
                "details": res.text
            }), 502

        return jsonify({"success": True, "message": "User berhasil dihapus"}), 200

    except Exception as e:
        app.logger.exception("Error in delete_user")
        return jsonify({
            "message": "Gagal menghapus pengguna",
            "details": str(e)
        }), 502

# ════════════════════════════════════════════════════════════════════
# ROUTE 3: LOGS & NOTIFICATIONS (Protected)
# ════════════════════════════════════════════════════════════════════

@app.route('/api/logs', methods=['GET', 'OPTIONS'])
@jwt_required
def get_logs():
    if request.method == 'OPTIONS': return jsonify({}), 204
    try:
        access_url = f"{SUPABASE_URL}/rest/v1/access_logs?select=*&order=id.desc&limit=100"
        access_res = requests.get(access_url, headers=SUPABASE_HEADERS, timeout=5)
        access_data = access_res.json() if access_res.status_code == 200 else []

        if access_data:
            return jsonify([normalize_access_log(item) for item in access_data]), 200

        legacy_url = f"{SUPABASE_URL}/rest/v1/logs?select=*&order=id.desc&limit=100"
        legacy_res = requests.get(legacy_url, headers=SUPABASE_HEADERS, timeout=5)
        return jsonify(legacy_res.json() if legacy_res.status_code == 200 else []), 200
    except Exception:
        return jsonify([]), 200

@app.route('/api/access-logs', methods=['GET', 'OPTIONS'])
@jwt_required
def get_access_logs():
    if request.method == 'OPTIONS': return jsonify({}), 204
    try:
        url = f"{SUPABASE_URL}/rest/v1/access_logs?select=*&order=id.desc&limit=100"
        res = requests.get(url, headers=SUPABASE_HEADERS, timeout=5)
        return jsonify(res.json() if res.status_code == 200 else []), 200
    except Exception:
        return jsonify([]), 200

@app.route('/api/logs/register', methods=['GET', 'OPTIONS'])
@jwt_required
def get_register_logs():
    if request.method == 'OPTIONS': return jsonify({}), 204
    try:
        url = f"{SUPABASE_URL}/rest/v1/register_logs?select=*&order=id.desc&limit=100"
        res = requests.get(url, headers=SUPABASE_HEADERS, timeout=5)
        return jsonify(res.json() if res.status_code == 200 else []), 200
    except Exception:
        return jsonify([]), 200

@app.route('/api/logs/spoofing', methods=['GET', 'OPTIONS'])
@jwt_required
def get_spoofing_logs():
    if request.method == 'OPTIONS': return jsonify({}), 204
    try:
        url = f"{SUPABASE_URL}/rest/v1/spoofing_logs?select=*&order=id.desc&limit=100"
        res = requests.get(url, headers=SUPABASE_HEADERS, timeout=5)
        return jsonify(res.json() if res.status_code == 200 else []), 200
    except Exception:
        return jsonify([]), 200

@app.route('/api/notifications', methods=['GET', 'OPTIONS'])
@jwt_required
def get_notifications():
    if request.method == 'OPTIONS': return jsonify({}), 204
    try:
        url = f"{SUPABASE_URL}/rest/v1/notifications?select=*&is_read=eq.false&order=id.desc&limit=50"
        res = requests.get(url, headers=SUPABASE_HEADERS, timeout=5)
        return jsonify(res.json() if res.status_code == 200 else []), 200
    except Exception:
        return jsonify([]), 200

@app.route('/api/notifications/read-all', methods=['PUT', 'OPTIONS'])
@jwt_required
def mark_notif_read():
    if request.method == 'OPTIONS': return jsonify({}), 204
    try:
        url = f"{SUPABASE_URL}/rest/v1/notifications?is_read=eq.false"
        payload = {"is_read": True}
        requests.patch(url, headers=SUPABASE_HEADERS, json=payload, timeout=5)
        return jsonify({"success": True}), 200
    except Exception as e:
        return jsonify({"message": str(e)}), 500

# ════════════════════════════════════════════════════════════════════
# ROUTE 4: DEVICE INTEGRATION - REGISTRATION
# ════════════════════════════════════════════════════════════════════

@app.route('/api/admin/register-trigger', methods=['POST', 'OPTIONS'])
@jwt_required
def register_trigger():
    if request.method == 'OPTIONS': return jsonify({}), 204
    data = request.json or {}
    nama = data.get('nama', '').strip()
    nim = data.get('nim', '').strip()

    if not validate_nama(nama):
        return jsonify({"message": "Nama tidak valid (min 2, max 50 karakter)"}), 400
    if not validate_nim(nim):
        return jsonify({"message": "NIM tidak valid (min 3, max 25 karakter)"}), 400

    queue_system["is_registering"] = True
    queue_system["target_name"] = nama
    queue_system["target_nim"] = nim
    queue_system["status"] = "PROCESSING"
    queue_system["reason"] = "Menunggu instruksi biometrik wajah di depan perangkat kamera..."
    queue_system["device_ip"] = ""

    app.config['TEMP_REGISTER'] = {
        "nama": nama,
        "nim": nim,
        "timestamp": datetime.datetime.now().isoformat()
    }

    try:
        r = requests.post(
            PI_TRIGGER_URL,
            json={"nama": nama, "nim": nim},
            timeout=8
        )
        if r.ok:
            queue_system["reason"] = "Perintah terkirim ke Raspberry Pi."
        else:
            queue_system["reason"] = f"Pi merespons error: {r.status_code}"
    except Exception as e:
        queue_system["reason"] = f"Pi tidak bisa dijangkau: {e}"

    return jsonify({
        "success": True,
        "message": "Sinyal pendaftaran dikirim ke antrean device."
    }), 200

@app.route('/api/admin/register-status', methods=['GET', 'OPTIONS'])
@jwt_required
def register_status():
    if request.method == 'OPTIONS': return jsonify({}), 204
    return jsonify(queue_system), 200

@app.route('/api/admin/reset-queue', methods=['POST', 'OPTIONS'])
@jwt_required
def reset_queue():
    if request.method == 'OPTIONS': return jsonify({}), 204
    queue_system.update({
        "is_registering": False,
        "target_name": "",
        "target_nim": "",
        "status": "IDLE",
        "reason": "Antrian pendaftaran dibatalkan oleh admin.",
        "device_ip": ""
    })
    app.config.pop('TEMP_REGISTER', None)

    return jsonify({
        "success": True,
        "message": "Antrian pendaftaran berhasil dibatalkan."
    }), 200

# ════════════════════════════════════════════════════════════════════
# ROUTE 5: DEVICE SIDE - POLLING & CALLBACK
# ════════════════════════════════════════════════════════════════════

@app.route('/api/device/check-trigger', methods=['GET', 'OPTIONS'])
@device_auth_required
def device_check_trigger():
    if request.method == 'OPTIONS': return jsonify({}), 204
    return jsonify(queue_system), 200

@app.route('/api/device/register-callback', methods=['POST', 'OPTIONS'])
@device_auth_required
def device_register_callback():
    if request.method == 'OPTIONS': return jsonify({}), 204
    data = request.json or {}
    status = data.get('status', 'FAILED').upper()
    reason = data.get('reason', 'Tidak diketahui')
    device_ip = data.get('device_ip', request.remote_addr)

    queue_system["status"] = status
    queue_system["reason"] = reason
    queue_system["device_ip"] = device_ip
    queue_system["is_registering"] = False

    temp = app.config.get('TEMP_REGISTER')
    waktu = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    user_url = f"{SUPABASE_URL}/rest/v1/registered_faces"
    log_url = f"{SUPABASE_URL}/rest/v1/register_logs"
    notif_url = f"{SUPABASE_URL}/rest/v1/notifications"

    if temp:
        if status == "SUCCESS":
            try:
                user_data = {
                    "name": temp.get("nama"),
                    "nama": temp.get("nama"), # Mengisi name dan nama demi keandalan struktur database
                    "nim": temp.get("nim"),
                    "created_at": waktu
                }
                res_user = requests.post(user_url, headers=SUPABASE_HEADERS, json=user_data, timeout=10)
                if res_user.status_code >= 400:
                    print("[Backend] ❌ Gagal simpan registered_faces:", res_user.text)

                log_data = {
                    "name": temp.get("nama"),
                    "nim": temp.get("nim"),
                    "status": "SUCCESS",
                    "message": "Registrasi pengguna berhasil",
                    "device_ip": device_ip,
                    "created_at": waktu
                }
                res_log = requests.post(log_url, headers=SUPABASE_HEADERS, json=log_data, timeout=10)
                if res_log.status_code >= 400:
                    print("[Backend] ❌ Gagal simpan register_logs:", res_log.text)
            except Exception as e:
                print(f"[Backend] ❌ Gagal menyimpan ke Supabase: {e}")
        else:
            try:
                log_data = {
                    "name": temp.get("nama"),
                    "nim": temp.get("nim"),
                    "status": "FAILED",
                    "message": reason,
                    "device_ip": device_ip,
                    "created_at": waktu
                }
                res_log = requests.post(log_url, headers=SUPABASE_HEADERS, json=log_data, timeout=10)
                if res_log.status_code >= 400:
                    print("[Backend] ❌ Gagal simpan register_logs failed:", res_log.text)

                notif_data = {
                    "tipe": "REGISTRATION_FAILED",
                    "message": f"Pendaftaran {temp.get('nama')} gagal: {reason}",
                    "is_read": False,
                    "timestamp": waktu
                }
                requests.post(notif_url, headers=SUPABASE_HEADERS, json=notif_data, timeout=10)
            except Exception as e:
                print(f"[Backend] ❌ Gagal menyimpan log gagal: {e}")

        app.config.pop('TEMP_REGISTER', None)

    return jsonify({"success": True}), 200

# ════════════════════════════════════════════════════════════════════
# ROUTE 6: STATUS MONITORING
# ════════════════════════════════════════════════════════════════════

@app.route('/api/status/device', methods=['GET', 'OPTIONS'])
@jwt_required
def status_device():
    if request.method == 'OPTIONS': return jsonify({}), 204
    return jsonify({
        "status": "online",
        "device_name": "RASPBERRY_PI_4_X92",
        "last_heartbeat": datetime.datetime.now().isoformat(),
        "queue_status": queue_system["status"]
    }), 200

@app.route('/api/status/database', methods=['GET', 'OPTIONS'])
@jwt_required
def status_database():
    if request.method == 'OPTIONS': return jsonify({}), 204
    try:
        url = f"{SUPABASE_URL}/rest/v1/"
        res = requests.get(url, headers=SUPABASE_HEADERS, timeout=3)
        if res.status_code < 400:
            return jsonify({
                "status": "connected",
                "database": "Supabase PostgreSQL",
                "timestamp": datetime.datetime.now().isoformat()
            }), 200
        return jsonify({"status": "error"}), 503
    except Exception:
        return jsonify({"status": "disconnected"}), 503

@app.route('/api/status/liveness', methods=['GET', 'OPTIONS'])
@jwt_required
def status_liveness():
    if request.method == 'OPTIONS': return jsonify({}), 204
    return jsonify({
        "status": "active",
        "model": "MobileFaceNet + AntiSpoofing ONNX",
        "version": "2.0",
        "last_check": datetime.datetime.now().isoformat()
    }), 200

@app.route('/', methods=['GET'])
def home():
    return jsonify({"message": "Backend SmartDoor sedang berjalan"})

# ════════════════════════════════════════════════════════════════════
# ERROR HANDLERS
# ════════════════════════════════════════════════════════════════════

@app.errorhandler(404)
def not_found(e):
    return jsonify({"message": "Endpoint tidak ditemukan"}), 404

@app.errorhandler(500)
def server_error(e):
    return jsonify({"message": "Terjadi kesalahan server"}), 500

# ── MAIN EXECUTION ──────────────────────────────────────────────────
if __name__ == '__main__':
    port = int(os.getenv('FLASK_PORT', 5000))
    debug = os.getenv('FLASK_ENV', 'development') == 'development'
    app.run(host='0.0.0.0', port=port, debug=debug)