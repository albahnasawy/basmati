import React, { useState } from 'react';
import { Button, buttonVariants } from '@heroui/react';
import { Download, Languages, Menu, Moon, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { APP_META, type Lang } from '../data/content';

interface NavbarProps {
  lang: Lang;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  onToggleLang,
  darkMode,
  onToggleDark,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  const navLinks = [
    { href: '#demo', ar: 'معاينة حية', en: 'Live Console' },
    { href: '#capabilities', ar: 'الإمكانات', en: 'Capabilities' },
    { href: '#workflow', ar: 'التشغيل', en: 'Workflow' },
    { href: '#download', ar: 'التحميل', en: 'Download' },
    { href: '#faq', ar: 'الأسئلة', en: 'FAQ' },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand mark */}
        <a
          href="#"
          className="flex items-center gap-3 min-w-0 group focus-visible:rounded-xl"
        >
          <img
            src="./logo.png"
            alt={tr('شعار بصمتي Pro', 'Basmati Pro Logo')}
            className="w-9 h-9 rounded-xl shadow-sm shrink-0 transition-transform duration-200 group-hover:scale-105"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-slate-950 dark:text-white truncate">
                {tr('بصمتي Pro', 'Basmati Pro')}
              </span>
              <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/25">
                v{APP_META.version}
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {tr('نظام الحضور والرواتب لأجهزة ZKTeco', 'ZKTeco Attendance & Payroll')}
            </p>
          </div>
        </a>

        {/* Desktop navigation */}
        <nav
          aria-label={tr('التنقل الرئيسي', 'Main navigation')}
          className="hidden lg:flex items-center gap-1"
        >
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100/80 dark:hover:bg-slate-900/80 transition-colors"
            >
              {tr(item.ar, item.en)}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onPress={onToggleLang}
            aria-label={tr('تبديل اللغة إلى الإنجليزية', 'Switch language to Arabic')}
            className="h-9 px-3 rounded-xl border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 font-bold text-xs gap-1.5"
          >
            <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            isIconOnly
            onPress={onToggleDark}
            aria-label={darkMode ? tr('الوضع النهاري', 'Light mode') : tr('الوضع الليلي', 'Dark mode')}
            className="h-9 w-9 rounded-xl border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200"
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </Button>

          <a
            href={APP_META.microsoftStoreUrl || '#download'}
            target={APP_META.microsoftStoreUrl ? '_blank' : undefined}
            rel={APP_META.microsoftStoreUrl ? 'noopener noreferrer' : undefined}
            className={`${buttonVariants({ variant: 'primary', size: 'sm' })} hidden sm:inline-flex h-9 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs gap-1.5 shadow-sm`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{tr('تحميل Windows', 'Download')}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={tr('فتح القائمة', 'Toggle menu')}
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden overflow-hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
          >
            <div className="px-4 py-4 space-y-2">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  {tr(item.ar, item.en)}
                </a>
              ))}
              <a
                href={APP_META.microsoftStoreUrl || '#download'}
                target={APP_META.microsoftStoreUrl ? '_blank' : undefined}
                rel={APP_META.microsoftStoreUrl ? 'noopener noreferrer' : undefined}
                onClick={() => setMobileOpen(false)}
                className={`${buttonVariants({ variant: 'primary', size: 'md' })} w-full mt-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold justify-center gap-2`}
              >
                <Download className="w-4 h-4" />
                <span>{tr(`تحميل بصمتي Pro v${APP_META.version}`, `Download Basmati Pro v${APP_META.version}`)}</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
