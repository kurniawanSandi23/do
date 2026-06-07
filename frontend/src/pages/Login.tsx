// frontend/src/pages/Login.tsx
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldAlert, Shield, RefreshCw, Lock, Cpu, Radio, Fingerprint, Zap } from 'lucide-react';
import API from '../services/api';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCaptchaRefreshing, setIsCaptchaRefreshing] = useState(false);
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [currentYear] = useState(new Date().getFullYear());
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const refreshCaptcha = async () => {
    try {
      setIsCaptchaRefreshing(true);
      const response = await API.get('/auth/captcha');
      setCaptchaCode(response.data.captcha_code);
      setCaptchaToken(response.data.captcha_token);
    } catch (err) {
      setErrorMsg('Gagal mengambil proteksi CAPTCHA dari server.');
    } finally {
      setIsCaptchaRefreshing(false);
    }
  };

  useEffect(() => { refreshCaptcha(); }, []);

  const schema = yup.object().shape({
    username: yup.string().required('ID Administrator wajib diisi untuk verifikasi'),
    password: yup.string().min(6, 'Kata sandi enkripsi minimal 6 karakter').required('Kata sandi wajib diisi'),
    captcha: yup.string()
      .transform((value) => value.toUpperCase())
      .required('Kode verifikasi wajib diisi')
      .test('match-captcha', 'Kode verifikasi keamanan tidak cocok', function(value) {
        return value === captchaCode;
      }),
  });

  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
  });

  const handleRefreshCaptcha = async () => {
    setValue('captcha', '');
    await refreshCaptcha();
  };

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const response = await API.post('/auth/login', {
        username: data.username,
        password: data.password,
        captcha: data.captcha,
        captcha_token: captchaToken,
      });
      localStorage.setItem("access_token", response.data.access_token);
      localStorage.setItem("token", response.data.access_token);
      navigate('/dashboard');
    } catch (error: any) {
      const message = error?.response?.data?.message || 'Login gagal. Periksa kembali kredensial atau batasan rate limit Anda.';
      setErrorMsg(message);
      await handleRefreshCaptcha();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-slate-950 font-sans select-none text-white">
      <style>{`
        @keyframes scan {
          0%   { transform: translateY(-100%); opacity: 0; }
          5%   { opacity: 1; }
          95%  { opacity: 1; }
          100% { transform: translateY(100vh); opacity: 0; }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-8px); }
        }
        @keyframes gridPulse {
          0%, 100% { opacity: 0.3; }
          50%       { opacity: 0.5; }
        }
        .scan-line { animation: scan 8s linear infinite; }
        .float-anim { animation: float 4s ease-in-out infinite; }
        .grid-pulse { animation: gridPulse 4s ease-in-out infinite; }
      `}</style>

      {/* ═══════ LEFT PANEL — branding (hidden on mobile) ═══════ */}
      <div className="hidden lg:flex lg:w-[52%] xl:w-[55%] relative flex-col justify-between p-10 xl:p-14 overflow-hidden border-r border-slate-800/50">
        {/* Deep background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />
        {/* Grid */}
        <div className="absolute inset-0 grid-pulse bg-[linear-gradient(rgba(6,182,212,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(6,182,212,0.04)_1px,transparent_1px)] bg-[size:40px_40px]" />
        {/* Glow orbs */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-cyan-500/8 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-blue-600/10 rounded-full blur-[80px]" />
        {/* Scan line */}
        <div className="absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent scan-line pointer-events-none" />
        {/* Corner accents */}
        <div className="absolute top-5 left-5 w-10 h-10 border-t-2 border-l-2 border-cyan-500/30" />
        <div className="absolute top-5 right-5 w-10 h-10 border-t-2 border-r-2 border-cyan-500/30" />
        <div className="absolute bottom-5 left-5 w-10 h-10 border-b-2 border-l-2 border-cyan-500/30" />
        <div className="absolute bottom-5 right-5 w-10 h-10 border-b-2 border-r-2 border-cyan-500/30" />

        {/* Top: logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="p-2 bg-cyan-500/10 border border-cyan-500/25 rounded-xl">
            <Cpu size={18} className="text-cyan-400" strokeWidth={1.5} />
          </div>
          <div>
            <div className="text-[10px] font-black font-mono tracking-[0.25em] text-white uppercase">Smart Door Lock</div>
            <div className="text-[8px] font-mono text-slate-600 tracking-widest">AI SECURITY SYSTEM</div>
          </div>
        </div>

        {/* Center: hero */}
        <div className="relative z-10 flex flex-col items-center text-center px-4">
          {/* Animated shield */}
          <div className="float-anim mb-8 relative">
            <div className="w-28 h-28 xl:w-36 xl:h-36 rounded-[2.5rem] bg-slate-900/80 border border-cyan-500/20 shadow-[0_0_60px_rgba(6,182,212,0.15)] flex items-center justify-center">
              <Fingerprint size={56} className="text-cyan-400/80" strokeWidth={1} />
            </div>
            {/* Ring decorations */}
            <div className="absolute -inset-3 rounded-[3rem] border border-cyan-500/10 animate-ping" style={{ animationDuration: '3s' }} />
            <div className="absolute -inset-6 rounded-[3.5rem] border border-cyan-500/5" />
          </div>

          <h1 className="text-3xl xl:text-4xl font-black tracking-[0.15em] uppercase leading-tight mb-3">
            SMART<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-cyan-500">
              DOOR LOCK
            </span>
          </h1>
          <p className="text-slate-500 text-[11px] font-mono tracking-[0.18em] uppercase max-w-xs leading-relaxed">
            Monitoring Interface &amp; Locking System<br />Powered by AI Face Recognition
          </p>

          {/* Stats row */}
          <div className="flex items-center gap-6 mt-8">
            {[
              { val: '99.9%', label: 'Uptime' },
              { val: 'AES-256', label: 'Enkripsi' },
              { val: 'Real-time', label: 'Monitor' },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-sm font-black text-cyan-400 font-mono">{s.val}</div>
                <div className="text-[8px] text-slate-600 font-mono tracking-widest uppercase mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom: system status */}
        <div className="relative z-10">
          <div className="flex items-center justify-between text-[9px] font-mono text-slate-700 tracking-wider border-t border-slate-800/50 pt-4">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
              <span className="text-slate-500">SISTEM AKTIF</span>
            </div>
            <span>{time.toLocaleTimeString('id-ID')}</span>
            <span>&copy; {currentYear} SmartDoorLock</span>
          </div>
        </div>
      </div>

      {/* ═══════ RIGHT PANEL — login form ═══════ */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-slate-950" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:2.5rem_2.5rem] opacity-30" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/8 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-cyan-500/6 rounded-full blur-[80px] pointer-events-none" />

        {/* Mobile top bar */}
        <div className="lg:hidden relative z-10 flex items-center justify-between px-5 pt-5 pb-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-cyan-500/10 border border-cyan-500/20 rounded-lg">
              <Cpu size={14} className="text-cyan-400" strokeWidth={1.5} />
            </div>
            <span className="text-[10px] font-black font-mono tracking-[0.2em] text-white">SMART DOOR LOCK AI</span>
          </div>
          <span className="text-[9px] font-mono text-slate-600">{time.toLocaleTimeString('id-ID')}</span>
        </div>

        {/* Form area — centered */}
        <div className="relative z-10 flex-1 flex flex-col justify-between px-6 sm:px-10 lg:px-12 xl:px-16 py-6 lg:py-10">

          {/* Top: title */}
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left mb-4 lg:mb-6">
            {/* Badge — only mobile/tablet */}
            <div className="lg:hidden relative mb-3">
              <div className="p-3 bg-slate-900 border border-slate-700/60 rounded-2xl shadow-[0_0_20px_rgba(6,182,212,0.15)]">
                <Shield className="text-cyan-400 w-6 h-6" strokeWidth={1.5} />
              </div>
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
              </span>
            </div>

            <p className="text-[9px] font-mono text-slate-600 tracking-[0.25em] uppercase mb-1">PORTAL ADMINISTRATOR</p>
            <h2 className="text-xl lg:text-2xl xl:text-3xl font-black tracking-wider uppercase">
              Akses <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">Sistem</span>
            </h2>
            <p className="text-slate-600 text-[10px] mt-1 font-mono tracking-wide">
              Masukkan kredensial untuk melanjutkan
            </p>

            {/* Status indicators */}
            <div className="flex items-center gap-3 mt-3">
              <div className="flex items-center gap-1.5 text-[9px] font-mono text-green-400 tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
                ONLINE
              </div>
              <span className="text-slate-800">·</span>
              <div className="flex items-center gap-1.5 text-[9px] font-mono text-cyan-500 tracking-wider">
                <Lock size={9} /> ENCRYPTED
              </div>
              <span className="text-slate-800">·</span>
              <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-600 tracking-wider">
                <Radio size={9} className="animate-pulse" /> LIVE
              </div>
            </div>
          </div>

          {/* Error */}
          <AnimatePresence mode="wait">
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-3 p-3 bg-red-950/50 border border-red-500/40 rounded-xl flex items-start gap-2.5 overflow-hidden"
              >
                <ShieldAlert size={14} className="text-red-400 shrink-0 mt-0.5" />
                <span className="text-red-400 text-[11px] font-mono leading-relaxed">{errorMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 lg:space-y-4 flex-1 flex flex-col justify-center">
            {/* Username */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-cyan-400/80 uppercase tracking-[0.15em]">ID Administrator</label>
              <input
                type="text"
                {...register('username')}
                placeholder="Masukkan ID Admin"
                className="w-full px-4 py-2.5 lg:py-3 bg-slate-900/80 border border-slate-700/50 rounded-xl text-xs font-mono text-white placeholder-slate-700 focus:outline-none focus:border-cyan-400/60 focus:bg-slate-900 focus:shadow-[0_0_0_3px_rgba(6,182,212,0.07)] transition-all"
              />
              {errors.username && (
                <p className="text-red-400 text-[10px] font-mono flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-400 rounded-full inline-block shrink-0" />{errors.username.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-cyan-400/80 uppercase tracking-[0.15em]">Kata Sandi Enkripsi</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 lg:py-3 bg-slate-900/80 border border-slate-700/50 rounded-xl text-xs font-mono text-white placeholder-slate-700 focus:outline-none focus:border-cyan-400/60 focus:bg-slate-900 focus:shadow-[0_0_0_3px_rgba(6,182,212,0.07)] transition-all pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-600 hover:text-cyan-400 transition-colors"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-400 text-[10px] font-mono flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-400 rounded-full inline-block shrink-0" />{errors.password.message}
                </p>
              )}
            </div>

            {/* Captcha */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-cyan-400/80 uppercase tracking-[0.15em]">Verifikasi Captcha Antrean</label>
              <div className="flex gap-2.5 w-full">
                <div className="flex-1 h-[40px] bg-slate-900/80 border border-slate-700/50 rounded-xl flex items-center justify-between px-3 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-transparent pointer-events-none" />
                  <span className="font-mono tracking-[0.3em] text-sm font-black text-green-400 italic drop-shadow-[0_0_8px_rgba(74,222,128,0.5)] relative z-10">{captchaCode}</span>
                  <button type="button" onClick={handleRefreshCaptcha} className="text-slate-600 hover:text-green-400 transition-colors relative z-10">
                    <RefreshCw size={12} className={isCaptchaRefreshing ? 'animate-spin' : ''} />
                  </button>
                </div>
                <input
                  type="text"
                  {...register('captcha')}
                  maxLength={5}
                  placeholder="INPUT"
                  className="w-24 h-[40px] bg-slate-900/80 border border-slate-700/50 rounded-xl text-white font-mono text-center text-xs uppercase focus:outline-none focus:border-cyan-400/60 focus:shadow-[0_0_0_3px_rgba(6,182,212,0.07)] transition-all tracking-widest"
                />
              </div>
              {errors.captcha && (
                <p className="text-red-400 text-[10px] font-mono flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-400 rounded-full inline-block shrink-0" />{errors.captcha.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="relative w-full py-3 lg:py-3.5 rounded-xl text-xs tracking-[0.2em] uppercase font-black transition-all overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed mt-1"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-700 via-cyan-500 to-blue-600" />
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-cyan-400 to-blue-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="absolute inset-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]" />
              <span className="relative z-10 flex items-center justify-center gap-2">
                {isLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    MEMUAT DATA DASHBOARD...
                  </>
                ) : (
                  <>
                    <Zap size={11} />
                    OTENTIKASI MASUK
                  </>
                )}
              </span>
            </button>
          </form>

          {/* Footer copyright */}
          <div className="mt-4 lg:mt-6 pt-4 border-t border-slate-800/40">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-700 tracking-wider">
                <Cpu size={8} className="text-slate-800" />
                <span>SMART DOOR LOCK AI SYSTEM &mdash; v2.0.1</span>
              </div>
              <p className="text-[9px] font-mono text-slate-700 tracking-wider">
                &copy; {currentYear} SmartDoorLock. All rights reserved.
              </p>
            </div>
            <p className="text-[8px] font-mono text-slate-800 text-center mt-1 tracking-widest">
              Unauthorized access is strictly prohibited
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};