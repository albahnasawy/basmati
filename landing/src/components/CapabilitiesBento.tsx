import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Clock,
  Cpu,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  Languages,
  Network,
  ShieldCheck,
  Usb,
  Wifi,
} from 'lucide-react';
import { Chip } from '@heroui/react';
import { INITIAL_DEVICES, type Lang } from '../data/content';
import { RevealBlock, RollingCounter, SpotlightSurface } from './MotionPrimitives';

export const CapabilitiesBento: React.FC<{ lang: Lang }> = ({ lang }) => {
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const [selectedBranch, setSelectedBranch] = useState(0);
  const [connMode, setConnMode] = useState<'lan' | 'usb'>('lan');
  const [overtimeHours, setOvertimeHours] = useState<number>(12);

  const activeDev = INITIAL_DEVICES[selectedBranch];
  const calculatedBonus = overtimeHours * 85;

  return (
    <section id="capabilities" className="py-20 sm:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
        <RevealBlock className="max-w-3xl space-y-3">
          <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black tracking-tight text-slate-950 dark:text-white leading-tight">
            {tr(
              'مصمم لإدارة الفروع والرواتب بدون تعقيد السحابة',
              'Built for multi-branch terminals and automated payroll'
            )}
          </h2>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {tr(
              'كل أداة في بصمتي Pro مبنية لتختصر وقت شؤون العاملين من ساعات المراجعة اليدوية إلى ضغطة زر واحدة على جهازك المكتبي.',
              'Every module inside Basmati Pro replaces manual spreadsheet reconciliation with deterministic, local-first biometric workflows.'
            )}
          </p>
        </RevealBlock>

        {/* Asymmetric Architectural Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Panel 1 (Wide 7 cols): Multi-Device LAN Topology */}
          <RevealBlock className="lg:col-span-7">
            <SpotlightSurface className="h-full rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-6 sm:p-7 shadow-sm flex flex-col justify-between gap-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 max-w-lg">
                  <div className="inline-flex items-center gap-2 text-teal-700 dark:text-teal-300 font-bold text-sm">
                    <Network className="w-4 h-4" />
                    <span>{tr('تعدد الأجهزة والفروع', 'Multi-Device & Branch Topology')}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white">
                    {tr('اسحب البصمات من جميع الفروع بضغطة واحدة', 'Pull attendance across every branch in one click')}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tr(
                      'اكتشاف تلقائي في الشبكة المحلية LAN/Wi-Fi على منفذ 4370 لأجهزة الإدارة والمصنع والمخازن مع تسجيل اسم الجهاز لكل حركة حضور.',
                      'Auto-discover ZKTeco devices across LAN or Wi-Fi on port 4370 and tag every punch with its source terminal.'
                    )}
                  </p>
                </div>

                <Chip variant="soft" color="success" size="sm" className="font-bold">
                  <Chip.Label>{tr('تزامن متوازي', 'Parallel Sync')}</Chip.Label>
                </Chip>
              </div>

              {/* Interactive Branch Topology SVG + Selector */}
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {INITIAL_DEVICES.map((dev, idx) => (
                    <button
                      key={dev.id}
                      type="button"
                      onClick={() => setSelectedBranch(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        selectedBranch === idx
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-teal-500/40'
                      }`}
                    >
                      {tr(dev.nameAr, dev.nameEn)}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <div className="sm:col-span-2 flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/15 flex items-center justify-center shrink-0">
                      <Cpu className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {activeDev.model} — {tr(activeDev.nameAr, activeDev.nameEn)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums" dir="ltr">
                        TCP {activeDev.ip}:{activeDev.port} · {activeDev.latencyMs}ms ping
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/25 text-center">
                    <div className="text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                      {tr('الموظفون المسجلون', 'Enrolled Users')}
                    </div>
                    <div className="text-xl font-black text-teal-700 dark:text-teal-200">
                      <RollingCounter value={activeDev.employees} immediate />
                    </div>
                  </div>
                </div>
              </div>
            </SpotlightSurface>
          </RevealBlock>

          {/* Panel 2 (5 cols): Excel <-> Device Fingerprint-Safe Sync */}
          <RevealBlock delay={0.06} className="lg:col-span-5">
            <SpotlightSurface className="h-full rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-6 sm:p-7 shadow-sm flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{tr('مزامنة Excel الآمنة', 'Fingerprint-Safe Excel Sync')}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white">
                  {tr('ارفع الموظفين دون مسح البصمات', 'Push employees without wiping fingerprints')}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tr(
                    'استورد بيانات الموظفين من قالب Excel وادفعها لأي جهاز مستهدف مع الحفاظ الكامل على قوالب البصمات والأسماء العربية.',
                    'Download an Excel template, bulk import staff, and push updates to any selected terminal while keeping enrolled biometric templates intact.'
                  )}
                </p>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    icon: FileSpreadsheet,
                    ar: '1. تحميل قالب Excel الجاهز وتعبئة الأكواد والأسماء',
                    en: '1. Import structured .xlsx employee roster',
                    badgeAr: 'أسماء عربية سليمة',
                    badgeEn: 'Arabic Safe',
                  },
                  {
                    icon: ArrowLeftRight,
                    ar: '2. مطابقة ذكية مع بيانات الجهاز المستهدف',
                    en: '2. Smart diff against target branch terminal',
                    badgeAr: 'حفظ القوالب',
                    badgeEn: 'Zero Loss',
                  },
                  {
                    icon: Fingerprint,
                    ar: '3. دفع الموظفين مع بقاء بصمات الإصبع سليمة 100%',
                    en: '3. Push profiles while preserving fingerprint templates',
                    badgeAr: 'مؤكد',
                    badgeEn: 'Verified',
                  },
                ].map((step) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.en}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {tr(step.ar, step.en)}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                        {tr(step.badgeAr, step.badgeEn)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </SpotlightSurface>
          </RevealBlock>

          {/* Panel 3 (5 cols): Interactive Overnight Shifts & Payroll Preview */}
          <RevealBlock delay={0.08} className="lg:col-span-5">
            <SpotlightSurface className="h-full rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-6 sm:p-7 shadow-sm flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-300 font-bold text-sm">
                  <Clock className="w-4 h-4" />
                  <span>{tr('الورديات الليلية والرواتب', 'Overnight Shifts & Payroll')}</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-950 dark:text-white">
                  {tr('محرك رواتب وإضافي آلي بالكامل', 'Automated overtime, leaves & payroll engine')}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tr(
                    'حساب دقيق للورديات المتداخلة ليلاً، العطلات الرسمية، الأذونات، دقائق التأخير، وصافي الراتب المستحق.',
                    'Handles cross-midnight shifts, public holidays, permissions, late deductions, and monthly net payroll.'
                  )}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/75 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                  <span>{tr('تجربة حساب ساعات الإضافي', 'Overtime Estimator')}</span>
                  <span className="tabular-nums text-teal-600 dark:text-teal-300">
                    {overtimeHours} {tr('ساعة', 'hrs')}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={40}
                  step={2}
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(Number(e.target.value))}
                  aria-label={tr('ساعات العمل الإضافي', 'Overtime hours')}
                  className="w-full accent-teal-500 cursor-pointer"
                />
                <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    {tr('قيمة الإضافي المضافة للراتب', 'Calculated Overtime Pay')}
                  </span>
                  <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                    +<RollingCounter value={calculatedBonus} immediate />
                  </span>
                </div>
              </div>
            </SpotlightSurface>
          </RevealBlock>

          {/* Panel 4 (7 cols): Dual Connectivity (LAN Live vs USB Fallback) + Reports & Bilingual */}
          <RevealBlock delay={0.12} className="lg:col-span-7">
            <SpotlightSurface className="h-full rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-6 sm:p-7 shadow-sm flex flex-col justify-between gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left: LAN vs USB interactive toggle */}
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 text-teal-700 dark:text-teal-300 font-bold text-sm">
                    <Wifi className="w-4 h-4" />
                    <span>{tr('مرونة الاتصال والاستيراد', 'LAN Real-Time + USB Fallback')}</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-950 dark:text-white">
                    {tr('مراقبة حية أو استيراد USB', 'Live stream or offline USB')}
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConnMode('lan')}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        connMode === 'lan'
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Wifi className="w-3.5 h-3.5" />
                      <span>Wi-Fi / LAN</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConnMode('usb')}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        connMode === 'usb'
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Usb className="w-3.5 h-3.5" />
                      <span>USB Drive</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed min-h-[3.2rem]">
                    {connMode === 'lan'
                      ? tr(
                          'مراقبة لحظية للبصمات بمجرد وضع الموظف إصبعه على الجهاز المتصل بالراوتر أو الشبكة المحلية.',
                          'Real-time live punch stream capturing every attendance event the moment an employee scans at the terminal.'
                        )
                      : tr(
                          'استيراد مباشر لملفات الفلاشة attlog.dat و user.dat للفروع البعيدة غير المتصلة بالشبكة.',
                          'Direct import for attlog.dat and user.dat exported from disconnected terminals onto a USB stick.'
                        )}
                  </p>
                </div>

                {/* Right: Exports & Bilingual & Security */}
                <div className="space-y-3 border-t md:border-t-0 md:border-s border-slate-200 dark:border-slate-800 pt-4 md:pt-0 md:ps-6 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <FileText className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {tr('تقارير PDF (A4) و Excel (.xlsx) منسقة', 'Formatted A4 PDF & Excel (.xlsx) Exports')}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          {tr(
                            'تقارير يومية وشهرية ورواتب جاهزة للطباعة والاعتماد المالي.',
                            'Print-ready attendance sheets and payroll statements.'
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Languages className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {tr('تبديل فوري عربي RTL / إنجليزي LTR', 'Instant Arabic RTL / English LTR Switch')}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          {tr(
                            'ضبط تلقائي لاتجاه الجداول والواجهات والخطوط مع خط Cairo.',
                            'Automatic direction mirroring for tables, sidebars, and reports.'
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {tr('نسخ احتياطي واستعادة (.db) بضغطة واحدة', 'One-Click SQLite (.db) Backup & Restore')}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          {tr(
                            'بياناتك تبقى على جهازك 100% دون اشتراكات شهرية.',
                            'Zero cloud lock-in or recurring per-seat fees.'
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </SpotlightSurface>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
};
