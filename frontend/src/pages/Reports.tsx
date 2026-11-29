import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { api, exportReportPDF, formatMinutesToHHMM, formatNum } from '../api/client';
import type {
  AppSettings,
  DailyAttendanceRecord,
  Employee,
  MonthlyEmployeeSummary,
  PayrollRow,
} from '../types';
import { PrintReportWrapper } from '../components/PrintReportWrapper';
import { useToast } from '../components/Toast';

type ReportKind = 'daily' | 'monthly' | 'late_absent' | 'payroll' | 'employee_statement';

export const Reports: React.FC<{ settings: AppSettings; refreshSignal: number }> = ({
  settings,
  refreshSignal,
}) => {
  const { showToast } = useToast();
  const todayStr = new Date().toISOString().slice(0, 10);
  const now = new Date();
  const firstOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

  const [reportType, setReportType] = useState<ReportKind>('daily');
  const [startDate, setStartDate] = useState(firstOfMonth);
  const [endDate, setEndDate] = useState(todayStr);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [department, setDepartment] = useState('الكل');
  const [employeeId, setEmployeeId] = useState<number | ''>('');

  const [departments, setDepartments] = useState<string[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [dailyRows, setDailyRows] = useState<DailyAttendanceRecord[]>([]);
  const [monthlyRows, setMonthlyRows] = useState<MonthlyEmployeeSummary[]>([]);
  const [payrollRows, setPayrollRows] = useState<PayrollRow[]>([]);

  useEffect(() => {
    api.getEmployees().then((res) => {
      setDepartments(res.departments);
      setEmployees(res.employees);
      if (res.employees.length > 0 && employeeId === '') {
        setEmployeeId(res.employees[0].id);
      }
    });
  }, [refreshSignal]);

  useEffect(() => {
    const load = async () => {
      try {
        if (reportType === 'daily' || reportType === 'late_absent') {
          const res = await api.getDailyAttendance({
            start_date: startDate,
            end_date: endDate,
            department,
          });
          setDailyRows(
            reportType === 'late_absent'
              ? res.records.filter(
                  (r) => r.status === 'متأخر' || r.status === 'غائب' || r.status === 'بصمة ناقصة'
                )
              : res.records
          );
        } else if (reportType === 'employee_statement' && employeeId) {
          const res = await api.getDailyAttendance({
            start_date: startDate,
            end_date: endDate,
            employee_id: Number(employeeId),
          });
          setDailyRows(res.records);
        } else if (reportType === 'monthly') {
          const res = await api.getMonthlyAttendance({ year, month, department });
          setMonthlyRows(res.employees);
        } else if (reportType === 'payroll') {
          const res = await api.getPayroll({ year, month, department });
          setPayrollRows(res.rows);
        }
      } catch (err: unknown) {
        showToast(err instanceof Error ? err.message : 'تعذر تحميل التقرير', 'error');
      }
    };
    load();
  }, [reportType, startDate, endDate, year, month, department, employeeId, refreshSignal]);

  const excelType: 'daily' | 'monthly' | 'payroll' =
    reportType === 'monthly' ? 'monthly' : reportType === 'payroll' ? 'payroll' : 'daily';

  const excelHref = api.getExcelExportUrl({
    report_type: excelType,
    start_date: startDate,
    end_date: endDate,
    year,
    month,
    department,
    employee_id: reportType === 'employee_statement' && employeeId ? Number(employeeId) : undefined,
  });

  const titles: Record<ReportKind, string> = {
    daily: 'تقرير الحضور والانصراف التفصيلي',
    monthly: 'الملخص الشهري لحضور الموظفين',
    late_absent: 'تقرير التأخيرات والغياب والبصمات الناقصة',
    payroll: 'تقرير الرواتب والخصومات الشهري',
    employee_statement: 'كشف حضور تفصيلي لموظف',
  };

  const subtitle =
    reportType === 'monthly' || reportType === 'payroll'
      ? `عن شهر ${month} / ${year} — القسم: ${department}`
      : `الفترة من ${startDate} إلى ${endDate}`;

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="no-print bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['daily', 'تقرير يومي تفصيلي'],
                ['monthly', 'ملخص شهري'],
                ['late_absent', 'التأخيرات والغياب'],
                ['payroll', 'كشف الرواتب'],
                ['employee_statement', 'كشف حساب موظف'],
              ] as [ReportKind, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setReportType(id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  reportType === id
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <a
              href={excelHref}
              download
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>تصدير Excel</span>
            </a>
            <button
              onClick={async () => {
                const ok = await exportReportPDF(`report_${reportType}.pdf`, true);
                if (ok) showToast('تم حفظ ملف PDF بنجاح', 'success');
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>تصدير PDF / طباعة</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          {reportType === 'monthly' || reportType === 'payroll' ? (
            <>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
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
                className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </>
          ) : (
            <>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <span className="text-xs text-slate-400">إلى</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </>
          )}

          {reportType === 'employee_statement' ? (
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} (#{e.employee_code})
                </option>
              ))}
            </select>
          ) : (
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              <option value="الكل">كل الأقسام</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Report Body */}
      <PrintReportWrapper
        companyName={settings.company_name}
        companyAddress={settings.company_address}
        title={titles[reportType]}
        subtitle={subtitle}
      >
        <div className="overflow-x-auto">
          {(reportType === 'daily' ||
            reportType === 'late_absent' ||
            reportType === 'employee_statement') && (
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3">التاريخ</th>
                  <th className="py-2.5 px-3">الكود</th>
                  <th className="py-2.5 px-3">الموظف</th>
                  <th className="py-2.5 px-3">الدخول</th>
                  <th className="py-2.5 px-3">الانصراف</th>
                  <th className="py-2.5 px-3">العمل</th>
                  <th className="py-2.5 px-3">تأخير</th>
                  <th className="py-2.5 px-3">إضافي</th>
                  <th className="py-2.5 px-3">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dailyRows.map((r, i) => (
                  <tr key={`${r.date}-${r.employee_id}-${i}`}>
                    <td className="py-2 px-3 tabular-nums">{r.date}</td>
                    <td className="py-2 px-3 tabular-nums">{r.employee_code}</td>
                    <td className="py-2 px-3 font-bold">{r.employee_name}</td>
                    <td className="py-2 px-3 tabular-nums" dir="ltr">
                      {r.check_in || '—'}
                    </td>
                    <td className="py-2 px-3 tabular-nums" dir="ltr">
                      {r.check_out || '—'}
                    </td>
                    <td className="py-2 px-3">{formatMinutesToHHMM(r.work_minutes)}</td>
                    <td className="py-2 px-3">{r.late_minutes > 0 ? `${r.late_minutes} د` : '—'}</td>
                    <td className="py-2 px-3">{r.overtime_minutes > 0 ? `${r.overtime_minutes} د` : '—'}</td>
                    <td className="py-2 px-3 font-bold">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'monthly' && (
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3">الكود</th>
                  <th className="py-2.5 px-3">الموظف</th>
                  <th className="py-2.5 px-3">القسم</th>
                  <th className="py-2.5 px-3">الحضور</th>
                  <th className="py-2.5 px-3">التأخير</th>
                  <th className="py-2.5 px-3">الغياب</th>
                  <th className="py-2.5 px-3">إجازات</th>
                  <th className="py-2.5 px-3">ساعات العمل</th>
                  <th className="py-2.5 px-3">ساعات الإضافي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {monthlyRows.map((m) => (
                  <tr key={m.employee_id}>
                    <td className="py-2 px-3 tabular-nums">{m.employee_code}</td>
                    <td className="py-2 px-3 font-bold">{m.employee_name}</td>
                    <td className="py-2 px-3">{m.department}</td>
                    <td className="py-2 px-3 font-bold">{m.present_days}</td>
                    <td className="py-2 px-3">{m.late_days}</td>
                    <td className="py-2 px-3">{m.absent_days}</td>
                    <td className="py-2 px-3">{m.paid_leave_days + m.unpaid_leave_days}</td>
                    <td className="py-2 px-3 tabular-nums">{m.total_work_hours} س</td>
                    <td className="py-2 px-3 tabular-nums">{m.total_overtime_hours} س</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'payroll' && (
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3">الكود</th>
                  <th className="py-2.5 px-3">الموظف</th>
                  <th className="py-2.5 px-3">الأساسي</th>
                  <th className="py-2.5 px-3">الخصومات</th>
                  <th className="py-2.5 px-3">الإضافي</th>
                  <th className="py-2.5 px-3">المكافآت</th>
                  <th className="py-2.5 px-3">الصافي ({settings.currency})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payrollRows.map((p) => (
                  <tr key={p.employee_id}>
                    <td className="py-2 px-3 tabular-nums">{p.employee_code}</td>
                    <td className="py-2 px-3 font-bold">{p.employee_name}</td>
                    <td className="py-2 px-3 tabular-nums">{formatNum(p.base_salary)}</td>
                    <td className="py-2 px-3 tabular-nums">{formatNum(p.total_deductions)}</td>
                    <td className="py-2 px-3 tabular-nums">{formatNum(p.overtime_pay)}</td>
                    <td className="py-2 px-3 tabular-nums">{formatNum(p.bonus)}</td>
                    <td className="py-2 px-3 tabular-nums font-bold">{formatNum(p.net_salary)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </PrintReportWrapper>
    </div>
  );
};
