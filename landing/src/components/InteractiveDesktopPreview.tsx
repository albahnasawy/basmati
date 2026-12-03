import React, { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  BookOpen,
  CalendarOff,
  Clock,
  Cpu,
  Database,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  Languages,
  LayoutDashboard,
  Lock,
  LogOut,
  Minus,
  Moon,
  RefreshCw,
  Settings,
  ShieldCheck,
  Square,
  Usb,
  UserCheck,
  UserX,
  Users,
  Wallet,
  Wifi,
  X,
} from 'lucide-react';
import {
  EXTRA_SYNC_PUNCHES,
  INITIAL_DEVICES,
  INITIAL_PUNCHES,
  WEEK_TREND_DATA,
  type Lang,
  type PunchLog,
  type SimulatedDevice,
} from '../data/content';
import { EASE_OUT_EXPO, RollingCounter } from './MotionPrimitives';

type PageId =
  | 'dashboard'
  | 'device'
  | 'employees'
  | 'shifts'
  | 'attendance'
  | 'leaves'
  | 'payroll'
  | 'reports'
  | 'guide'
  | 'settings';

const NAV_ITEMS: {
  id: PageId;
  ar: string;
  en: string;
  arDesc: string;
  enDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'dashboard',
    ar: 'لوحة التحكم',
    en: 'Dashboard',
    arDesc: 'نظرة عامة على الحضور اليومي والمؤشرات',
    enDesc: 'Overview of daily attendance and key metrics',
    icon: LayoutDashboard,
  },
  {
    id: 'device',
    ar: 'أجهزة البصمة',
    en: 'Biometric Devices',
    arDesc: 'تعدد الأجهزة والفروع، سحب البصمات، المراقبة الحية، وملفات USB',
    enDesc: 'Multi-device & branches, log sync, live monitor, and USB import',
    icon: Cpu,
  },
  {
    id: 'employees',
    ar: 'الموظفون',
    en: 'Employees',
    arDesc: 'سجلات الموظفين، الورديات، البصمات، والمزامنة مع الجهاز',
    enDesc: 'Employee profiles, shifts, fingerprints, and device sync',
    icon: Users,
  },
  {
    id: 'shifts',
    ar: 'الورديات والعطلات',
    en: 'Shifts & Holidays',
    arDesc: 'مواعيد العمل، فترات السماح، والإجازات الرسمية',
    enDesc: 'Work schedules, grace periods, and official holidays',
    icon: Clock,
  },
  {
    id: 'attendance',
    ar: 'سجل الحضور والانصراف',
    en: 'Attendance Logs',
    arDesc: 'الحضور اليومي، البصمات الخام، والملخص الشهري',
    enDesc: 'Daily attendance, raw punches, and monthly summary',
    icon: Fingerprint,
  },
  {
    id: 'leaves',
    ar: 'الإجازات والأذونات',
    en: 'Leaves & Permissions',
    arDesc: 'تسجيل واعتماد الإجازات وأذونات التأخير والانصراف',
    enDesc: 'Manage leaves, late/early permissions, and business trips',
    icon: CalendarOff,
  },
  {
    id: 'payroll',
    ar: 'الرواتب والخصومات',
    en: 'Payroll & Deductions',
    arDesc: 'الحساب الآلي للرواتب، الإضافي، والخصومات الشهرية',
    enDesc: 'Automated salary calculation, overtime, and monthly deductions',
    icon: Wallet,
  },
  {
    id: 'reports',
    ar: 'التقارير والتصدير',
    en: 'Reports & Export',
    arDesc: 'تقارير تفصيلية مع التصدير إلى Excel و PDF',
    enDesc: 'Detailed reports with Excel and PDF export',
    icon: FileSpreadsheet,
  },
  {
    id: 'guide',
    ar: 'دليل المستخدم',
    en: 'User Guide',
    arDesc: 'شرح تفاعلي خطوة بخطوة لإعداد وتشغيل بصمتي Pro مع أجهزة البصمة ZKTeco',
    enDesc: 'Interactive step-by-step guide to set up Basmati Pro with ZKTeco devices',
    icon: BookOpen,
  },
  {
    id: 'settings',
    ar: 'الإعدادات',
    en: 'Settings',
    arDesc: 'بيانات المنشأة، الأمان، قواعد الرواتب، والنسخ الاحتياطي',
    enDesc: 'Company profile, security, payroll rules, and backups',
    icon: Settings,
  },
];

