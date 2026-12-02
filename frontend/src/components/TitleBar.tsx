import React, { useEffect, useState } from 'react';
import { Minus, Square, Copy, X } from 'lucide-react';
import { useI18n } from '../i18n';

export const TitleBar: React.FC<{ companyName?: string }> = ({ companyName }) => {
  const { tr } = useI18n();
  const isElectron = Boolean(window.electronAPI?.isElectron);
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!isElectron || !window.electronAPI) return;
    window.electronAPI.isWindowMaximized?.().then(setMaximized).catch(() => {});
    const unsub = window.electronAPI.onMaximizedChange?.((val) => setMaximized(val));
    return () => {
      if (unsub) unsub();
    };
  }, [isElectron]);

  if (!isElectron) return null;

  return (
    <div
      className="no-print h-9 shrink-0 bg-slate-950 text-slate-200 border-b border-slate-800/90 flex items-center justify-between select-none"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Start side: App icon + title */}
      <div className="flex items-center gap-2.5 px-3.5 min-w-0">
        <img src="./icon.png" alt="Basmati Pro" className="w-5 h-5 rounded-md shrink-0" />
        <span className="text-xs font-bold text-white tracking-wide truncate">
          {tr('بصمتي Pro — نظام إدارة الحضور والانصراف ZKTeco', 'Basmati Pro — ZKTeco Attendance & Payroll System')}
        </span>
        {companyName && (
          <span className="hidden sm:inline-block text-[11px] text-teal-400/90 border-s border-slate-700 ps-2.5 truncate">
            {companyName}
          </span>
        )}
      </div>

      {/* End side: Windows 11 style caption controls */}
      <div
        className="flex items-center h-full shrink-0"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <button
          onClick={() => window.electronAPI?.minimizeWindow?.()}
          title={tr('تصغير', 'Minimize')}
          className="h-full w-11 flex items-center justify-center text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => window.electronAPI?.toggleMaximizeWindow?.()}
          title={maximized ? tr('استعادة', 'Restore') : tr('تكبير', 'Maximize')}
          className="h-full w-11 flex items-center justify-center text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {maximized ? <Copy className="w-3 h-3" /> : <Square className="w-3 h-3" />}
        </button>
        <button
          onClick={() => window.electronAPI?.closeWindow?.()}
          title={tr('إغلاق', 'Close')}
          className="h-full w-11 flex items-center justify-center text-slate-300 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
