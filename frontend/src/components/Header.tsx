import React from 'react';
import { Moon, Sun, Wifi, WifiOff, RefreshCw, DownloadCloud, Languages, LogOut } from 'lucide-react';
import { formatArabicDate } from '../api/client';
import { useI18n } from '../i18n';
import type { PageId, UpdateCheckResult } from '../types';

interface HeaderProps {
  activePage: PageId;
  darkMode: boolean;
  onToggleDark: () => void;
  deviceIp: string;
  deviceConnected: boolean | null;
  onQuickSync: () => void;
  syncing: boolean;
  updateInfo?: UpdateCheckResult | null;
  onOpenUpdateModal?: () => void;
  username?: string;
  onLogout?: () => void;
}

const pageTitles: Record<PageId, { arTitle: string; arDesc: string; enTitle: string; enDesc: string }> = {
  dashboard: {
    arTitle: 'لوحة التحكم الرئيسية',
    arDesc: 'نظرة عامة على الحضور اليومي والمؤشرات',
    enTitle: 'Main Dashboard',
    enDesc: 'Overview of daily attendance and key metrics',
  },
  device: {
    arTitle: 'إدارة أجهزة البصمة ZKTeco',
    arDesc: 'تعدد الأجهزة والفروع، سحب البصمات، المراقبة الحية، وملفات USB',
    enTitle: 'ZKTeco Biometric Devices',
    enDesc: 'Multi-device & branches, log sync, live monitor, and USB import',
  },
  employees: {
    arTitle: 'إدارة الموظفين',
    arDesc: 'سجلات الموظفين، الورديات، البصمات، والمزامنة مع الجهاز',
    enTitle: 'Employee Management',
    enDesc: 'Employee profiles, shifts, fingerprints, and device sync',
  },
  shifts: {
    arTitle: 'الورديات والعطلات الرسمية',
    arDesc: 'مواعيد العمل، فترات السماح، والإجازات الرسمية',
    enTitle: 'Shifts & Public Holidays',
    enDesc: 'Work schedules, grace periods, and official holidays',
  },
  attendance: {
    arTitle: 'سجل الحضور والانصراف',
    arDesc: 'الحضور اليومي، البصمات الخام، والملخص الشهري',
    enTitle: 'Attendance Logs',
    enDesc: 'Daily attendance, raw punches, and monthly summary',
  },
  leaves: {
    arTitle: 'الإجازات والأذونات والمأموريات',
    arDesc: 'تسجيل واعتماد الإجازات وأذونات التأخير والانصراف',
    enTitle: 'Leaves & Permissions',
    enDesc: 'Manage leaves, late/early permissions, and business trips',
  },
  payroll: {
    arTitle: 'الرواتب والخصومات',
    arDesc: 'الحساب الآلي للرواتب، الإضافي، والخصومات الشهرية',
    enTitle: 'Payroll & Deductions',
    enDesc: 'Automated salary calculation, overtime, and monthly deductions',
  },
  reports: {
    arTitle: 'مركز التقارير والتصدير',
    arDesc: 'تقارير تفصيلية مع التصدير إلى Excel و PDF',
    enTitle: 'Reports & Export Center',
    enDesc: 'Detailed reports with Excel and PDF export',
  },
  guide: {
    arTitle: 'دليل المستخدم',
    arDesc: 'شرح تفاعلي خطوة بخطوة لإعداد وتشغيل بصمتي Pro مع أجهزة البصمة ZKTeco',
    enTitle: 'User Guide',
    enDesc: 'Interactive step-by-step guide to set up Basmati Pro with ZKTeco devices',
  },
  settings: {
    arTitle: 'إعدادات النظام',
    arDesc: 'بيانات المنشأة، الأمان، قواعد الرواتب، والنسخ الاحتياطي',
    enTitle: 'System Settings',
    enDesc: 'Company profile, security, payroll rules, and backups',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activePage,
  darkMode,
  onToggleDark,
  deviceIp,
  deviceConnected,
  onQuickSync,
  syncing,
  updateInfo,
  onOpenUpdateModal,
  username,
  onLogout,
}) => {
  const { lang, toggleLang, tr } = useI18n();
  const meta = pageTitles[activePage];
  const todayLabel = formatArabicDate(new Date(), lang);

  return (
    <header className="no-print h-16 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
          {tr(meta.arTitle, meta.enTitle)}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {tr(meta.arDesc, meta.enDesc)}
        </p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {updateInfo?.has_update && onOpenUpdateModal && (
          <button
            onClick={onOpenUpdateModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-xs animate-pulse cursor-pointer"
            title={tr('يتوفر إصدار جديد من البرنامج', 'A new application version is available')}
          >
            <DownloadCloud className="w-3.5 h-3.5" />
            <span>{tr(`تحديث متاح (v${updateInfo.latest_version})`, `Update Available (v${updateInfo.latest_version})`)}</span>
          </button>
        )}

        <span className="hidden xl:inline-block text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
          {todayLabel}
        </span>

        <div
          className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
            deviceConnected === true
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
              : deviceConnected === false
                ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
          }`}
          title={tr(`عنوان الجهاز: ${deviceIp}`, `Device IP: ${deviceIp}`)}
        >
          {deviceConnected === true ? (
            <Wifi className="w-3.5 h-3.5" />
          ) : (
            <WifiOff className="w-3.5 h-3.5" />
          )}
          <span className="tabular-nums">{deviceIp}</span>
        </div>

        <button
          onClick={onQuickSync}
          disabled={syncing}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white shadow-xs transition-colors cursor-pointer"
          title={tr('سحب البصمات الآن من جميع الأجهزة النشطة', 'Pull attendance logs from all active devices')}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{tr('سحب سريع', 'Quick Sync')}</span>
        </button>

        <button
          onClick={toggleLang}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title={tr('تبديل اللغة إلى الإنجليزية (LTR)', 'Switch language to Arabic (RTL)')}
        >
          <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
        </button>

        <button
          onClick={onToggleDark}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title={darkMode ? tr('الوضع النهاري', 'Light Mode') : tr('الوضع الليلي', 'Dark Mode')}
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {onLogout && (
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/70 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            title={tr(`تسجيل الخروج (${username || 'admin'})`, `Sign out (${username || 'admin'})`)}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{tr('خروج', 'Lock')}</span>
          </button>
        )}
      </div>
    </header>
  );
};
