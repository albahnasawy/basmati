import React, { useEffect, useState } from 'react';
import { Minus, Square, Copy, X } from 'lucide-react';

export const TitleBar: React.FC<{ companyName?: string }> = ({ companyName }) => {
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
      {/* Right side (RTL start): App icon + title */}
      <div className="flex items-center gap-2.5 px-3.5 min-w-0">
        <img src="./icon.png" alt="بصمتي Pro" className="w-5 h-5 rounded-md shrink-0" />
        <span className="text-xs font-bold text-white tracking-wide truncate">
          بصمتي Pro — نظام إدارة الحضور والانصراف ZKTeco K14
        </span>
        {companyName && (
          <span className="hidden sm:inline-block text-[11px] text-teal-400/90 border-r border-slate-700 pr-2.5 truncate">
            {companyName}
          </span>
        )}
      </div>

      {/* Left side (RTL end): Windows 11 style caption controls */}
      <div
        className="flex items-center h-full shrink-0"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <button
          onClick={() => window.electronAPI?.minimizeWindow?.()}
          title="تصغير"
          className="h-full w-11 flex items-center justify-center text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => window.electronAPI?.toggleMaximizeWindow?.()}
          title={maximized ? 'استعادة' : 'تكبير'}
          className="h-full w-11 flex items-center justify-center text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {maximized ? <Copy className="w-3 h-3" /> : <Square className="w-3 h-3" />}
        </button>
        <button
          onClick={() => window.electronAPI?.closeWindow?.()}
          title="إغلاق"
          className="h-full w-11 flex items-center justify-center text-slate-300 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
