import React, { useEffect, useRef, useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { api } from '../api/client';
import { useI18n } from '../i18n';

interface SplashIntroProps {
  onComplete: () => void;
}

const STATUS_MESSAGES_AR = [
  'جاري تهيئة قاعدة البيانات المحلية...',
  'جاري تشغيل محرك الاتصال بأجهزة البصمة...',
  'جاري تجهيز لوحة التحكم والتقارير...',
  'مرحباً بك في بصمتي Pro',
];

const STATUS_MESSAGES_EN = [
  'Initializing local database...',
  'Starting ZKTeco biometric engine...',
  'Preparing dashboard & reports...',
  'Welcome to Basmati Pro',
];

export const SplashIntro: React.FC<SplashIntroProps> = ({ onComplete }) => {
  const { lang } = useI18n();
  const STATUS_MESSAGES = lang === 'en' ? STATUS_MESSAGES_EN : STATUS_MESSAGES_AR;
  const [progress, setProgress] = useState(10);
  const [statusIdx, setStatusIdx] = useState(0);
  const [closing, setClosing] = useState(false);
  const doneRef = useRef(false);

  const triggerExit = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setProgress(100);
    setStatusIdx(3);
    setClosing(true);
    setTimeout(() => {
      onComplete();
    }, 420);
  };

  useEffect(() => {
    let minTimePassed = false;
    let backendReady = false;

    const pTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 92) return prev;
        return Math.min(92, prev + 4);
      });
    }, 90);

    const s1 = setTimeout(() => setStatusIdx(1), 650);
    const s2 = setTimeout(() => setStatusIdx(2), 1400);

    const minTimer = setTimeout(() => {
      minTimePassed = true;
      if (backendReady) triggerExit();
    }, 2300);

    const maxTimer = setTimeout(() => {
      triggerExit();
    }, 8000);

    let pollTimer: ReturnType<typeof setInterval> | null = null;
    const checkHealth = async () => {
      try {
        const res = await api.health();
        if (res?.status === 'ok') {
          backendReady = true;
          if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
          }
          if (minTimePassed) triggerExit();
        }
      } catch {
        // backend still booting
      }
    };

    checkHealth();
    pollTimer = setInterval(checkHealth, 350);

    return () => {
      clearInterval(pTimer);
      if (pollTimer) clearInterval(pollTimer);
      clearTimeout(s1);
      clearTimeout(s2);
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white overflow-hidden select-none transition-all duration-500 ${
        closing ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle radial emerald-teal glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(20, 184, 166, 0.22), rgba(15, 23, 42, 0.96) 62%)',
        }}
      />

      {/* Skip button */}
      <button
        type="button"
        onClick={triggerExit}
        className="absolute top-12 left-6 px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
      >
        تخطي
      </button>

      {/* Center emblem + scanner */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div className="relative w-32 h-32 flex items-center justify-center mb-7">
          {/* Expanding pulse rings */}
          <span className="absolute inset-0 rounded-3xl border-2 border-teal-400/50 animate-bio-ring" />
          <span
            className="absolute inset-0 rounded-3xl border border-emerald-400/35 animate-bio-ring"
            style={{ animationDelay: '0.85s' }}
          />

          {/* Fingerprint badge */}
          <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-teal-400 to-emerald-600 shadow-2xl shadow-teal-500/35 flex items-center justify-center overflow-hidden border border-white/20">
            <Fingerprint className="w-13 h-13 text-white/95" />
            {/* Animated scanner beam */}
            <div
              className="absolute left-2 right-2 h-0.5 rounded-full bg-white shadow-[0_0_12px_3px_rgba(255,255,255,0.9)] animate-bio-scan"
            />
          </div>
        </div>

        {/* App Title & Subtitle */}
        <h1
          className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white animate-intro-up"
          style={{ animationDelay: '0.1s' }}
        >
          بصمتي Pro
        </h1>
        <p
          className="mt-2 text-sm sm:text-base text-teal-300 font-semibold animate-intro-up"
          style={{ animationDelay: '0.25s' }}
        >
          نظام إدارة الحضور والانصراف الذكي — ZKTeco
        </p>

        {/* Progress Bar & Status */}
        <div
          className="mt-8 w-72 sm:w-80 space-y-2.5 animate-intro-up"
          style={{ animationDelay: '0.4s' }}
        >
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-l from-teal-400 to-emerald-500 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{STATUS_MESSAGES[statusIdx]}</span>
            <span className="tabular-nums font-bold text-teal-300">{progress}%</span>
          </div>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-6 text-center text-[11px] text-slate-400 space-y-0.5 px-4">
        <p>تصميم وتطوير: Right Advisor - Ahmed Al-Bahnasawy</p>
        <p className="text-teal-400/80 tabular-nums" dir="ltr">
          +201000823808 · rightadvisorgroup.com/studio
        </p>
      </div>
    </div>
  );
};
