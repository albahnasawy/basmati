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

interface SidebarProps {
  activePage: PageId;
  onSelect: (page: PageId) => void;
  companyName: string;
}

const navItems: { id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
  { id: 'device', label: 'جهاز البصمة K14', icon: Cpu },
  { id: 'employees', label: 'الموظفون', icon: Users },
  { id: 'shifts', label: 'الورديات والعطلات', icon: Clock },
  { id: 'attendance', label: 'سجل الحضور والانصراف', icon: Fingerprint },
  { id: 'leaves', label: 'الإجازات والأذونات', icon: CalendarOff },
  { id: 'payroll', label: 'الرواتب والخصومات', icon: Wallet },
  { id: 'reports', label: 'التقارير والتصدير', icon: FileSpreadsheet },
  { id: 'guide', label: 'دليل المستخدم', icon: BookOpen },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ activePage, onSelect, companyName }) => {
  return (
    <aside className="no-print w-64 shrink-0 bg-slate-900 text-slate-200 flex flex-col border-l border-slate-800 select-none">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-900/40 shrink-0">
          <Fingerprint className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-extrabold text-white truncate">بصمتي Pro</h1>
          <p className="text-xs text-teal-400 truncate">{companyName || 'ZKTeco K14'}</p>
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
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-950/50'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer badge & copyright */}
      <div className="p-3.5 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-1.5">
        <div className="flex items-center justify-between">
          <span>ZKTeco K14</span>
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-teal-400 tabular-nums">v1.0</span>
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
          className="w-full text-right text-[10px] text-slate-500 hover:text-teal-400 transition-colors truncate cursor-pointer"
          title="https://rightadvisorgroup.com/studio"
        >
          Right Advisor - Ahmed Al-Bahnasawy
        </button>
      </div>
    </aside>
  );
};
