// frontend/src/pages/Login.tsx
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldAlert, Shield, RefreshCw } from 'lucide-react';
import API from '../services/api'; // Menggunakan instance API terpusat

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCaptchaRefreshing, setIsCaptchaRefreshing] = useState(false);
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');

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

  useEffect(() => {
    refreshCaptcha();
  }, []);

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

      // Menyimpan token otentikasi di localStorage browser dengan kunci 'token'
      localStorage.setItem("token", response.data.access_token);
      
      // Berhasil login, arahkan langsung ke halaman dashboard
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
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-slate-950 overflow-hidden font-sans select-none text-white">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:3rem_3rem] opacity-40" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] bg-gradient-to-tr from-blue-500/10 to-cyan-500/5 rounded-full blur-[80px] sm:blur-[150px] pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-[440px] rounded-2xl border border-blue-500/30 bg-slate-900/80 backdrop-blur-xl shadow-[0_0_40px_rgba(59,130,246,0.15)] overflow-hidden"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-cyan-400 to-blue-500" />
        
        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="relative mb-3">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl shadow-lg">
                <Shield className="text-cyan-400 w-7 h-7" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-[0.2em] uppercase">
              SMART <span className="text-cyan-400">DOOR LOCK</span>
            </h2>
            <p className="text-slate-400 text-[10px] mt-1 font-mono tracking-wide">
              MONITORING INTERFACES LOCKING SYSTEM AI
            </p>
          </div>

          <AnimatePresence mode="wait">
            {errorMsg && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 bg-red-950/40 border-l-4 border-red-500 rounded-r-xl flex items-start gap-3 overflow-hidden"
              >
                <ShieldAlert size={18} className="text-red-400 shrink-0 mt-0.5" />
                <span className="text-red-400 text-xs font-mono">{errorMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-cyan-400 uppercase tracking-widest mb-1">ID Administrator</label>
              <input 
                type="text" 
                {...register('username')} 
                placeholder="Masukkan ID Admin"
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-cyan-400 transition-all"
              />
              {errors.username && <p className="text-red-400 text-[10px] mt-1 font-mono">{errors.username.message}</p>}
            </div>

            <div className="relative">
              <label className="block text-[10px] font-bold text-cyan-400 uppercase tracking-widest mb-1">Kata Sandi Enkripsi</label>
              <input 
                type={showPassword ? 'text' : 'password'} 
                {...register('password')} 
                placeholder="••••••••"
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-cyan-400 transition-all"
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)} 
                className="absolute right-3.5 top-[28px] text-slate-500 hover:text-cyan-400 transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              {errors.password && <p className="text-red-400 text-[10px] mt-1 font-mono">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-[10px] font-bold text-cyan-400 uppercase tracking-widest mb-1">Verifikasi Captcha Antrean</label>
              <div className="flex gap-3 w-full">
                <div className="flex-1 h-[38px] bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between px-3 shadow-inner relative overflow-hidden">
                  <span className="font-mono tracking-[0.3em] text-sm font-black text-green-400 italic drop-shadow-[0_0_6px_rgba(74,222,128,0.5)]">{captchaCode}</span>
                  <button type="button" onClick={handleRefreshCaptcha} className="text-slate-500 hover:text-green-400 transition-colors">
                    <RefreshCw size={14} className={isCaptchaRefreshing ? 'animate-spin' : ''} />
                  </button>
                </div>
                <input
                  type="text"
                  {...register('captcha')}
                  maxLength={5}
                  placeholder="INPUT"
                  className="w-24 h-[38px] bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-center text-xs uppercase focus:outline-none focus:border-cyan-400"
                />
              </div>
              {errors.captcha && <p className="text-red-400 text-[10px] mt-1 font-mono">{errors.captcha.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-600 text-white font-bold rounded-xl text-xs tracking-widest uppercase transition-all shadow-md active:scale-98 disabled:opacity-50"
            >
              {isLoading ? "MEMUAT DATA DASHBOARD..." : "OTENTIKASI MASUK"}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};