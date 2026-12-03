import React, { useEffect, useState } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { buttonVariants, Chip } from '@heroui/react';
import { ArrowDownLeft, ArrowDownRight, Download, Fingerprint, Play } from 'lucide-react';
import { APP_META, type Lang } from './data/content';
import {
  EASE_OUT_EXPO,
  ScrollProgressBar,
  SmoothScroll,
} from './components/MotionPrimitives';
import { Navbar } from './components/Navbar';
import { InteractiveDesktopPreview } from './components/InteractiveDesktopPreview';
import { HardwareSignalStrip } from './components/HardwareSignalStrip';
import { CapabilitiesBento } from './components/CapabilitiesBento';
import { WorkflowTimeline } from './components/WorkflowTimeline';
import { DownloadHub } from './components/DownloadHub';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';

export function App() {
  const [lang, setLang] = useState<Lang>('ar');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const prefersReducedMotion = useReducedMotion();

  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title =
      lang === 'ar'
        ? 'بصمتي Pro — نظام إدارة الحضور والانصراف والرواتب لأجهزة ZKTeco'
        : 'Basmati Pro — ZKTeco Biometric Attendance & Payroll System';
  }, [lang]);

  useEffect(() => {
    const html = document.documentElement;
    if (darkMode) {
      html.classList.remove('light');
      html.classList.add('dark');
      html.setAttribute('data-theme', 'dark');
    } else {
      html.classList.remove('dark');
      html.classList.add('light');
      html.setAttribute('data-theme', 'light');
    }
  }, [darkMode]);

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      <ScrollProgressBar />

      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Navbar
          lang={lang}
          onToggleLang={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
        />

        <main className="flex-1">
          {/* Hero Section: App-Inspired Biometric Scanner Emblem + Live Windows 11 Console */}
          <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-24 biometric-grid-bg">
            {/* Subtle signature emerald-teal radial atmosphere (inspired by SplashIntro.tsx) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[440px] rounded-full opacity-35 dark:opacity-25 blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(20,184,166,0.45) 0%, rgba(16,185,129,0.16) 45%, transparent 72%)',
              }}
            />

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 space-y-12 sm:space-y-14">
              {/* Hero Header Row */}
              <div className="max-w-4xl mx-auto text-center space-y-6">
                {/* Signature Scanner Emblem from Basmati Pro SplashIntro */}
                <motion.div
                  initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
                  className="mx-auto relative w-20 h-20 flex items-center justify-center"
                >
                  <span className="absolute inset-0 rounded-2xl border-2 border-teal-400/55 animate-bio-ring" />
                  <span
                    className="absolute inset-0 rounded-2xl border border-emerald-400/35 animate-bio-ring"
                    style={{ animationDelay: '0.85s' }}
                  />
                  <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-600 shadow-xl shadow-teal-500/30 flex items-center justify-center overflow-hidden border border-white/25">
                    <Fingerprint className="w-9 h-9 text-white" />
                    <div className="absolute left-1.5 right-1.5 h-0.5 rounded-full bg-white shadow-[0_0_10px_2px_rgba(255,255,255,0.9)] animate-bio-scan" />
                  </div>
                </motion.div>

                <motion.div
                  initial={prefersReducedMotion ? undefined : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.08, ease: EASE_OUT_EXPO }}
                  className="space-y-4"
                >
                  <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-black tracking-tight text-slate-950 dark:text-white leading-[1.15]">
                    {tr(
                      'إدارة بصمة الحضور والرواتب لأجهزة ZKTeco بدقة سطح المكتب',
                      'Desktop Biometric Attendance & Payroll for ZKTeco Terminals'
                    )}
                  </h1>

                  <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tr(
                      'بصمتي Pro يجمع أجهزة الفروع عبر LAN وWi-Fi، يزامن الموظفين مع Excel دون فقدان البصمات، ويحسب الورديات الليلية والرواتب وتقارير PDF وExcel محلياً على Windows 11.',
                      'Basmati Pro connects multi-branch ZKTeco devices over LAN & Wi-Fi, syncs staff with Excel without losing fingerprint templates, and automates overnight shifts and payroll locally on Windows 11.'
                    )}
                  </p>
                </motion.div>

                <motion.div
                  initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.16, ease: EASE_OUT_EXPO }}
                  className="flex flex-wrap items-center justify-center gap-3.5"
                >
                  <a
                    href={APP_META.downloadUrl}
                    className={`${buttonVariants({ variant: 'primary', size: 'lg' })} rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold px-7 gap-2.5 shadow-lg shadow-teal-900/20`}
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {tr(
                        `تحميل لنظام Windows (v${APP_META.version})`,
                        `Download for Windows (v${APP_META.version})`
                      )}
                    </span>
                  </a>

                  <a
                    href="#demo"
                    className={`${buttonVariants({ variant: 'outline', size: 'lg' })} rounded-2xl border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 font-bold px-6 gap-2`}
                  >
                    <Play className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>{tr('جرّب واجهة البرنامج الحية', 'Try Live Console')}</span>
                    {lang === 'ar' ? (
                      <ArrowDownLeft className="w-4 h-4 opacity-70" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4 opacity-70" />
                    )}
                  </a>
                </motion.div>

                {/* Factual Release Chips */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <Chip variant="soft" color="default" size="sm" className="font-bold">
                    <Chip.Label className="tabular-nums">
                      <span dir="ltr">{APP_META.installerSizeMB} · Windows 10/11 x64</span>
                    </Chip.Label>
                  </Chip>
                  <Chip variant="soft" color="success" size="sm" className="font-bold">
                    <Chip.Label>
                      {tr('يعمل 100% محلياً بدون إنترنت', '100% Offline SQLite')}
                    </Chip.Label>
                  </Chip>
                  <Chip variant="soft" color="accent" size="sm" className="font-bold">
                    <Chip.Label>
                      {tr('عربي RTL + إنجليزي LTR', 'Arabic RTL + English LTR')}
                    </Chip.Label>
                  </Chip>
                </div>
              </div>

              {/* Interactive App-Inspired Desktop Window */}
              <InteractiveDesktopPreview lang={lang} />
            </div>
          </section>

          <HardwareSignalStrip lang={lang} />
          <CapabilitiesBento lang={lang} />
          <WorkflowTimeline lang={lang} />
          <DownloadHub lang={lang} />
          <FaqSection lang={lang} />
        </main>

        <Footer lang={lang} />
      </div>
    </MotionConfig>
  );
}

export default App;
