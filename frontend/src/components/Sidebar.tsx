import React from 'react';
import {
  LayoutDashboard,
  Cpu,
  Users,
  Clock,
  Fingerprint,
  CalendarOff,
  Wallet,
  FileSpreadsheet,
  BookOpen,
  Settings,
} from 'lucide-react';
import type { PageId } from '../types';
import { useI18n } from '../i18n';

interface SidebarProps {
  activePage: PageId;
  onSelect: (page: PageId) => void;
  companyName: string;
}

const navItems: { id: PageId; ar: string; en: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', ar: 'لوحة التحكم', en: 'Dashboard', icon: LayoutDashboard },
  { id: 'device', ar: 'أجهزة البصمة', en: 'Biometric Devices', icon: Cpu },
  { id: 'employees', ar: 'الموظفون', en: 'Employees', icon: Users },
  { id: 'shifts', ar: 'الورديات والعطلات', en: 'Shifts & Holidays', icon: Clock },
  { id: 'attendance', ar: 'سجل الحضور والانصراف', en: 'Attendance Logs', icon: Fingerprint },
  { id: 'leaves', ar: 'الإجازات والأذونات', en: 'Leaves & Permissions', icon: CalendarOff },
  { id: 'payroll', ar: 'الرواتب والخصومات', en: 'Payroll & Deductions', icon: Wallet },
  { id: 'reports', ar: 'التقارير والتصدير', en: 'Reports & Export', icon: FileSpreadsheet },
  { id: 'guide', ar: 'دليل المستخدم', en: 'User Guide', icon: BookOpen },
  { id: 'settings', ar: 'الإعدادات', en: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ activePage, onSelect, companyName }) => {
  const { tr } = useI18n();
  return (
    <aside className="no-print w-64 shrink-0 bg-slate-900 text-slate-200 flex flex-col border-e border-slate-800 select-none">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-900/40 shrink-0">
          <Fingerprint className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-extrabold text-white truncate">{tr('بصمتي Pro', 'Basmati Pro')}</h1>
          <p className="text-xs text-teal-400 truncate">{companyName || 'ZKTeco Pro'}</p>
        </div>
      </div>

      {/* Menu */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer text-start ${
                active
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-950/50'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">{tr(item.ar, item.en)}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer badge & copyright */}
      <div className="p-3.5 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-1.5">
        <div className="flex items-center justify-between">
          <span>ZKTeco Pro</span>
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-teal-400 tabular-nums">v1.2.0</span>
        </div>
        <button
          type="button"
          onClick={() => {
            const url = 'https://rightadvisorgroup.com/studio';
            if (window.electronAPI?.openExternal) {
              window.electronAPI.openExternal(url);
            } else {
              window.open(url, '_blank', 'noopener,noreferrer');
            }
          }}
          className="w-full text-start text-[10px] text-slate-500 hover:text-teal-400 transition-colors truncate cursor-pointer"
          title="https://rightadvisorgroup.com/studio"
        >
          Right Advisor - Ahmed Al-Bahnasawy
        </button>
      </div>
    </aside>
  );
};
