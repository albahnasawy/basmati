import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, MessageCircle, Shield, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { APP_META, LICENSE_TEXT, PRIVACY_TEXT, type Lang } from '../data/content';

type LegalModalType = 'privacy' | 'license' | null;

export const Footer: React.FC<{ lang: Lang }> = ({ lang }) => {
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);

  useEffect(() => {
    if (!legalModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLegalModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [legalModal]);

  const modalData = legalModal === 'privacy' ? PRIVACY_TEXT : LICENSE_TEXT;

  return (
    <>
      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="flex items-start gap-3.5 max-w-md">
              <img
                src="./logo.png"
                alt={tr('بصمتي Pro', 'Basmati Pro')}
                className="w-11 h-11 rounded-2xl shadow-sm shrink-0"
              />
              <div className="space-y-1">
                <div className="font-black text-lg text-slate-950 dark:text-white">
                  {tr('بصمتي Pro — Basmati Pro', 'Basmati Pro — ZKTeco System')}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tr(
                    'تطبيق سطح مكتب متكامل لإدارة أجهزة البصمة ZKTeco، الورديات، الإجازات، والرواتب لنظام Windows 10/11.',
                    'Desktop biometric attendance, shift scheduling, and automated payroll management for ZKTeco terminals on Windows 10/11.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={APP_META.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{tr('واتساب الدعم والتراخيص', 'WhatsApp Support')}</span>
                <span dir="ltr" className="tabular-nums opacity-90">
                  {APP_META.phone}
                </span>
              </a>

              <a
                href={APP_META.studioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-teal-500/40 text-xs font-bold transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>Right Advisor Studio</span>
              </a>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div>
              © 2026 {APP_META.developer}. {tr('جميع الحقوق محفوظة.', 'All rights reserved.')}
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="inline-flex items-center gap-1.5 hover:text-teal-600 dark:hover:text-teal-300 transition-colors cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{tr('سياسة الخصوصية', 'Privacy Policy')}</span>
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('license')}
                className="inline-flex items-center gap-1.5 hover:text-teal-600 dark:hover:text-teal-300 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{tr('اتفاقية الترخيص', 'License Agreement')}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* In-Page Legal Modal (Privacy / License) */}
      <AnimatePresence>
        {legalModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLegalModal(null)}
            className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={tr(modalData.titleAr, modalData.titleEn)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
                  {tr(modalData.titleAr, modalData.titleEn)}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  aria-label={tr('إغلاق', 'Close')}
                  className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {(lang === 'ar' ? modalData.itemsAr : modalData.itemsEn).map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0 mt-2" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
