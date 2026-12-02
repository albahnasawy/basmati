import React from 'react';
import { formatArabicDateTime } from '../api/client';
import { useI18n } from '../i18n';

interface PrintReportWrapperProps {
  companyName: string;
  companyAddress?: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const PrintReportWrapper: React.FC<PrintReportWrapperProps> = ({
  companyName,
  companyAddress,
  title,
  subtitle,
  children,
}) => {
  const { lang, tr } = useI18n();
  const printedAt = formatArabicDateTime(new Date(), lang);

  return (
    <div className="print-container bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
      {/* Print & report header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 mb-5 border-b-2 border-teal-600">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{companyName}</h3>
          {companyAddress && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{companyAddress}</p>
          )}
        </div>
        <div className="text-end">
          <h4 className="text-base font-bold text-teal-700 dark:text-teal-400">{title}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
        </div>
      </div>

      {children}

      {/* Print footer */}
      <div className="mt-6 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>{tr('نظام بصمتي Pro — تصميم وتطوير: Right Advisor - Ahmed Al-Bahnasawy | +201000823808', 'Basmati Pro — Right Advisor - Ahmed Al-Bahnasawy | +201000823808')}</span>
        <span>rightadvisorgroup.com/studio | {tr('تاريخ الطباعة:', 'Printed at:')} {printedAt}</span>
      </div>
    </div>
  );
};
