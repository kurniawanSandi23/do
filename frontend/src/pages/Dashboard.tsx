// frontend/src/pages/Dashboard.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api'; // Menggunakan instance API terpusat yang membawa Token JWT
import { 
  LayoutDashboard, Cpu, Activity, LogOut, Radio, 
  ShieldCheck, DoorOpen, Users, FileSpreadsheet, 
  Camera, ScanFace, Trash2, ShieldX, Mail, Phone, User,
  Bell, ShieldAlert
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const mockChartData = [
  { waktu: '09:00', Liveness: 14, Spoofing: 0 },
  { waktu: '11:00', Liveness: 28, Spoofing: 1 },
  { waktu: '13:00', Liveness: 42, Spoofing: 3 },
  { waktu: '15:00', Liveness: 21, Spoofing: 0 },
  { waktu: '17:00', Liveness: 38, Spoofing: 2 },
];

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'register' | 'pengguna' | 'log'>('dashboard');

  // State Notifikasi & Data Monitoring
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [notifikasis, setNotifikasis] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  
  // State Form Input Register Wajah IoT
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [telepon, setTelepon] = useState('');
  const [registerMessage, setRegisterMessage] = useState('');

  // State Integrasi Antrean Real-Time Cloud RPi
  const [queueStatus, setQueueStatus] = useState({
    is_registering: false,
    target_name: "",
    status: "IDLE",       // IDLE, PROCESSING, SUCCESS, FAILED
    reason: "",
    device_ip: ""
  });

  const unreadCount = notifikasis.filter(n => !n.is_read).length;

  // Polling Efek untuk melacak respon eksekusi kamera Raspberry Pi
  useEffect(() => {
    const interval = setInterval(() => {
      API.get('/admin/register-status')
        .then(res => setQueueStatus(res.data))
        .catch(err => console.error("Koneksi Flask Putus:", err));
    }, 1000); // Sinkronisasi setiap 1 detik
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeTab === 'pengguna') fetchUsers();
    if (activeTab === 'log') fetchLogs();
    fetchNotifications();
  }, [activeTab]);

  const fetchUsers = async () => {
    try { const res = await API.get('/users'); setUsers(res.data); } catch(e) {}
  };

  const fetchLogs = async () => {
    try { const res = await API.get('/logs'); setLogs(res.data); } catch(e) {}
  };

  const fetchNotifications = async () => {
    try { const res = await API.get('/notifications'); setNotifikasis(res.data); } catch(e) {}
  };

  const handleMarkAllAsRead = async () => {
    try { await API.put('/notifications/read-all'); fetchNotifications(); } catch(e) {}
  };

  const handleDeleteUser = async (id: number) => {
    try { await API.delete(`/users/${id}`); fetchUsers(); } catch(e) {}
  };

  // Memicu Sinyal Pendaftaran ke Raspberry Pi melalui Server Backend
  const handleTriggerIoTRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      setRegisterMessage("Nama lengkap wajib diisi!");
      return;
    }
    setRegisterMessage("Mengirim instruksi ke antrean cloud hardware...");
    try {
      const res = await API.post('/admin/register-trigger', {
        nama: nama.trim(), email: email.trim(), telepon: telepon.trim()
      });
      if(res.data.success) {
        setRegisterMessage(res.data.message);
      }
    } catch (error) {
      setRegisterMessage("Gagal menyambungkan perintah ke IoT.");
    }
  };

  const handleResetQueueSystem = async () => {
    try {
      await API.post('/admin/reset-queue');
      setNama(''); setEmail(''); setTelepon(''); setRegisterMessage('');
    } catch(e) {}
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate('/login'); // Diarahkan kembali ke halaman /login
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col md:flex-row font-sans select-none">
      
      {/* SIDEBAR DASHBOARD COMPONENT */}
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 p-5 bg-slate-900/40 backdrop-blur-md flex flex-col justify-between shrink-0 z-20">
        <div>
          <div className="flex items-center gap-3 mb-8 pb-4 border-b border-slate-800">
            <Cpu className="text-cyan-400 w-6 h-6 animate-pulse" />
            <span className="font-black tracking-widest text-xs font-mono">SMART DOOR LOCK AI</span>
          </div>
          
          <nav className="space-y-2">
            <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[11px] font-bold tracking-wider uppercase transition-all ${activeTab === 'dashboard' ? 'text-cyan-400 bg-blue-500/10 border border-cyan-500/30' : 'text-slate-400 hover:text-white'}`}>
              <LayoutDashboard size={14}/> 1. Monitor Realtime
            </button>
            <button onClick={() => setActiveTab('register')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[11px] font-bold tracking-wider uppercase transition-all ${activeTab === 'register' ? 'text-cyan-400 bg-blue-500/10 border border-cyan-500/30' : 'text-slate-400 hover:text-white'}`}>
              <ScanFace size={14}/> 2. Daftar Wajah User
            </button>
            <button onClick={() => setActiveTab('pengguna')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[11px] font-bold tracking-wider uppercase transition-all ${activeTab === 'pengguna' ? 'text-cyan-400 bg-blue-500/10 border border-cyan-500/30' : 'text-slate-400 hover:text-white'}`}>
              <Users size={14}/> 3. Kelola Pengguna
            </button>
            <button onClick={() => setActiveTab('log')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[11px] font-bold tracking-wider uppercase transition-all ${activeTab === 'log' ? 'text-cyan-400 bg-blue-500/10 border border-cyan-500/30' : 'text-slate-400 hover:text-white'}`}>
              <FileSpreadsheet size={14}/> 4. Log Akses Pintu
            </button>
          </nav>
        </div>
        <button onClick={handleLogout} className="mt-8 w-full flex items-center gap-3 text-red-400 hover:bg-red-500/10 px-4 py-2.5 border border-transparent hover:border-red-500/20 rounded-xl text-[11px] font-bold tracking-widest uppercase transition-all">
          <LogOut size={14}/> LOGOUT SYSTEM
        </button>
      </aside>

      {/* AREA MONITORING KONTEN UTAMA */}
      <main className="flex-1 p-5 md:p-8 overflow-y-auto space-y-6">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-800 pb-4 gap-4">
          <div>
            <h1 className="text-lg font-black tracking-widest uppercase">MONITORING SYSTEM AI <span className="text-cyan-400">{activeTab}</span></h1>
            <p className="text-[10px] text-slate-400 mt-0.5 font-mono">NODE MONITOR: <span className="text-green-400 font-bold">RASPBERRY_PI_4_X92</span></p>
          </div>
          
          <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
            <div className="px-3 py-1.5 rounded-xl border border-slate-800 text-[10px] font-mono flex items-center gap-2 bg-slate-900/50">
              <Radio size={12} className="text-green-400 animate-ping" />
              <span>SINKRONISASI AKTIF</span>
            </div>

            <div className="relative">
              <button onClick={() => setShowNotifPanel(!showNotifPanel)} className={`p-2 rounded-xl border transition-all ${unreadCount > 0 ? 'bg-red-950/20 border-red-500 text-red-500 animate-pulse' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                <Bell size={16} />
              </button>
              {showNotifPanel && (
                <div className="absolute right-0 mt-3 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden text-xs">
                  <div className="p-3 bg-slate-950 border-b border-slate-800 flex justify-between items-center font-bold">
                    <span className="text-red-400 uppercase">Ancaman Keamanan</span>
                    <button onClick={handleMarkAllAsRead} className="text-[10px] text-cyan-400 hover:underline">BACA SEMUA</button>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-800">
                    {notifikasis.map(n => (
                      <div key={n.id} className="p-3 bg-slate-900/50">
                        <span className="text-[9px] bg-red-500/10 text-red-400 px-1.5 py-0.5 rounded font-bold uppercase font-mono">{n.tipe}</span>
                        <p className="text-slate-300 mt-1 font-mono text-[11px]">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* CONTROLLER DISPLAY TAB 1: MONITOR REALTIME */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/30">
                <div className="text-slate-400 text-[10px] uppercase font-bold">Total User Akses</div>
                <div className="text-xl font-extrabold mt-1">{users.length} <span className="text-[10px] font-normal text-slate-500">Terdaftar</span></div>
              </div>
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/30">
                <div className="text-slate-400 text-[10px] uppercase font-bold">Status Selenoid Pintu</div>
                <div className="text-xl font-extrabold mt-1 text-green-400 flex items-center gap-1"><DoorOpen size={16}/> LOCK SECURE</div>
              </div>
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/30">
                <div className="text-slate-400 text-[10px] uppercase font-bold">AI Liveness Rate</div>
                <div className="text-xl font-extrabold mt-1 text-purple-400">98.2% <span className="text-[10px] font-normal text-slate-500">Akurasi</span></div>
              </div>
              <div className="p-4 rounded-xl border border-red-500/30 bg-slate-900/30 shadow-[0_0_15px_rgba(239,68,68,0.05)]">
                <div className="text-slate-400 text-[10px] uppercase font-bold">Spoofing Terblokir</div>
                <div className="text-xl font-extrabold mt-1 text-red-400">5 <span className="text-[10px] font-normal text-slate-500">Serangan</span></div>
              </div>
            </section>

            <section className="p-4 rounded-xl border border-slate-800 bg-slate-900/20">
              <h3 className="text-xs font-bold uppercase tracking-wider mb-4 flex items-center gap-2"><Activity size={14} className="text-cyan-400"/> Grafik Riwayat Aktivitas Deteksi Wajah</h3>
              <div className="h-56 w-full font-mono text-[11px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mockChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" />
                    <XAxis dataKey="waktu" stroke="#475569" />
                    <YAxis stroke="#475569" />
                    <Tooltip contentStyle={{ backgroundColor: '#090d16', borderColor: '#1e293b' }} />
                    <Line type="monotone" name="Liveness" dataKey="Liveness" stroke="#22d3ee" strokeWidth={2} />
                    <Line type="monotone" name="Spoofing" dataKey="Spoofing" stroke="#f43f5e" strokeWidth={1.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        )}

        {/* CONTROLLER DISPLAY TAB 2: REGISTER HARDWARE KAMERA PI */}
        {activeTab === 'register' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/30 lg:col-span-5 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 border-b border-slate-800 pb-2">1. Identitas User & Pemicu Antrean</h3>
                <form onSubmit={handleTriggerIoTRegister} className="space-y-3 font-mono text-xs">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Nama Lengkap Pengguna</label>
                    <div className="relative">
                      <User className="absolute left-3 top-2 text-slate-500 w-4 h-4" />
                      <input type="text" value={nama} onChange={(e) => setNama(e.target.value)} disabled={queueStatus.status === "PROCESSING"} placeholder="Contoh: Ahmad" className="w-full pl-9 pr-4 py-1.5 bg-slate-950 border border-slate-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white disabled:opacity-40" required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Alamat Email Notifikasi</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2 text-slate-500 w-4 h-4" />
                      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={queueStatus.status === "PROCESSING"} placeholder="ahmad@domain.com" className="w-full pl-9 pr-4 py-1.5 bg-slate-950 border border-slate-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white disabled:opacity-40" required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Nomor Telepon WA</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-2 text-slate-500 w-4 h-4" />
                      <input type="tel" value={telepon} onChange={(e) => setTelepon(e.target.value)} disabled={queueStatus.status === "PROCESSING"} placeholder="0812XXXXXXXX" className="w-full pl-9 pr-4 py-1.5 bg-slate-950 border border-slate-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white disabled:opacity-40" required />
                    </div>
                  </div>
                  {queueStatus.status === "IDLE" && (
                    <button type="submit" className="w-full py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold uppercase text-[10px] tracking-widest rounded-xl transition-all shadow-md active:scale-95">
                      KIRIM SINYAL TRIGGER REKONSILIASI
                    </button>
                  )}
                </form>
              </div>

              {registerMessage && <p className="p-2 bg-slate-950 border border-slate-800 rounded-lg text-[10px] text-slate-300 font-mono italic">{registerMessage}</p>}
            </div>

            {/* LIVE RADAR MONITORING HARDWARE CAM SINKRONISASI */}
            <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/30 lg:col-span-7 flex flex-col min-h-[340px] relative justify-between">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2"><Camera size={14} className="text-cyan-400"/> 2. Status Antrean Sinkronisasi IoT Wajah</h3>
                {queueStatus.status === "PROCESSING" && <span className="text-[9px] bg-red-500/20 border border-red-500/30 text-red-400 px-2 py-0.5 rounded font-bold animate-pulse">HARDWARE CAM ACTIVE</span>}
              </div>

              <div className="flex-1 my-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col items-center justify-center p-6 text-center relative overflow-hidden min-h-[220px]">
                {queueStatus.status === "IDLE" ? (
                  <>
                    <ShieldX size={36} className="text-slate-600 mb-2" />
                    <h4 className="text-xs font-bold tracking-wider font-mono uppercase text-slate-400">Kamera IoT Standby</h4>
                    <p className="text-[10px] text-slate-500 max-w-xs mt-1 font-mono">Silakan isi formulir identitas pengguna di panel kiri untuk membuka jalur transmisi dan memicu sensor kamera Raspberry Pi.</p>
                  </>
                ) : queueStatus.status === "PROCESSING" ? (
                  <>
                    <div className="w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mb-3" />
                    <h4 className="text-xs font-bold tracking-wider font-mono text-cyan-400 uppercase">MEMPROSES WAJAH: {queueStatus.target_name}</h4>
                    <p className="text-[10px] text-slate-400 max-w-xs mt-1 font-mono">{queueStatus.reason}</p>
                  </>
                ) : queueStatus.status === "SUCCESS" ? (
                  <>
                    <ShieldCheck size={40} className="text-green-400 mb-2 animate-bounce" />
                    <h4 className="text-xs font-bold tracking-wider font-mono text-green-400 uppercase">REGISTRASI BERHASIL DISIMPAN</h4>
                    <p className="text-[10px] text-slate-400 max-w-xs mt-1 font-mono">IP Pelapor: {queueStatus.device_ip}</p>
                    <button onClick={handleResetQueueSystem} className="mt-4 px-4 py-1.5 bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg text-[10px] font-bold uppercase tracking-wide hover:bg-green-500 hover:text-slate-950 transition-all">SELESAI</button>
                  </>
                ) : (
                  <>
                    <ShieldAlert size={40} className="text-red-500 mb-2" />
                    <h4 className="text-xs font-bold tracking-wider font-mono text-red-500 uppercase">REGISTRASI GAGAL!</h4>
                    <p className="text-[10px] text-red-400 max-w-xs mt-1 font-mono">Alasan: {queueStatus.reason}</p>
                    <button onClick={handleResetQueueSystem} className="mt-4 px-4 py-1.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-[10px] font-bold uppercase tracking-wide hover:bg-red-500 hover:text-white transition-all">RESET SISTEM</button>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {/* CONTROLLER DISPLAY TAB 3: KELOLA PENGGUNA */}
        {activeTab === 'pengguna' && (
          <section className="p-4 rounded-xl border border-slate-800 bg-slate-900/20">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-4 flex items-center gap-2"><Users size={14} className="text-cyan-400"/> Manajemen Hak Akses Pengguna Terdaftar</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 uppercase tracking-wider">NAMA PENGGUNA</th>
                    <th className="pb-3 uppercase tracking-wider">EMAIL ALERTI</th>
                    <th className="pb-3 uppercase tracking-wider">NOMOR TELEPON</th>
                    <th className="pb-3 uppercase tracking-wider text-center">TINDAKAN ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40 text-slate-200">
                  {users.map(u => (
                    <tr key={u.id}>
                      <td className="py-2.5 font-bold">{u.nama}</td>
                      <td className="py-2.5 text-slate-400">{u.email}</td>
                      <td className="py-2.5 text-slate-400">{u.telepon}</td>
                      <td className="py-2.5 text-center">
                        <button onClick={() => handleDeleteUser(u.id)} className="p-1 text-slate-500 hover:text-red-400 border border-transparent hover:border-red-500/10 rounded-md transition-all"><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* CONTROLLER DISPLAY TAB 4: RIWAYAT LOG AKSES */}
        {activeTab === 'log' && (
          <section className="p-4 rounded-xl border border-slate-800 bg-slate-900/20">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-4 flex items-center gap-2"><ShieldCheck size={14} className="text-green-400"/> Jurnal Log Riwayat Akses Solenoid</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2 uppercase tracking-wider">WAKTU TIMESTAMP</th>
                    <th className="pb-2 uppercase tracking-wider">LOKASI PERANGKAT</th>
                    <th className="pb-2 uppercase tracking-wider">HASIL AI LIVENESS</th>
                    <th className="pb-2 uppercase tracking-wider">TINDAKAN HARDWARE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40 text-slate-200">
                  {logs.map(l => (
                    <tr key={l.id}>
                      <td className="py-2.5 text-slate-500">{l.waktu}</td>
                      <td>{l.lokasi}</td>
                      <td><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${l.status_liveness === 'ASLI' ? 'text-green-400 bg-green-500/10' : 'text-red-400 bg-red-500/10'}`}>{l.status_liveness}</span></td>
                      <td className="text-cyan-400 font-semibold">{l.tindakan_hardware}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

      </main>
    </div>
  );
};