const STAT_COLOR_MAP = {
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
};

export const InteractiveDesktopPreview: React.FC<{ lang: Lang }> = ({ lang }) => {
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'center center'],
  });
  const rotateX = useTransform(scrollYProgress, [0, 1], [4, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.98, 1]);

  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [syncing, setSyncing] = useState(false);
  const [syncBatchIdx, setSyncBatchIdx] = useState(0);
  const [punches, setPunches] = useState<PunchLog[]>(INITIAL_PUNCHES);
  const [devices, setDevices] = useState<SimulatedDevice[]>(INITIAL_DEVICES);
  const [usbMode, setUsbMode] = useState(false);
  const [shiftPreset, setShiftPreset] = useState<'morning' | 'overnight'>('morning');
  const [onTimeCount, setOnTimeCount] = useState(180);
  const [lateCount, setLateCount] = useState(14);
  const [absentCount] = useState(10);
  const [totalLogsCount, setTotalLogsCount] = useState(1248);

  const totalPresentToday = onTimeCount + lateCount;
  const activeMeta = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  const handleQuickSync = () => {
    if (syncing) return;
    setSyncing(true);
    setTimeout(() => {
      const nextPunch = EXTRA_SYNC_PUNCHES[syncBatchIdx % EXTRA_SYNC_PUNCHES.length];
      const freshPunch: PunchLog = {
        ...nextPunch,
        id: `${nextPunch.id}-${Date.now()}`,
      };
      setPunches((prev) => [freshPunch, ...prev.slice(0, 4)]);
      setSyncBatchIdx((i) => i + 1);
      setTotalLogsCount((c) => c + 3);
      if (nextPunch.status === 'late') {
        setLateCount((c) => c + 1);
      } else {
        setOnTimeCount((c) => c + 1);
      }
      setSyncing(false);
    }, 850);
  };

  const toggleDeviceActive = (id: string) => {
    setDevices((prev) =>
      prev.map((d) => (d.id === id ? { ...d, online: !d.online } : d))
    );
  };

  // Donut SVG geometry (exact proportions from Dashboard.tsx PieChart)
  const totalStatus = onTimeCount + lateCount + absentCount;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const onTimeLen = (onTimeCount / totalStatus) * circumference;
  const lateLen = (lateCount / totalStatus) * circumference;
  const absentLen = (absentCount / totalStatus) * circumference;

  const payrollMetrics =
    shiftPreset === 'morning'
      ? {
          shiftLabelAr: 'الوردية الصباحية (09:00 – 17:00)',
          shiftLabelEn: 'Morning Shift (09:00 – 17:00)',
          graceMin: 15,
          overtimeHrs: 18,
          deductionEgp: 450,
          netPayroll: 428500,
        }
      : {
          shiftLabelAr: 'الوردية الليلية (22:00 – 06:00)',
          shiftLabelEn: 'Overnight Shift (22:00 – 06:00)',
          graceMin: 20,
          overtimeHrs: 34,
          deductionEgp: 220,
          netPayroll: 461200,
        };

  const renderSourceBadge = (log: PunchLog) => {
    if (log.sourceType === 'usb') return tr('ملف USB', 'USB File');
    if (log.sourceType === 'live') {
      return `${tr('مباشر', 'Live')} — ${tr(log.branchAr, log.branchEn)}`;
    }
    return tr(log.branchAr, log.branchEn);
  };

  return (
    <div id="demo" ref={containerRef} className="relative" style={{ perspective: '1200px' }}>
      <motion.div
        style={prefersReducedMotion ? undefined : { rotateX, scale }}
        className="relative rounded-2xl overflow-hidden border border-slate-300/90 dark:border-slate-800 bg-slate-950 shadow-[0_24px_70px_-15px_rgba(2,6,23,0.55)] dark:shadow-[0_28px_80px_-18px_rgba(20,184,166,0.2)]"
      >
        {/* Exact TitleBar.tsx */}
        <div className="h-9 bg-slate-950 text-slate-200 border-b border-slate-800/90 flex items-center justify-between select-none">
          <div className="flex items-center gap-2.5 px-3.5 min-w-0">
            <img src="./logo.png" alt="Basmati Pro" className="w-5 h-5 rounded-md shrink-0" />
            <span className="text-xs font-bold text-white tracking-wide truncate">
              {tr(
                'بصمتي Pro — نظام إدارة الحضور والانصراف ZKTeco',
                'Basmati Pro — ZKTeco Attendance & Payroll System'
              )}
            </span>
            <span className="hidden sm:inline-block text-[11px] text-teal-400/90 border-s border-slate-700 ps-2.5 truncate">
              {tr('شركة النيل للتصنيع', 'Nile Manufacturing Co.')}
            </span>
          </div>

          <div className="flex items-center h-full shrink-0" aria-hidden="true">
            <span className="h-full w-10 flex items-center justify-center text-slate-300">
              <Minus className="w-3.5 h-3.5" />
            </span>
            <span className="h-full w-10 flex items-center justify-center text-slate-300">
              <Square className="w-3 h-3" />
            </span>
            <span className="h-full w-10 flex items-center justify-center text-slate-300 hover:bg-rose-600 hover:text-white transition-colors">
              <X className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* App Frame: Exact Sidebar + Main Content */}
        <div className="flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950">
          {/* Exact Sidebar.tsx (all 10 navigation items + footer) */}
          <aside className="lg:w-60 shrink-0 bg-slate-900 text-slate-200 flex flex-col border-b lg:border-b-0 lg:border-e border-slate-800 select-none">
            {/* Brand Header */}
            <div className="hidden lg:flex px-4 py-4 border-b border-slate-800/80 items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-900/40 shrink-0">
                <Fingerprint className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white truncate">
                  {tr('بصمتي Pro', 'Basmati Pro')}
                </div>
                <div className="text-[11px] text-teal-400 truncate">ZKTeco Pro</div>
              </div>
            </div>

            {/* 10 Menu Items */}
            <nav
              aria-label={tr('قائمة البرنامج', 'Application Navigation')}
              className="flex lg:flex-col gap-1 p-2.5 overflow-x-auto"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePage(item.id)}
                    className={`relative flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer text-start ${
                      active
                        ? 'text-white'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="app-sidebar-active"
                        transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                        className="absolute inset-0 rounded-xl bg-teal-600 shadow-md shadow-teal-950/50"
                      />
                    )}
                    <Icon className={`relative z-10 w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                    <span className="relative z-10 truncate">{tr(item.ar, item.en)}</span>
                  </button>
                );
              })}
            </nav>

            {/* Exact Sidebar Footer */}
            <div className="hidden lg:block mt-auto p-3 border-t border-slate-800/80 text-[10px] text-slate-400 space-y-1">
              <div className="flex items-center justify-between">
                <span>ZKTeco Pro</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-teal-400 tabular-nums">
                  v1.2.0
                </span>
              </div>
              <div className="text-slate-500 truncate">Right Advisor - Ahmed Al-Bahnasawy</div>
            </div>
          </aside>

          {/* Right/Main Workspace */}
          <div className="flex-1 min-w-0 flex flex-col bg-slate-50 dark:bg-slate-950/95">
            {/* Exact Header.tsx */}
            <div className="h-auto min-h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                  {activePage === 'dashboard'
                    ? tr('لوحة التحكم الرئيسية', 'Main Dashboard')
                    : activePage === 'device'
                      ? tr('إدارة أجهزة البصمة ZKTeco', 'ZKTeco Biometric Devices')
                      : tr(activeMeta.ar, activeMeta.en)}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {tr(activeMeta.arDesc, activeMeta.enDesc)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden xl:inline-block text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                  {tr('الأربعاء، 2 ديسمبر 2026', 'Wed, Dec 2, 2026')}
                </span>

                <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                  <Wifi className="w-3.5 h-3.5" />
                  <span className="tabular-nums">192.168.1.201</span>
                </div>

                <button
                  type="button"
                  onClick={handleQuickSync}
                  disabled={syncing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white shadow-xs transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? tr('جاري السحب...', 'Syncing...') : tr('سحب سريع', 'Quick Sync')}</span>
                </button>

                <span
                  aria-hidden="true"
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                >
                  <Languages className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                  <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
                </span>

                <span
                  aria-hidden="true"
                  className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  <Moon className="w-3.5 h-3.5" />
                </span>

                <span
                  aria-hidden="true"
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/70 text-[11px] font-semibold text-rose-600 dark:text-rose-400"
                >
                  <LogOut className="w-3 h-3" />
                  <span>{tr('خروج', 'Lock')}</span>
                </span>
              </div>
            </div>

            {/* Main Content Body */}
            <div className="relative p-4 sm:p-5 space-y-4 overflow-hidden">
              {/* Laser scan sweep overlay during Quick Sync */}
              <AnimatePresence>
                {syncing && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="pointer-events-none absolute inset-0 z-20 bg-teal-500/5"
                  >
                    <div className="absolute left-0 right-0 h-0.5 bg-teal-400 shadow-[0_0_16px_3px_rgba(20,184,166,0.85)] animate-bio-scan" />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 1. EXACT DASHBOARD.TSX VIEW */}
              {activePage === 'dashboard' && (
                <div className="space-y-4">
                  {/* 4 Exact StatCards matching StatCard.tsx */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                            {tr('إجمالي الموظفين النشطين', 'Total Active Employees')}
                          </p>
                          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            <RollingCounter value={218} immediate />
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                            {tr(`إجمالي السجلات: ${totalLogsCount}`, `Total Logs: ${totalLogsCount}`)}
                          </p>
                        </div>
                        <div className={`p-2.5 rounded-xl shrink-0 ${STAT_COLOR_MAP.blue}`}>
                          <Users className="w-5 h-5" />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                            {tr('الحضور اليوم', 'Present Today')}
                          </p>
                          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            <RollingCounter value={totalPresentToday} immediate />
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                            {tr(
                              `في الموعد: ${onTimeCount} | ناقصة: 0`,
                              `On Time: ${onTimeCount} | Incomplete: 0`
                            )}
                          </p>
                        </div>
                        <div className={`p-2.5 rounded-xl shrink-0 ${STAT_COLOR_MAP.emerald}`}>
                          <UserCheck className="w-5 h-5" />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                            {tr('المتأخرون اليوم', 'Late Today')}
                          </p>
                          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            <RollingCounter value={lateCount} immediate />
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                            {tr('إجمالي دقائق التأخير: 185 د', 'Total Late Minutes: 185 min')}
                          </p>
                        </div>
                        <div className={`p-2.5 rounded-xl shrink-0 ${STAT_COLOR_MAP.amber}`}>
                          <Clock className="w-5 h-5" />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                            {tr('الغائبون اليوم', 'Absent Today')}
                          </p>
                          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            <RollingCounter value={absentCount} immediate />
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                            {tr('إجازات ومأموريات: 4', 'Leaves & Trips: 4')}
                          </p>
                        </div>
                        <div className={`p-2.5 rounded-xl shrink-0 ${STAT_COLOR_MAP.rose}`}>
                          <UserX className="w-5 h-5" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Exact 2-Panel Charts Row matching Dashboard.tsx */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* 2-col 7-Day Attendance Trend BarChart */}
                    <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {tr('اتجاه الحضور خلال آخر 7 أيام', 'Attendance Trend (Last 7 Days)')}
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            {tr(
                              'مقارنة يومية بين الحضور والتأخير والغياب',
                              'Daily comparison of present, late, and absent'
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleQuickSync}
                          disabled={syncing}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
                        >
                          <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
                          <span>{tr('تحديث من الجهاز', 'Sync from Devices')}</span>
                        </button>
                      </div>

                      {/* Crisp Grouped BarChart matching Recharts output */}
                      <div className="h-44 flex items-end justify-between gap-2 sm:gap-3 pt-4 pb-1 px-2 border-b border-slate-200/80 dark:border-slate-800">
                        {WEEK_TREND_DATA.map((day) => {
                          const maxVal = 200;
                          return (
                            <div
                              key={day.label}
                              className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                            >
                              <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-32">
                                <div
                                  title={`${day.label}: ${day.present}`}
                                  style={{ height: `${Math.round((day.present / maxVal) * 100)}%` }}
                                  className="w-2 sm:w-2.5 rounded-t bg-[#10b981] transition-all duration-300"
                                />
                                <div
                                  title={`${day.label}: ${day.late}`}
                                  style={{ height: `${Math.max(10, Math.round((day.late / maxVal) * 100) * 2)}%` }}
                                  className="w-2 sm:w-2.5 rounded-t bg-[#f59e0b] transition-all duration-300"
                                />
                                <div
                                  title={`${day.label}: ${day.absent}`}
                                  style={{ height: `${Math.max(8, Math.round((day.absent / maxVal) * 100) * 2)}%` }}
                                  className="w-2 sm:w-2.5 rounded-t bg-[#f43f5e] transition-all duration-300"
                                />
                              </div>
                              <span className="text-[10px] text-slate-400 tabular-nums" dir="ltr">
                                {day.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Bottom Dot Legend matching Dashboard.tsx */}
                      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 pt-2.5 mt-1">
                        {[
                          { label: tr('حاضر', 'Present'), color: '#10b981' },
                          { label: tr('متأخر', 'Late'), color: '#f59e0b' },
                          { label: tr('غائب', 'Absent'), color: '#f43f5e' },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span>{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 1-col Today's Status Breakdown Donut */}
                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('توزيع حالات اليوم', "Today's Status Breakdown")}
                        </h3>
                        <p className="text-[11px] text-slate-400 tabular-nums">2026-12-02</p>
                      </div>

                      <div className="my-2 flex items-center justify-center">
                        <svg width="144" height="144" viewBox="0 0 144 144" aria-hidden="true">
                          <g transform="rotate(-90 72 72)">
                            <circle
                              cx="72"
                              cy="72"
                              r={radius}
                              fill="none"
                              stroke="#10b981"
                              strokeWidth="22"
                              strokeDasharray={`${onTimeLen} ${circumference}`}
                              strokeDashoffset={0}
                            />
                            <circle
                              cx="72"
                              cy="72"
                              r={radius}
                              fill="none"
                              stroke="#f59e0b"
                              strokeWidth="22"
                              strokeDasharray={`${lateLen} ${circumference}`}
                              strokeDashoffset={-onTimeLen}
                            />
                            <circle
                              cx="72"
                              cy="72"
                              r={radius}
                              fill="none"
                              stroke="#f43f5e"
                              strokeWidth="22"
                              strokeDasharray={`${absentLen} ${circumference}`}
                              strokeDashoffset={-(onTimeLen + lateLen)}
                            />
                          </g>
                        </svg>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                        {[
                          { label: tr('حاضر في الموعد', 'On Time'), val: onTimeCount, color: '#10b981' },
                          { label: tr('متأخر', 'Late'), val: lateCount, color: '#f59e0b' },
                          { label: tr('غائب', 'Absent'), val: absentCount, color: '#f43f5e' },
                        ].map((entry) => (
                          <div
                            key={entry.label}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: entry.color }}
                            />
                            <span className="tabular-nums">
                              {entry.label} ({entry.val})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Exact 5-Column Recent Punches Table matching Dashboard.tsx */}
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <Fingerprint className="w-4 h-4 text-teal-600" />
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('أحدث حركات البصمة المسحوبة', 'Latest Synced Punches')}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActivePage('attendance')}
                        className="text-xs font-bold text-teal-600 hover:text-teal-700 dark:text-teal-400 cursor-pointer"
                      >
                        {tr('عرض السجل الكامل ←', 'View Full Log →')}
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-start">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[11px]">
                            <th className="py-2 px-2.5 text-start font-semibold">{tr('الكود', 'Code')}</th>
                            <th className="py-2 px-2.5 text-start font-semibold">{tr('اسم الموظف', 'Employee Name')}</th>
                            <th className="py-2 px-2.5 text-start font-semibold">{tr('القسم', 'Department')}</th>
                            <th className="py-2 px-2.5 text-start font-semibold">{tr('التوقيت', 'Timestamp')}</th>
                            <th className="py-2 px-2.5 text-start font-semibold">{tr('المصدر', 'Source')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          <AnimatePresence initial={false}>
                            {punches.slice(0, 4).map((log) => (
                              <motion.tr
                                key={log.id}
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                                className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                              >
                                <td className="py-2 px-2.5 tabular-nums text-[11px] text-slate-600 dark:text-slate-300">
                                  {log.empId}
                                </td>
                                <td className="py-2 px-2.5 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                  {tr(log.nameAr, log.nameEn)}
                                </td>
                                <td className="py-2 px-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {tr(log.departmentAr, log.departmentEn)}
                                </td>
                                <td
                                  className="py-2 px-2.5 tabular-nums text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap"
                                  dir="ltr"
                                >
                                  {log.time}
                                </td>
                                <td className="py-2 px-2.5 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                                    {renderSourceBadge(log)}
                                  </span>
                                </td>
                              </motion.tr>
                            ))}
                          </AnimatePresence>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. BIOMETRIC DEVICES VIEW */}
              {activePage === 'device' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {tr('الأجهزة المتصلة والفروع (منفذ 4370)', 'Connected Branch Terminals (Port 4370)')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setUsbMode((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        usbMode
                          ? 'bg-amber-500/15 border-amber-500/35 text-amber-700 dark:text-amber-300'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Usb className="w-3.5 h-3.5" />
                      <span>
                        {usbMode
                          ? tr('وضع USB: استيراد attlog.dat', 'USB Mode: attlog.dat')
                          : tr('استيراد ملفات USB', 'USB Import Fallback')}
                      </span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {devices.map((dev) => (
                      <div
                        key={dev.id}
                        className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                              {tr(dev.nameAr, dev.nameEn)}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                              {dev.model}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            <span dir="ltr">{dev.ip}:{dev.port}</span>
                            <span>·</span>
                            <span>{dev.employees} {tr('موظف', 'users')}</span>
                            <span>·</span>
                            <span dir="ltr">{dev.latencyMs}ms</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleDeviceActive(dev.id)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
                            dev.online
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {dev.online ? tr('متصل ونشط', 'Online & Active') : tr('معطل', 'Paused')}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. PAYROLL & SHIFTS VIEWS */}
              {(activePage === 'payroll' || activePage === 'shifts') && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShiftPreset('morning')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        shiftPreset === 'morning'
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {tr('وردية صباحية', 'Morning Shift')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShiftPreset('overnight')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        shiftPreset === 'overnight'
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {tr('وردية ليلية (عبر منتصف الليل)', 'Overnight Shift')}
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {tr(payrollMetrics.shiftLabelAr, payrollMetrics.shiftLabelEn)}
                      </span>
                      <span className="text-teal-600 dark:text-teal-400 font-bold tabular-nums">
                        {tr(`فترة سماح ${payrollMetrics.graceMin} د`, `${payrollMetrics.graceMin}m grace`)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {tr('ساعات إضافية', 'Overtime')}
                        </div>
                        <div className="mt-1 text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                          <RollingCounter value={payrollMetrics.overtimeHrs} suffix="h" immediate />
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {tr('خصومات التأخير', 'Deductions')}
                        </div>
                        <div className="mt-1 text-lg font-extrabold text-rose-600 dark:text-rose-400">
                          <RollingCounter value={payrollMetrics.deductionEgp} immediate />
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {tr('صافي الكشف', 'Net Payroll')}
                        </div>
                        <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                          <RollingCounter value={payrollMetrics.netPayroll} immediate />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 4. SETTINGS / SECURITY VIEW */}
              {activePage === 'settings' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-500/15 flex items-center justify-center shrink-0">
                      <Lock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {tr('حماية الدخول بكلمة مرور مشفّرة', 'Encrypted Local Login Security')}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        {tr(
                          'دخول افتراضي (admin / admin) مع زر قفل فوري في الشريط العلوي وإمكانية تغيير كلمة المرور من الإعدادات.',
                          'Default admin / admin credentials with instant header lock and password change inside Settings.'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                      <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {tr('حفظ دائم في SQLite + نسخ احتياطي', 'Persistent SQLite + One-Click Backup')}
                      </div>
                      <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                        {tr('قاعدة بيانات SQLite محلية · جاهز للنسخ الاحتياطي', 'Local SQLite Database · Backup Ready')}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. OTHER AUTHENTIC MODULE PREVIEWS (employees, attendance, leaves, reports, guide) */}
              {(activePage === 'employees' ||
                activePage === 'attendance' ||
                activePage === 'leaves' ||
                activePage === 'reports' ||
                activePage === 'guide') && (
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {activePage === 'reports' ? (
                        <FileText className="w-4 h-4 text-teal-600" />
                      ) : activePage === 'guide' ? (
                        <BookOpen className="w-4 h-4 text-teal-600" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-teal-600" />
                      )}
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {tr(activeMeta.ar, activeMeta.en)}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePage('dashboard')}
                      className="text-xs font-bold text-teal-600 dark:text-teal-400 cursor-pointer"
                    >
                      {tr('العودة للوحة التحكم', 'Back to Dashboard')}
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tr(activeMeta.arDesc, activeMeta.enDesc)}
                  </p>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[11px]">
                          <th className="py-2 px-2.5 text-start">{tr('الكود', 'Code')}</th>
                          <th className="py-2 px-2.5 text-start">{tr('اسم الموظف', 'Employee Name')}</th>
                          <th className="py-2 px-2.5 text-start">{tr('القسم', 'Department')}</th>
                          <th className="py-2 px-2.5 text-start">{tr('التوقيت', 'Timestamp')}</th>
                          <th className="py-2 px-2.5 text-start">{tr('المصدر', 'Source')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {punches.slice(0, 4).map((log) => (
                          <tr key={`sub-${log.id}`}>
                            <td className="py-2 px-2.5 tabular-nums">{log.empId}</td>
                            <td className="py-2 px-2.5 font-semibold text-slate-800 dark:text-slate-200">
                              {tr(log.nameAr, log.nameEn)}
                            </td>
                            <td className="py-2 px-2.5 text-slate-500 dark:text-slate-400">
                              {tr(log.departmentAr, log.departmentEn)}
                            </td>
                            <td className="py-2 px-2.5 tabular-nums" dir="ltr">
                              {log.time}
                            </td>
                            <td className="py-2 px-2.5">
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                                {renderSourceBadge(log)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
