// frontend/src/pages/Dashboard.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { 
  LayoutDashboard, Cpu, Activity, LogOut, Radio, 
  ShieldCheck, DoorOpen, Users, FileSpreadsheet, 
  Camera, ScanFace, Trash2, ShieldX, Mail, Phone, User,
  Bell, ShieldAlert, History, AlertTriangle, Lock, Zap, Menu, X,
  Database, Wifi, Loader, CheckCircle, XCircle
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'register' | 'pengguna' | 'log'>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [notifikasis, setNotifikasis] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [registerLogs, setRegisterLogs] = useState<any[]>([]);
  const [spoofingLogs, setSpoofingLogs] = useState<any[]>([]);
  
  // Form register: Nama + NIM
  const [nama, setNama] = useState('');
  const [nim, setNim] = useState('');
  const [registerMessage, setRegisterMessage] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [currentYear] = useState(new Date().getFullYear());

  // Status monitoring
  const [deviceStatus, setDeviceStatus] = useState({ status: 'offline', device_name: '', queue_status: 'IDLE' });
  const [dbStatus, setDbStatus] = useState({ status: 'disconnected' });
  const [aiStatus, setAiStatus] = useState({ status: 'inactive', model: '' });

  const [queueStatus, setQueueStatus] = useState({
    is_registering: false,
    target_name: "",
    target_nim: "",
    status: "IDLE",
    reason: "",
    device_ip: ""
  });

  const unreadCount = notifikasis.filter(n => !n.is_read).length;

  // ── FETCH DATA ──────────────────────────────────────────────────
  const fetchUsers = async () => { 
    try { 
      const r = await API.get('/users'); 
      setUsers(r.data || []); 
    } catch(e) { console.error("Fetch users error:", e); } 
  };

  const fetchLogs = async () => { 
    try { 
      const r = await API.get('/logs');
      setLogs(r.data || []);
    } catch(e) { console.error("Fetch logs error:", e); } 
  };

  const fetchAccessLogs = async () => {
    try {
      const r = await API.get('/access-logs');
      setAccessLogs(r.data || []);
    } catch (e) {
      console.error("Fetch access logs error:", e);
    }
  };

  const fetchRegisterLogs = async () => {
    try {
      const r = await API.get('/logs/register');
      setRegisterLogs(r.data || []);
    } catch (e) {
      console.error("Fetch register logs error:", e);
    }
  };

  const fetchSpoofingLogs = async () => {
    try {
      const r = await API.get('/logs/spoofing');
      setSpoofingLogs(r.data || []);
    } catch (e) {
      console.error("Fetch spoofing logs error:", e);
    }
  };

  const fetchNotifications = async () => { 
    try { 
      const r = await API.get('/notifications'); 
      setNotifikasis(r.data || []); 
    } catch(e) { console.error("Fetch notifications error:", e); } 
  };

  const fetchStatusDevice = async () => {
    try {
      const r = await API.get('/status/device');
      setDeviceStatus(r.data);
    } catch(e) {
      setDeviceStatus({ status: 'offline', device_name: '', queue_status: 'ERROR' });
    }
  };

  const fetchStatusDb = async () => {
    try {
      const r = await API.get('/status/database');
      setDbStatus(r.data);
    } catch(e) {
      setDbStatus({ status: 'disconnected' });
    }
  };

  const fetchStatusAi = async () => {
    try {
      const r = await API.get('/status/liveness');
      setAiStatus(r.data);
    } catch(e) {
      setAiStatus({ status: 'inactive', model: '' });
    }
  };

  // ── INITIAL LOAD ────────────────────────────────────────────────
  useEffect(() => {
    fetchUsers();
    fetchLogs();
    fetchNotifications();
    fetchStatusDevice();
    fetchStatusDb();
    fetchStatusAi();
    fetchAccessLogs();
    fetchRegisterLogs();
    fetchSpoofingLogs();
  }, []);

  // ── POLLING REGISTER STATUS ─────────────────────────────────────
  useEffect(() => {
    const interval = setInterval(() => {
      API.get('/admin/register-status')
        .then(res => setQueueStatus(res.data))
        .catch(err => console.error("Queue status error:", err));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // ── REFRESH DATA SAAT TAB BERUBAH ───────────────────────────────
  useEffect(() => {
    if (activeTab === 'pengguna' || activeTab === 'dashboard') fetchUsers();
    if (activeTab === 'log' || activeTab === 'dashboard') fetchLogs();
    fetchNotifications();
  }, [activeTab]);

  // ── HANDLERS ────────────────────────────────────────────────────
  const handleMarkAllAsRead = async () => {
    try { 
      await API.put('/notifications/read-all'); 
      fetchNotifications(); 
    } catch(e) { console.error("Mark read error:", e); }
  };

  const handleDeleteUser = async (id: number) => {
    if (!window.confirm('Yakin ingin menghapus user ini?')) return;
    try { 
      await API.delete(`/users/${id}`); 
      fetchUsers(); 
    } catch(e) { console.error("Delete user error:", e); }
  };

  const handleTriggerIoTRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!nama.trim()) { 
      setRegisterMessage("❌ Nama lengkap wajib diisi!"); 
      return; 
    }
    if (!nim.trim()) {
      setRegisterMessage("❌ NIM wajib diisi!");
      return;
    }
    
    setIsRegistering(true);
    setRegisterMessage("⏳ Mengirim perintah ke device...");
    
    try {
      const res = await API.post('/admin/register-trigger', {
        nama: nama.trim(),
        nim: nim.trim()
      });
      
      if (res.data.success) {
        setRegisterMessage("✅ " + res.data.message);
        setNama('');
        setNim('');
      } else {
        setRegisterMessage("❌ Gagal: " + (res.data.message || "Unknown error"));
      }
    } catch(e: any) { 
      const msg = e?.response?.data?.message || "Gagal menyambungkan ke backend";
      setRegisterMessage("❌ " + msg); 
    } finally {
      setIsRegistering(false);
    }
  };

  const handleResetQueueSystem = async () => {
    try {
      await API.post('/admin/reset-queue');
      setNama('');
      setNim('');
      setRegisterMessage('');
    } catch(e) { console.error("Reset queue error:", e); }
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("token");
    navigate('/login');
  };

  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Monitor Realtime',   num: '01' },
    { id: 'register',  icon: ScanFace,         label: 'Daftar Wajah User',  num: '02' },
    { id: 'pengguna',  icon: Users,             label: 'Kelola Pengguna',    num: '03' },
    { id: 'log',       icon: FileSpreadsheet,   label: 'Log Akses Pintu',    num: '04' },
  ];

  const getStatusColor = (status: string) => {
    if (status === 'connected' || status === 'online' || status === 'active') return 'green';
    if (status === 'disconnected' || status === 'offline' || status === 'inactive') return 'red';
    return 'yellow';
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#070B14] text-white font-sans select-none">

      {/* ══════════════════════ SIDEBAR ══════════════════════ */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`
        fixed lg:static inset-y-0 left-0 z-40
        w-64 xl:w-72 shrink-0
        flex flex-col justify-between
        border-r border-white/[0.06]
        bg-[#0A0F1E]/95 lg:bg-[#0A0F1E]/80 backdrop-blur-2xl
        transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/[0.03] via-transparent to-blue-600/[0.05] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />

        <div className="relative flex flex-col h-full">
          <div className="p-6 border-b border-white/[0.06]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
                  <Cpu size={18} className="text-cyan-400" strokeWidth={1.5} />
                </div>
                <div>
                  <div className="text-sm font-black font-mono tracking-[0.15em] text-white leading-none">SMART DOOR</div>
                  <div className="text-[10px] font-mono text-cyan-500/50 tracking-widest mt-0.5">AI LOCK v2.0</div>
                </div>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-all">
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="px-6 pt-5 pb-2">
            <span className="text-[9px] font-black tracking-[0.25em] text-slate-600 uppercase">Navigation</span>
          </div>

          <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
            {navItems.map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 relative overflow-hidden group ${
                  activeTab === tab.id
                    ? 'text-cyan-300 bg-gradient-to-r from-cyan-500/15 to-blue-500/10 border border-cyan-500/25 shadow-[0_0_20px_rgba(6,182,212,0.08)]'
                    : 'text-slate-500 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                {activeTab === tab.id && (
                  <>
                    <div className="absolute left-0 top-3 bottom-3 w-0.5 bg-gradient-to-b from-cyan-400 to-blue-500 rounded-r" />
                    <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 to-transparent" />
                  </>
                )}
                <span className={`text-[9px] font-black font-mono shrink-0 transition-colors ${activeTab === tab.id ? 'text-cyan-500/60' : 'text-slate-700 group-hover:text-slate-600'}`}>{tab.num}</span>
                <tab.icon size={15} className="shrink-0" />
                <span className="truncate text-[13px]">{tab.label}</span>
                {activeTab === tab.id && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.8)]" />
                )}
              </button>
            ))}
          </nav>

          <div className="mx-4 mb-3 p-3 rounded-xl bg-green-500/5 border border-green-500/15">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
              </span>
              <div>
                <div className="text-[10px] font-bold text-green-400 tracking-wider">SISTEM AKTIF</div>
                <div className="text-[9px] text-slate-600 font-mono">{deviceStatus.device_name || 'Rspberry PI 4 Model B'}</div>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-white/[0.06] space-y-3">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 text-slate-500 hover:text-red-400 hover:bg-red-500/[0.06] px-4 py-3 border border-transparent hover:border-red-500/20 rounded-xl text-sm font-semibold tracking-wider transition-all duration-200 group"
            >
              <LogOut size={15} className="group-hover:-translate-x-0.5 transition-transform shrink-0" />
              <span className="text-[13px]">Logout System</span>
            </button>
            <p className="text-[9px] font-mono text-slate-800 text-center tracking-wide">
              &copy; {currentYear} SmartDoorLock. All rights reserved.
            </p>
          </div>
        </div>
      </aside>

      {/* ══════════════════════ MAIN AREA ══════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── TOP BAR ── */}
        <header className="shrink-0 flex items-center justify-between border-b border-white/[0.06] px-5 md:px-8 py-4 bg-[#070B14]/90 backdrop-blur-xl z-20">
          <div className="flex items-center gap-4 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 hover:text-white hover:bg-white/5 border border-white/[0.06] transition-all shrink-0"
            >
              <Menu size={17} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <div className="w-0.5 h-5 bg-gradient-to-b from-cyan-400 to-blue-500 rounded-full shrink-0" />
                <div>
                  <h1 className="text-base md:text-lg font-black tracking-wider uppercase leading-none">
                    MONITORING SYSTEM
                    <span className="text-cyan-400/60 font-mono text-xs ml-2 hidden sm:inline font-normal">//&nbsp;{activeTab.toUpperCase()}</span>
                  </h1>
                  <p className="text-[10px] text-slate-600 font-mono tracking-widest mt-0.5 hidden sm:block">
                    NODE: <span className="text-green-400 font-bold">{deviceStatus.device_name || 'Raspberry PI 4 Model B'}</span>
                    <span className="text-slate-700 mx-2">·</span>
                    <span className="text-slate-700">SSL SECURED</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-white/[0.07] bg-white/[0.02] text-xs font-mono">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
              </span>
              <span className="text-slate-500 tracking-wider text-[11px]">LIVE</span>
            </div>

            <div className="relative">
              <button
                onClick={() => setShowNotifPanel(!showNotifPanel)}
                className={`relative w-10 h-10 flex items-center justify-center rounded-xl border transition-all ${
                  unreadCount > 0
                    ? 'bg-red-500/10 border-red-500/40 text-red-400 shadow-[0_0_16px_rgba(239,68,68,0.15)]'
                    : 'bg-white/[0.03] border-white/[0.07] text-slate-500 hover:text-slate-300 hover:border-white/[0.12]'
                }`}
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-[9px] text-white px-1.5 py-0.5 rounded-full font-black min-w-[18px] text-center leading-none shadow-lg">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifPanel && (
                <div className="absolute right-0 mt-2.5 w-80 bg-[#0D1220] border border-white/[0.08] rounded-2xl shadow-2xl shadow-black/60 z-50 overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-red-400/40 to-transparent" />
                  <div className="p-4 bg-red-500/[0.04] border-b border-white/[0.06] flex justify-between items-center">
                    <div className="flex items-center gap-2.5">
                      <ShieldAlert size={14} className="text-red-400" />
                      <span className="text-red-400 text-xs font-black uppercase tracking-widest">System Alerts</span>
                    </div>
                    <button onClick={handleMarkAllAsRead} className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold tracking-wider transition-colors">CLEAR ALL</button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-white/[0.04]">
                    {notifikasis.length === 0 ? (
                      <div className="p-6 text-center text-slate-600 text-xs font-mono">
                        <ShieldCheck size={20} className="mx-auto mb-2 text-green-500/30" />
                        Tidak ada ancaman terdeteksi.
                      </div>
                    ) : (
                      notifikasis.map(n => (
                        <div key={n.id} className="p-4 hover:bg-white/[0.02] transition-colors">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                            <span className="text-[10px] text-red-400 font-black uppercase tracking-wide">{n.tipe}</span>
                          </div>
                          <p className="text-slate-400 font-mono text-xs leading-relaxed pl-3.5">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── CONTENT ── */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="p-5 md:p-8 space-y-5 h-full">

            {/* ════ TAB 0: DASHBOARD ════ */}
            {activeTab === 'dashboard' && (
              <div className="space-y-5 h-full flex flex-col">

                {/* Status Monitoring Cards */}
                <section className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
                  {/* Device Status */}
                  <div className={`p-4 rounded-xl border ${deviceStatus.status === 'online' ? 'bg-green-500/[0.05] border-green-500/20' : 'bg-red-500/[0.05] border-red-500/20'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Device Status</span>
                      {deviceStatus.status === 'online' ? (
                        <CheckCircle size={14} className="text-green-400" />
                      ) : (
                        <XCircle size={14} className="text-red-400" />
                      )}
                    </div>
                    <div className={`text-lg font-black font-mono ${deviceStatus.status === 'online' ? 'text-green-400' : 'text-red-400'}`}>
                      {deviceStatus.status.toUpperCase()}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-1">{deviceStatus.device_name || 'N/A'}</div>
                  </div>

                  {/* Database Status */}
                  <div className={`p-4 rounded-xl border ${dbStatus.status === 'connected' ? 'bg-cyan-500/[0.05] border-cyan-500/20' : 'bg-red-500/[0.05] border-red-500/20'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Database</span>
                      {dbStatus.status === 'connected' ? (
                        <CheckCircle size={14} className="text-cyan-400" />
                      ) : (
                        <XCircle size={14} className="text-red-400" />
                      )}
                    </div>
                    <div className={`text-lg font-black font-mono ${dbStatus.status === 'connected' ? 'text-cyan-400' : 'text-red-400'}`}>
                      {dbStatus.status.toUpperCase()}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-1">Supabase PostgreSQL</div>
                  </div>

                  {/* AI Liveness Status */}
                  <div className={`p-4 rounded-xl border ${aiStatus.status === 'active' ? 'bg-violet-500/[0.05] border-violet-500/20' : 'bg-red-500/[0.05] border-red-500/20'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">AI Liveness</span>
                      {aiStatus.status === 'active' ? (
                        <CheckCircle size={14} className="text-violet-400" />
                      ) : (
                        <XCircle size={14} className="text-red-400" />
                      )}
                    </div>
                    <div className={`text-lg font-black font-mono ${aiStatus.status === 'active' ? 'text-violet-400' : 'text-red-400'}`}>
                      {aiStatus.status.toUpperCase()}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-1">{aiStatus.model || 'N/A'}</div>
                  </div>
                </section>

                {/* Stats row */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
                  {[
                    { label: 'Database Users',   value: users.length,        suffix: 'Terdaftar', color: 'cyan',   icon: Users,       desc: 'Pengguna aktif terverifikasi' },
                    { label: 'Solenoid Status',  value: 'SECURE',            suffix: '',          color: 'green',  icon: ShieldCheck, desc: 'Kunci pintu dalam kondisi aman' },
                    { label: 'Total Aktivitas',  value: logs.length,         suffix: 'Event',     color: 'violet', icon: Activity,    desc: 'Total log akses tercatat' },
                    { label: 'Ancaman Spoofing', value: notifikasis.length,  suffix: 'Blokir',    color: 'red',    icon: ShieldAlert, desc: 'Percobaan akses diblokir' },
                  ].map((card, i) => {
                    const colorMap: Record<string, { bg: string; border: string; text: string; glow: string; iconBg: string }> = {
                      red:    { bg: 'bg-red-500/[0.05]',    border: 'border-red-500/20',    text: 'text-red-400',    glow: 'shadow-[0_0_30px_rgba(239,68,68,0.06)]',   iconBg: 'bg-red-500/10 border-red-500/20' },
                      green:  { bg: 'bg-green-500/[0.05]',  border: 'border-green-500/20',  text: 'text-green-400',  glow: 'shadow-[0_0_30px_rgba(34,197,94,0.06)]',   iconBg: 'bg-green-500/10 border-green-500/20' },
                      violet: { bg: 'bg-violet-500/[0.05]', border: 'border-violet-500/20', text: 'text-violet-400', glow: 'shadow-[0_0_30px_rgba(139,92,246,0.06)]',  iconBg: 'bg-violet-500/10 border-violet-500/20' },
                      cyan:   { bg: 'bg-cyan-500/[0.05]',   border: 'border-cyan-500/20',   text: 'text-cyan-400',   glow: 'shadow-[0_0_30px_rgba(6,182,212,0.06)]',   iconBg: 'bg-cyan-500/10 border-cyan-500/20' },
                    };
                    const c = colorMap[card.color];
                    return (
                      <div key={i} className={`p-5 rounded-2xl border relative overflow-hidden group transition-all hover:scale-[1.01] hover:-translate-y-0.5 ${c.bg} ${c.border} ${c.glow}`}>
                        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
                        <div className="flex items-start justify-between mb-4">
                          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${c.iconBg}`}>
                            <card.icon size={17} className={c.text} />
                          </div>
                          <span className={`text-[9px] font-black tracking-widest uppercase font-mono ${c.text} opacity-50`}>LIVE</span>
                        </div>
                        <div className={`text-3xl font-black font-mono tracking-tight ${c.text}`}>
                          {card.value}
                          {card.suffix && <span className="text-sm font-normal text-slate-600 ml-2">{card.suffix}</span>}
                        </div>
                        <div className="text-[11px] font-bold text-slate-400 mt-1 tracking-wide">{card.label}</div>
                        <div className="text-[10px] text-slate-600 mt-0.5 font-mono">{card.desc}</div>
                      </div>
                    );
                  })}
                </section>
              </div>
            )}

            {/* ════ TAB 1: REGISTER ════ */}
            {activeTab === 'register' && (
              <div className="space-y-5">
                <div className="p-6 rounded-2xl border border-white/[0.06] bg-[#0A0F1E]/60">
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/20 to-transparent" />
                  
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                      <ScanFace size={16} className="text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">Daftar Pengguna Baru</h3>
                      <p className="text-xs text-slate-600 font-mono">Registrasi biometrik wajah di Raspberry Pi</p>
                    </div>
                  </div>

                  <form onSubmit={handleTriggerIoTRegister} className="space-y-4">
                    {/* Nama */}
                    <div>
                      <label className="block text-sm font-bold text-slate-300 mb-2">Nama Lengkap *</label>
                      <input
                        type="text"
                        value={nama}
                        onChange={(e) => setNama(e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className="w-full px-4 py-2.5 rounded-lg bg-white/[0.05] border border-white/[0.1] text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                      />
                      <p className="text-xs text-slate-600 mt-1">Min. 3 karakter, maks 50 karakter</p>
                    </div>

                    {/* NIM */}
                    <div>
                      <label className="block text-sm font-bold text-slate-300 mb-2">NIM *</label>
                      <input
                        type="text"
                        value={nim}
                        onChange={(e) => setNim(e.target.value)}
                        placeholder="Contoh: 2207421004"
                        className="w-full px-4 py-2.5 rounded-lg bg-white/[0.05] border border-white/[0.1] text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                      />
                      <p className="text-xs text-slate-600 mt-1">NIM digunakan sebagai identitas utama pengguna</p>
                    </div>

                    {/* Status message */}
                    {registerMessage && (
                      <div className={`p-3 rounded-lg text-sm font-mono border ${
                        registerMessage.startsWith('✅') ? 'bg-green-500/10 border-green-500/30 text-green-400' :
                        registerMessage.startsWith('❌') ? 'bg-red-500/10 border-red-500/30 text-red-400' :
                        'bg-blue-500/10 border-blue-500/30 text-blue-400'
                      }`}>
                        {registerMessage}
                      </div>
                    )}

                    {/* Current registration status */}
                    {queueStatus.is_registering && (
                      <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
                        <div className="flex items-center gap-3">
                          <Loader size={16} className="text-blue-400 animate-spin" />
                          <div>
                            <p className="text-sm font-bold text-blue-400">Proses Registrasi Berlangsung</p>
                            <p className="text-xs text-slate-400 mt-1">Nama: <span className="font-mono">{queueStatus.target_name}</span></p>
                            <p className="text-xs text-slate-400">Status: <span className="font-mono">{queueStatus.status}</span></p>
                            <p className="text-xs text-slate-500 mt-1">{queueStatus.reason}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Buttons */}
                    <div className="flex gap-3 pt-4">
                      <button
                        type="submit"
                        disabled={isRegistering || queueStatus.is_registering}
                        className="flex-1 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-lg transition-all flex items-center justify-center gap-2"
                      >
                        {isRegistering || queueStatus.is_registering ? (
                          <>
                            <Loader size={16} className="animate-spin" />
                            Memproses...
                          </>
                        ) : (
                          <>
                            <Camera size={16} />
                            Mulai Registrasi
                          </>
                        )}
                      </button>

                      {queueStatus.is_registering && (
                        <button
                          type="button"
                          onClick={handleResetQueueSystem}
                          className="px-4 py-2.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold rounded-lg transition-all border border-red-500/40"
                        >
                          Batalkan
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ════ TAB 2: PENGGUNA ════ */}
            {activeTab === 'pengguna' && (
              <div className="space-y-5">
                <div className="p-6 rounded-2xl border border-white/[0.06] bg-[#0A0F1E]/60">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                      <Users size={16} className="text-cyan-400" />
                    </div>
                    <h3 className="text-lg font-bold text-white">Kelola Pengguna Terdaftar</h3>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="text-xs font-bold text-slate-400 uppercase border-b border-white/[0.06]">
                        <tr>
                          <th className="text-left px-4 py-3">Nama</th>
                          <th className="text-left px-4 py-3">NIM</th>
                          <th className="text-left px-4 py-3">Terdaftar</th>
                          <th className="text-center px-4 py-3">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {users.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="text-center py-8 text-slate-600">Belum ada pengguna terdaftar</td>
                          </tr>
                        ) : (
                          users.map(user => (
                            <tr key={user.id} className="border-b border-white/[0.03] hover:bg-white/[0.02]">
                              <td className="px-4 py-3 text-white font-medium">{user.nama}</td>
                              <td className="px-4 py-3 text-slate-400">{user.nim || user.kelas || '-'}</td>
                              <td className="px-4 py-3 text-slate-500 text-xs">{new Date(user.created_at).toLocaleDateString('id-ID')}</td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  onClick={() => handleDeleteUser(user.id)}
                                  className="text-red-400 hover:text-red-300 transition-colors"
                                  title="Hapus pengguna"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ════ TAB 3: LOG ════ */}
            {activeTab === 'log' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                  {/* Access Log */}
                  <div className="p-6 rounded-2xl border border-white/[0.06] bg-[#0A0F1E]/60">
                    <h3 className="text-lg font-bold text-white mb-3">Access Log</h3>
                    <div className="space-y-2 max-h-[420px] overflow-y-auto">
                      {accessLogs.length === 0 ? <p className="text-slate-600 text-sm">Belum ada access log</p> :
                        accessLogs.slice(0, 20).map((item: any, idx: number) => (
                          <div key={idx} className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                            <p className="text-sm text-white font-mono">{item.name || item.nama || 'Unknown'}</p>
                            <p className="text-xs text-slate-500">{item.created_at || item.timestamp || '-'}</p>
                            <p className="text-xs text-cyan-400">{item.status || '-'}</p>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Register Log */}
                  <div className="p-6 rounded-2xl border border-white/[0.06] bg-[#0A0F1E]/60">
                    <h3 className="text-lg font-bold text-white mb-3">Register Log</h3>
                    <div className="space-y-2 max-h-[420px] overflow-y-auto">
                      {registerLogs.length === 0 ? <p className="text-slate-600 text-sm">Belum ada register log</p> :
                        registerLogs.slice(0, 20).map((item: any, idx: number) => (
                          <div key={idx} className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                            <p className="text-sm text-white font-mono">{item.name || item.nama || 'Unknown'}</p>
                            <p className="text-xs text-slate-500">{item.created_at || item.timestamp || '-'}</p>
                            <p className="text-xs text-emerald-400">{item.status || '-'}</p>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Spoofing Log */}
                  <div className="p-6 rounded-2xl border border-white/[0.06] bg-[#0A0F1E]/60">
                    <h3 className="text-lg font-bold text-white mb-3">Spoofing Log</h3>
                    <div className="space-y-2 max-h-[420px] overflow-y-auto">
                      {spoofingLogs.length === 0 ? <p className="text-slate-600 text-sm">Belum ada spoofing log</p> :
                        spoofingLogs.slice(0, 20).map((item: any, idx: number) => (
                          <div key={idx} className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                            <p className="text-sm text-white font-mono">{item.spoof_type || 'Unknown'}</p>
                            <p className="text-xs text-slate-500">{item.created_at || item.timestamp || '-'}</p>
                            <p className="text-xs text-red-400">Score: {item.spoof_score ?? '-'}</p>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;