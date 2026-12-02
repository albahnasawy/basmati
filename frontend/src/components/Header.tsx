import React from 'react';
import { Moon, Sun, Wifi, WifiOff, RefreshCw, DownloadCloud } from 'lucide-react';
import { formatArabicDate } from '../api/client';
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
}

const pageTitles: Record<PageId, { title: string; desc: string }> = {
  dashboard: { title: 'لوحة التحكم الرئيسية', desc: 'نظرة عامة على الحضور اليومي والمؤشرات' },
  device: { title: 'إدارة أجهزة البصمة ZKTeco', desc: 'تعدد الأجهزة والفروع، سحب البصمات، المراقبة الحية، وملفات USB' },
  employees: { title: 'إدارة الموظفين', desc: 'سجلات الموظفين، الورديات، البصمات، والمزامنة مع الجهاز' },
  shifts: { title: 'الورديات والعطلات الرسمية', desc: 'مواعيد العمل، فترات السماح، والإجازات الرسمية' },
  attendance: { title: 'سجل الحضور والانصراف', desc: 'الحضور اليومي، البصمات الخام، والملخص الشهري' },
  leaves: { title: 'الإجازات والأذونات والمأموريات', desc: 'تسجيل واعتماد الإجازات وأذونات التأخير والانصراف' },
  payroll: { title: 'الرواتب والخصومات', desc: 'الحساب الآلي للرواتب، الإضافي، والخصومات الشهرية' },
  reports: { title: 'مركز التقارير والتصدير', desc: 'تقارير تفصيلية مع التصدير إلى Excel و PDF بالعربية' },
  guide: { title: 'دليل المستخدم', desc: 'شرح تفاعلي خطوة بخطوة لإعداد وتشغيل بصمتي Pro مع أجهزة البصمة ZKTeco' },
  settings: { title: 'إعدادات النظام', desc: 'بيانات المنشأة، قواعد الرواتب، والنسخ الاحتياطي' },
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
}) => {
  const meta = pageTitles[activePage];
  const todayLabel = formatArabicDate(new Date());

  return (
    <header className="no-print h-16 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">{meta.title}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{meta.desc}</p>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {updateInfo?.has_update && onOpenUpdateModal && (
          <button
            onClick={onOpenUpdateModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-xs animate-pulse cursor-pointer"
            title="يتوفر إصدار جديد من البرنامج"
          >
            <DownloadCloud className="w-3.5 h-3.5" />
            <span>تحديث متاح (v{updateInfo.latest_version})</span>
          </button>
        )}

        <span className="hidden lg:inline-block text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
          {todayLabel}
        </span>

        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
            deviceConnected === true
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
              : deviceConnected === false
                ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
          }`}
          title={`عنوان الجهاز: ${deviceIp}`}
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
          title="سحب البصمات الآن من جميع الأجهزة النشطة"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>سحب سريع</span>
        </button>

        <button
          onClick={onToggleDark}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title={darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
