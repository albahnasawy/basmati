import React from 'react';
import { Cpu, Database, HardDrive, Languages, Network, ShieldCheck } from 'lucide-react';
import type { Lang } from '../data/content';
import { RevealBlock } from './MotionPrimitives';

export const HardwareSignalStrip: React.FC<{ lang: Lang }> = ({ lang }) => {
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  const specs = [
    {
      icon: Cpu,
      label: tr('أجهزة ZKTeco المدعومة', 'Supported Terminals'),
      value: 'K14 · K20 · K30 · K40 · iClock · F18',
    },
    {
      icon: Network,
      label: tr('بروتوكول الاتصال', 'Network Protocol'),
      value: 'LAN / Wi-Fi · Port 4370',
    },
    {
      icon: HardDrive,
      label: tr('نظام التشغيل', 'Desktop Platform'),
      value: 'Windows 10 / 11 (x64)',
    },
    {
      icon: Database,
      label: tr('قاعدة البيانات', 'Local Storage'),
      value: tr('SQLite — حفظ محلي دائم', 'SQLite — Local Storage'),
    },
    {
      icon: ShieldCheck,
      label: tr('تشفير الدخول', 'Auth Security'),
      value: tr('دخول آمن بكلمة مرور مشفرة', 'Encrypted Local Password'),
    },
    {
      icon: Languages,
      label: tr('الواجهات والتقارير', 'Interface & Export'),
      value: tr('عربي RTL + إنجليزي LTR', 'Arabic RTL + English LTR'),
    },
  ];

  return (
    <section
      aria-label={tr('المواصفات الفنية والتوافق', 'Technical specifications and compatibility')}
      className="border-y border-slate-200/90 dark:border-slate-800/80 bg-slate-100/70 dark:bg-slate-900/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
        <RevealBlock y={12}>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {specs.map((spec) => {
              const Icon = spec.icon;
              return (
                <div
                  key={spec.label}
                  className="flex items-start gap-2.5 min-w-0"
                >
                  <div className="w-8 h-8 rounded-lg bg-teal-500/12 dark:bg-teal-500/15 border border-teal-500/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      {spec.label}
                    </div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 tabular-nums leading-snug">
                      {spec.value}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </RevealBlock>
      </div>
    </section>
  );
};
