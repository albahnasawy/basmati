import React from 'react';
import { DownloadCloud, Network, FileCheck2 } from 'lucide-react';
import type { Lang } from '../data/content';
import { RevealBlock } from './MotionPrimitives';

export const WorkflowTimeline: React.FC<{ lang: Lang }> = ({ lang }) => {
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  const steps = [
    {
      num: '01',
      icon: DownloadCloud,
      titleAr: 'ثبّت البرنامج في أقل من دقيقة',
      titleEn: 'Install in under 60 seconds',
      descAr:
        'شغّل ملف التثبيت على Windows 10 أو 11 دون الحاجة لأي برامج إضافية أو إعدادات معقدة، ثم سجّل الدخول فوراً بـ admin / admin.',
      descEn:
        'Run the installer on Windows 10/11 (x64) with zero external software or setup, then sign in immediately with admin / admin.',
      metaAr: '110 MB · بدون إنترنت',
      metaEn: '110 MB · Offline Ready',
    },
    {
      num: '02',
      icon: Network,
      titleAr: 'اربط أجهزة ZKTeco أو استورد Excel',
      titleEn: 'Discover ZKTeco terminals or import Excel',
      descAr:
        'ابحث تلقائياً عن أجهزة البصمة المتصلة عبر الشبكة المحلية أو الواي فاي على منفذ 4370، أو استورد موظفيك عبر قالب Excel وادفعهم للأجهزة مع حفظ البصمات.',
      descEn:
        'Auto-scan LAN/Wi-Fi for port 4370 devices across branches, or upload your Excel staff template and push profiles safely.',
      metaAr: 'منفذ 4370 · تعدد الفروع',
      metaEn: 'Port 4370 · Multi-Branch',
    },
    {
      num: '03',
      icon: FileCheck2,
      titleAr: 'راقب الحضور واعتمد كشوف الرواتب',
      titleEn: 'Monitor live punches & export payroll',
      descAr:
        'تابع البصمات لحظياً، عالج الإجازات والأذونات والورديات الليلية، ثم صدّر تقارير الحضور والرواتب بصيغتي Excel (.xlsx) و PDF (A4) جاهزة للطباعة.',
      descEn:
        'Watch live punches stream in, reconcile leaves and overnight shifts, and export formatted Excel (.xlsx) and A4 PDF payroll reports.',
      metaAr: 'Excel + PDF A4',
      metaEn: 'Excel + A4 PDF',
    },
  ];

  return (
    <section
      id="workflow"
      className="py-20 sm:py-24 border-y border-slate-200/80 dark:border-slate-800/80 bg-slate-100/60 dark:bg-slate-900/35"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
        <RevealBlock className="max-w-2xl space-y-3">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 dark:text-white">
            {tr('من التثبيت إلى أول كشف رواتب في 3 خطوات', 'From installer to first payroll in 3 steps')}
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-300">
            {tr(
              'مسار تشغيل مباشر يلائم الشركات والمصانع والعيادات دون الحاجة لفريق تقني متخصص.',
              'A straightforward deployment sequence engineered for HR and operations teams without dedicated IT.'
            )}
          </p>
        </RevealBlock>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <RevealBlock key={step.num} delay={idx * 0.08}>
                <div className="h-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 flex flex-col justify-between gap-6 shadow-xs">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-2xl bg-teal-500/12 dark:bg-teal-500/15 border border-teal-500/25 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-teal-700 dark:text-teal-300" />
                      </div>
                      <span className="font-mono text-2xl font-black text-slate-300 dark:text-slate-700 tabular-nums">
                        {step.num}
                      </span>
                    </div>

                    <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">
                      {tr(step.titleAr, step.titleEn)}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {tr(step.descAr, step.descEn)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-teal-700 dark:text-teal-300">
                    <span>{tr(step.metaAr, step.metaEn)}</span>
                  </div>
                </div>
              </RevealBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
};
