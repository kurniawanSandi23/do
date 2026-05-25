# backend/app.py
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
import requests  # Menggantikan pustaka library supabase eksternal demi kestabilan sistem
import datetime
import random
import string
import jwt

app = Flask(__name__)
CORS(app)

# Konfigurasi Keamanan Token JWT Skripsi
app.config['SECRET_KEY'] = 'SUPER_SECRET_SECURITY_KEY_AI_SMARTDOOR'

# Pembatasan Rate Limit untuk Menghindari Serangan Brute Force pada Login
limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://"
)

# ── KONFIGURASI SUPABASE REST API CLOUD ────────────────────────────
# Silakan ganti URL dan ANON KEY di bawah ini dengan kredensial proyek Supabase Anda
SUPABASE_URL = "https://gwwxebdmavlmxxcdrlge.supabase.co"
SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd3d3hlYmRtYXZsbXh4Y2RybGdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5ODY1NDUsImV4cCI6MjA5MzU2MjU0NX0.-2atibJjZgzsv1DTmXJpkmofOctrHM854e4mrt6AfNc"

# Header otentikasi wajib untuk menembus gateway API REST Supabase
SUPABASE_HEADERS = {
    "apikey": SUPABASE_ANON_KEY,
    "Authorization": f"Bearer {SUPABASE_ANON_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=representation"
}
# ───────────────────────────────────────────────────────────────────

# Struktur Antrean Sinkronisasi Kamera Global Hardware (RAM Memory)
queue_system = {
    "is_registering": False,
    "target_name": "",
    "status": "IDLE",
    "reason": "",
    "device_ip": ""
}

# Simulasi Penyimpanan Sementara Token Captcha di Memory Server
captcha_storage = {}

def generate_captcha_text(length=5):
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))

# ── ROUTE UTAMA 1: OTENTIKASI & CAPTCHA ANTREAN ────────────────

@app.route('/api/auth/captcha', methods=['GET'])
def get_captcha():
    captcha_text = generate_captcha_text()
    captcha_token = ''.join(random.choices(string.ascii_lowercase + string.digits, k=20))
    
    # Simpan ke storage local server untuk divalidasi saat login
    captcha_storage[captcha_token] = captcha_text
    
    return jsonify({
        "captcha_code": captcha_text,
        "captcha_token": captcha_token
    }), 200

@app.route('/api/auth/login', methods=['POST'])
@limiter.limit("5 per minute") # Batasi percobaan login jika terindikasi brute force
def login_admin():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    user_captcha = data.get('captcha', '').upper()
    captcha_token = data.get('captcha_token')

    # 1. Validasi CAPTCHA terlebih dahulu
    if not captcha_token or captcha_token not in captcha_storage:
        return jsonify({"message": "Sesi verifikasi kadaluarsa. Silakan segarkan CAPTCHA."}), 400
    
    if captcha_storage[captcha_token] != user_captcha:
        # Hapus token lama agar tidak bisa ditembak ulang
        captcha_storage.pop(captcha_token, None)
        return jsonify({"message": "Kode verifikasi CAPTCHA Antrean tidak cocok!"}), 400
    
    # Hapus captcha setelah digunakan demi keamanan
    captcha_storage.pop(captcha_token, None)

    # 2. Verifikasi Kredensial Administrator Skripsi
    if username == 'admin' and password == 'admin123':
        # Generate Secure Token JWT asli untuk Frontend
        token = jwt.encode({
            'user': username,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=2)
        }, app.config['SECRET_KEY'], algorithm='HS256')
        
        return jsonify({
            "success": True,
            "access_token": token
        }), 200
        
    return jsonify({"message": "ID Administrator atau Kata Sandi Salah!"}), 401

# ── ROUTE UTAMA 2: MANAGEMENT DATABASE PENGGUNA & LOGS VIA SUPABASE ──

@app.route('/api/users', methods=['GET'])
def get_users():
    try:
        url = f"{SUPABASE_URL}/rest/v1/users?order=id.desc"
        res = requests.get(url, headers=SUPABASE_HEADERS)
        return jsonify(res.json()), 200
    except Exception as e:
        return jsonify({"message": f"Gagal memuat data Supabase: {str(e)}"}), 500

