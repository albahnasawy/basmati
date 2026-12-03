import React from 'react';
import { ExternalLink, FileText, MessageCircle, Shield } from 'lucide-react';
import { APP_META, type Lang } from '../data/content';

export const Footer: React.FC<{ lang: Lang }> = ({ lang }) => {
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  return (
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
            <a
              href="./privacy.html"
              className="inline-flex items-center gap-1.5 hover:text-teal-600 dark:hover:text-teal-300 transition-colors"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{tr('سياسة الخصوصية', 'Privacy Policy')}</span>
            </a>
            <a
              href="./terms.html"
              className="inline-flex items-center gap-1.5 hover:text-teal-600 dark:hover:text-teal-300 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{tr('اتفاقية الترخيص', 'Terms & EULA')}</span>
            </a>
            <a
              href="./support.html"
              className="inline-flex items-center gap-1.5 hover:text-teal-600 dark:hover:text-teal-300 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{tr('الدعم الفني', 'Support')}</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
