import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, Printer, Edit3 } from 'lucide-react';
import { api, exportReportPDF, formatNum } from '../api/client';
import type { AppSettings, PayrollResponse, PayrollRow } from '../types';
import { Modal } from '../components/Modal';
import { PrintReportWrapper } from '../components/PrintReportWrapper';
import { useToast } from '../components/Toast';
import { useI18n } from '../i18n';

export const Payroll: React.FC<{ settings: AppSettings; refreshSignal: number }> = ({
  settings,
  refreshSignal,
}) => {
  const { showToast } = useToast();
  const { tr } = useI18n();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [department, setDepartment] = useState('الكل');
  const [departments, setDepartments] = useState<string[]>([]);
  const [data, setData] = useState<PayrollResponse | null>(null);

  // Adjustment modal
  const [adjRow, setAdjRow] = useState<PayrollRow | null>(null);
  const [bonus, setBonus] = useState('0');
  const [deduction, setDeduction] = useState('0');
  const [note, setNote] = useState('');

  useEffect(() => {
    api.getEmployees().then((r) => setDepartments(r.departments));
  }, [refreshSignal]);

  const load = async () => {
    try {
      const res = await api.getPayroll({ year, month, department });
      setData(res);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('تعذر حساب الرواتب', 'Failed to calculate payroll'), 'error');
    }
  };

  useEffect(() => {
    load();
  }, [year, month, department, refreshSignal]);

  const openAdj = (row: PayrollRow) => {
    setAdjRow(row);
    setBonus(String(row.bonus || 0));
    setDeduction(String(row.manual_deduction || 0));
    setNote(row.note || '');
  };

  const handleSaveAdj = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjRow) return;
    try {
      await api.savePayrollAdjustment({
        employee_id: adjRow.employee_id,
        year,
        month,
        bonus: Number(bonus) || 0,
        deduction: Number(deduction) || 0,
        note,
      });
      showToast(tr('تم حفظ المكافأة/الخصم بنجاح', 'Adjustment saved successfully'), 'success');
      setAdjRow(null);
      load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل الحفظ', 'Failed to save'), 'error');
    }
  };

  const handleExportPDF = async () => {
    const ok = await exportReportPDF(`payroll_${year}_${month}.pdf`, true);
    if (ok) showToast(tr('تم تجهيز ملف PDF بنجاح', 'PDF exported successfully'), 'success');
  };

  const cur = data?.currency || settings.currency;

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="no-print bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {tr(`شهر ${m}`, `Month ${m}`)}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-24 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="الكل">{tr('كل الأقسام', 'All Departments')}</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={api.getExcelExportUrl({ report_type: 'payroll', year, month, department })}
            download
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{tr('تصدير Excel', 'Export Excel')}</span>
          </a>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{tr('تصدير PDF', 'Export PDF')}</span>
          </button>
        </div>
      </div>

      {/* Payroll Report */}
      <PrintReportWrapper
        companyName={settings.company_name}
        companyAddress={settings.company_address}
        title={tr(`مسير الرواتب والخصومات — ${month}/${year}`, `Payroll & Deductions Sheet — ${month}/${year}`)}
        subtitle={tr(
          `العملة: ${cur} | أيام الشهر: ${data?.settings.work_days_per_month || 30} | معامل الإضافي: ×${data?.settings.overtime_multiplier || 1.5}`,
          `Currency: ${cur} | Work Days: ${data?.settings.work_days_per_month || 30} | Overtime Multiplier: ×${data?.settings.overtime_multiplier || 1.5}`
        )}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-2.5 px-3">{tr('الكود', 'Code')}</th>
                <th className="py-2.5 px-3">{tr('الموظف', 'Employee')}</th>
                <th className="py-2.5 px-3">{tr('الأساسي', 'Base Salary')}</th>
                <th className="py-2.5 px-3">{tr('حضور/غياب', 'Present/Absent')}</th>
                <th className="py-2.5 px-3">{tr('خصم الغياب', 'Absence Ded.')}</th>
                <th className="py-2.5 px-3">{tr('خصم التأخير', 'Late Ded.')}</th>
                <th className="py-2.5 px-3">{tr('بدل إضافي', 'Overtime Pay')}</th>
                <th className="py-2.5 px-3">{tr('مكافأة', 'Bonus')}</th>
                <th className="py-2.5 px-3">{tr('خصم يدوي', 'Manual Ded.')}</th>
                <th className="py-2.5 px-3">{tr(`الصافي (${cur})`, `Net (${cur})`)}</th>
                <th className="no-print py-2.5 px-3 text-center">{tr('تعديل', 'Edit')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.rows || []).map((r) => (
                <tr key={r.employee_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 tabular-nums">{r.employee_code}</td>
                  <td className="py-2.5 px-3 font-bold">
                    {r.employee_name}
                    <span className="block text-[10px] text-slate-400 font-normal">{r.department}</span>
                  </td>
                  <td className="py-2.5 px-3 tabular-nums">{formatNum(r.base_salary)}</td>
                  <td className="py-2.5 px-3 tabular-nums">
                    <span className="text-emerald-600">{r.present_days}</span> /{' '}
                    <span className="text-rose-600">{r.absent_days}</span>
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-rose-600">
                    {formatNum(r.absence_deduction + r.unpaid_leave_deduction)}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-amber-600">
                    {formatNum(r.late_deduction + r.early_leave_deduction)}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-emerald-600">
                    {formatNum(r.overtime_pay)}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-blue-600">{formatNum(r.bonus)}</td>
                  <td className="py-2.5 px-3 tabular-nums text-rose-600">{formatNum(r.manual_deduction)}</td>
                  <td className="py-2.5 px-3 tabular-nums font-extrabold text-teal-700 dark:text-teal-300">
                    {formatNum(r.net_salary)}
                  </td>
                  <td className="no-print py-2.5 px-3 text-center">
                    <button
                      onClick={() => openAdj(r)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title={tr('إضافة مكافأة أو خصم', 'Add bonus or deduction')}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            {data && (
              <tfoot className="bg-teal-50 dark:bg-teal-950/40 font-extrabold">
                <tr>
                  <td colSpan={2} className="py-3 px-3">
                    {tr(`الإجمالي (${data.rows.length} موظف)`, `Total (${data.rows.length} employees)`)}
                  </td>
                  <td className="py-3 px-3 tabular-nums">{formatNum(data.totals.total_base_salary)}</td>
                  <td></td>
                  <td colSpan={2} className="py-3 px-3 tabular-nums text-rose-700 dark:text-rose-300">
                    {tr('إجمالي الخصومات:', 'Total Deductions:')} {formatNum(data.totals.total_deductions)}
                  </td>
                  <td className="py-3 px-3 tabular-nums text-emerald-700 dark:text-emerald-300">
                    {formatNum(data.totals.total_overtime_pay)}
                  </td>
                  <td className="py-3 px-3 tabular-nums text-blue-700 dark:text-blue-300">
                    {formatNum(data.totals.total_bonus)}
                  </td>
                  <td></td>
                  <td className="py-3 px-3 tabular-nums text-teal-800 dark:text-teal-200">
                    {formatNum(data.totals.total_net_salary)} {cur}
                  </td>
                  <td className="no-print"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </PrintReportWrapper>

      {/* Adjustment Modal */}
      <Modal
        open={Boolean(adjRow)}
        onClose={() => setAdjRow(null)}
        title={tr(`تعديل مالي — ${adjRow?.employee_name || ''}`, `Payroll Adjustment — ${adjRow?.employee_name || ''}`)}
      >
        <form onSubmit={handleSaveAdj} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{tr(`مكافأة / حافز (${cur})`, `Bonus (${cur})`)}</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={bonus}
                onChange={(e) => setBonus(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr(`خصم / جزاء إضافي (${cur})`, `Manual Deduction (${cur})`)}</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={deduction}
                onChange={(e) => setDeduction(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{tr('البيان / الملاحظة', 'Description / Note')}</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAdjRow(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {tr('إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
            >
              {tr('حفظ التعديل', 'Save Adjustment')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