@app.route('/api/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    try:
        url = f"{SUPABASE_URL}/rest/v1/users?id=eq.{user_id}"
        requests.delete(url, headers=SUPABASE_HEADERS)
        return jsonify({"success": True, "message": "User berhasil dihapus"}), 200
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@app.route('/api/logs', methods=['GET'])
def get_logs():
    try:
        url = f"{SUPABASE_URL}/rest/v1/logs?order=id.desc"
        res = requests.get(url, headers=SUPABASE_HEADERS)
        return jsonify(res.json()), 200
    except Exception as e:
        return jsonify([]), 500

@app.route('/api/notifications', methods=['GET'])
def get_notifications():
    try:
        url = f"{SUPABASE_URL}/rest/v1/notifications?is_read=eq.0&order=id.desc"
        res = requests.get(url, headers=SUPABASE_HEADERS)
        return jsonify(res.json()), 200
    except Exception as e:
        return jsonify([]), 500

@app.route('/api/notifications/read-all', methods=['PUT'])
def mark_notif_read():
    try:
        url = f"{SUPABASE_URL}/rest/v1/notifications?id=neq.0"
        payload = {"is_read": 1}
        requests.patch(url, headers=SUPABASE_HEADERS, json=payload)
        return jsonify({"success": True}), 200
    except Exception as e:
        return jsonify({"message": str(e)}), 500

# ── ROUTE UTAMA 3: JEMBATAN INTEGRASI RASPBERRY PI 4 / VPS ────────────────

@app.route('/api/admin/register-trigger', methods=['POST'])
def register_trigger():
    data = request.json
    queue_system["is_registering"] = True
    queue_system["target_name"] = data.get("nama")
    queue_system["status"] = "PROCESSING"
    queue_system["reason"] = "Menunggu instruksi biometrik wajah di depan perangkat kamera..."
    
    # Titipkan data form sementara di konfigurasi aplikasi
    app.config['TEMP_REGISTER'] = data
    return jsonify({"success": True, "message": "Sinyal pendaftaran dikirim ke antrean cloud hardware."}), 200

@app.route('/api/admin/register-status', methods=['GET'])
def register_status():
    return jsonify(queue_system), 200

@app.route('/api/device/check-trigger', methods=['GET'])
def device_check_trigger():
    return jsonify(queue_system), 200

@app.route('/api/device/register-callback', methods=['POST'])
def device_register_callback():
    data = request.json
    status = data.get("status") # SUCCESS atau FAILED
    
    queue_system["status"] = status
    queue_system["reason"] = data.get("reason")
    queue_system["device_ip"] = data.get("device_ip", request.remote_addr)
    queue_system["is_registering"] = False
    
    # Jika ekstraksi biometrik dari RPi berhasil, rekam ke Supabase Cloud
    if status == "SUCCESS" and 'TEMP_REGISTER' in app.config:
        temp = app.config['TEMP_REGISTER']
        waktu_sekarang = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        try:
            # 1. Masukkan ke tabel users Supabase Cloud via REST API
            user_url = f"{SUPABASE_URL}/rest/v1/users"
            user_data = {
                "nama": temp.get("nama"),
                "email": temp.get("email"),
                "telepon": temp.get("telepon")
            }
            requests.post(user_url, headers=SUPABASE_HEADERS, json=user_data)
            
            # 2. Buat log otomatis pendaftaran sukses via REST API
            log_url = f"{SUPABASE_URL}/rest/v1/logs"
            log_data = {
                "waktu": waktu_sekarang,
                "lokasi": "RASPBERRY_PI",
                "status_liveness": "ASLI",
                "tindakan_hardware": f"REGISTRASI USER: {temp.get('nama').upper()} BERHASIL"
            }
            requests.post(log_url, headers=SUPABASE_HEADERS, json=log_data)
            
        except Exception as e:
            print("Gagal sinkronisasi data callback ke Supabase API:", e)
    
    # Jika gagal (terdeteksi spoofing), buat notifikasi ancaman otomatis di cloud via REST API
    elif status == "FAILED":
        try:
            notif_url = f"{SUPABASE_URL}/rest/v1/notifications"
            notif_data = {
                "tipe": "SPOOFING",
                "message": "Pendaftaran dibatalkan. Kamera mendeteksi manipulasi wajah ilegal!"
            }
            requests.post(notif_url, headers=SUPABASE_HEADERS, json=notif_data)
        except Exception as e:
            print("Gagal membuat notifikasi ancaman ke Supabase API:", e)
        
    return jsonify({"success": True}), 200

@app.route('/api/admin/reset-queue', methods=['POST'])
def reset_queue():
    queue_system["is_registering"] = False
    queue_system["target_name"] = ""
    queue_system["status"] = "IDLE"
    queue_system["reason"] = ""
    return jsonify({"success": True}), 200

if __name__ == '__main__':
    # init_db() -> Dinonaktifkan karena skema tabel dikelola penuh oleh Supabase Cloud Engine
    app.run(host='0.0.0.0', port=5000, debug=True)