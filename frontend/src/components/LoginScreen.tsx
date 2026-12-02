import React, { useEffect, useState } from 'react';
import { Fingerprint, Lock, User, Eye, EyeOff, Languages, ShieldCheck, LogIn } from 'lucide-react';
import { api } from '../api/client';
import { useI18n } from '../i18n';

interface LoginScreenProps {
  companyName?: string;
  onLoginSuccess: (username: string, isDefaultPassword: boolean) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ companyName, onLoginSuccess }) => {
  const { lang, toggleLang, tr } = useI18n();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isDefaultPass, setIsDefaultPass] = useState<boolean>(true);

  useEffect(() => {
    api
      .getAuthStatus()
      .then((res) => {
        setIsDefaultPass(Boolean(res.is_default_password));
        if (res.username) setUsername(res.username);
      })
      .catch(() => {
        // backend might still be warming up
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError(tr('يرجى إدخال اسم المستخدم وكلمة المرور', 'Please enter username and password'));
      return;
    }
    setLoading(true);
    try {
      const res = await api.login(username.trim(), password);
      onLoginSuccess(res.username, res.is_default_password);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : tr('اسم المستخدم أو كلمة المرور غير صحيحة', 'Invalid username or password')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex items-center justify-center p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 relative overflow-hidden">
      {/* Subtle decorative glow */}
      <div className="pointer-events-none absolute -top-24 -start-24 w-80 h-80 rounded-full bg-teal-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -end-24 w-80 h-80 rounded-full bg-emerald-500/15 blur-3xl" />

      <div className="w-full max-w-md relative z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-2xl p-8 space-y-6">
        {/* Top language switch */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{tr('دخول آمن للنظام', 'Secure System Login')}</span>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>{lang === 'ar' ? 'English (LTR)' : 'العربية (RTL)'}</span>
          </button>
        </div>

        {/* Brand header */}
        <div className="text-center space-y-2">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-900/30">
            <Fingerprint className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr('بصمتي Pro', 'Basmati Pro')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {companyName || tr('نظام إدارة الحضور والانصراف والرواتب ZKTeco', 'ZKTeco Attendance & Payroll Management System')}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {tr('اسم المستخدم', 'Username')}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                placeholder="admin"
                className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {tr('كلمة المرور', 'Password')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full ps-10 pe-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute top-1/2 -translate-y-1/2 end-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {isDefaultPass && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
              {tr(
                'بيانات الدخول الافتراضية: اسم المستخدم admin وكلمة المرور admin (يمكنك تغييرها لاحقاً من الإعدادات).',
                'Default credentials: username admin and password admin (you can change them anytime in Settings).'
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-bold shadow-lg shadow-teal-900/20 transition-all cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? tr('جاري التحقق...', 'Signing in...') : tr('تسجيل الدخول', 'Sign In')}</span>
          </button>
        </form>

        <p className="text-center text-[11px] text-slate-400">
          Right Advisor - Ahmed Al-Bahnasawy • v1.2.0
        </p>
      </div>
    </div>
  );
};
