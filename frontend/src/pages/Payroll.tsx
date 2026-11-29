import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, Printer, Edit3 } from 'lucide-react';
import { api, exportReportPDF, formatNum } from '../api/client';
import type { AppSettings, PayrollResponse, PayrollRow } from '../types';
import { Modal } from '../components/Modal';
import { PrintReportWrapper } from '../components/PrintReportWrapper';
import { useToast } from '../components/Toast';

export const Payroll: React.FC<{ settings: AppSettings; refreshSignal: number }> = ({
  settings,
  refreshSignal,
}) => {
  const { showToast } = useToast();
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
      showToast(err instanceof Error ? err.message : 'تعذر حساب الرواتب', 'error');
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
      showToast('تم حفظ المكافأة/الخصم بنجاح', 'success');
      setAdjRow(null);
      load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل الحفظ', 'error');
    }
  };

  const handleExportPDF = async () => {
    const ok = await exportReportPDF(`payroll_${year}_${month}.pdf`, true);
    if (ok) showToast('تم تجهيز ملف PDF بنجاح', 'success');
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
                شهر {m}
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
            <option value="الكل">كل الأقسام</option>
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
            <span>تصدير Excel</span>
          </a>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>تصدير PDF</span>
          </button>
        </div>
      </div>

      {/* Payroll Report */}
      <PrintReportWrapper
        companyName={settings.company_name}
        companyAddress={settings.company_address}
        title={`مسير الرواتب والخصومات — ${month}/${year}`}
        subtitle={`العملة: ${cur} | أيام الشهر: ${data?.settings.work_days_per_month || 30} | معامل الإضافي: ×${data?.settings.overtime_multiplier || 1.5}`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-2.5 px-3">الكود</th>
                <th className="py-2.5 px-3">الموظف</th>
                <th className="py-2.5 px-3">الأساسي</th>
                <th className="py-2.5 px-3">حضور/غياب</th>
                <th className="py-2.5 px-3">خصم الغياب</th>
                <th className="py-2.5 px-3">خصم التأخير</th>
                <th className="py-2.5 px-3">بدل إضافي</th>
                <th className="py-2.5 px-3">مكافأة</th>
                <th className="py-2.5 px-3">خصم يدوي</th>
                <th className="py-2.5 px-3">الصافي ({cur})</th>
                <th className="no-print py-2.5 px-3 text-center">تعديل</th>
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
                      title="إضافة مكافأة أو خصم"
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
                    الإجمالي ({data.rows.length} موظف)
                  </td>
                  <td className="py-3 px-3 tabular-nums">{formatNum(data.totals.total_base_salary)}</td>
                  <td></td>
                  <td colSpan={2} className="py-3 px-3 tabular-nums text-rose-700 dark:text-rose-300">
                    إجمالي الخصومات: {formatNum(data.totals.total_deductions)}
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
        title={`تعديل مالي — ${adjRow?.employee_name || ''}`}
      >
        <form onSubmit={handleSaveAdj} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">مكافأة / حافز ({cur})</label>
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
              <label className="block text-xs font-semibold mb-1">خصم / جزاء إضافي ({cur})</label>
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
            <label className="block text-xs font-semibold mb-1">البيان / الملاحظة</label>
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
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
            >
              حفظ التعديل
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
