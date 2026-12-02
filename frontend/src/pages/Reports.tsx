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
import { useI18n } from '../i18n';

type ReportKind = 'daily' | 'monthly' | 'late_absent' | 'payroll' | 'employee_statement';

const STATUS_EN: Record<string, string> = {
  'حاضر': 'Present',
  'حضور في عطلة': 'Holiday Work',
  'متأخر': 'Late',
  'غائب': 'Absent',
  'بصمة ناقصة': 'Incomplete',
  'إجازة مدفوعة': 'Paid Leave',
  'إجازة بدون أجر': 'Unpaid Leave',
  'مأمورية': 'Business Trip',
  'عطلة رسمية': 'Public Holiday',
  'عطلة أسبوعية': 'Weekend',
};

export const Reports: React.FC<{ settings: AppSettings; refreshSignal: number }> = ({
  settings,
  refreshSignal,
}) => {
  const { showToast } = useToast();
  const { lang, tr } = useI18n();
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
        showToast(err instanceof Error ? err.message : tr('تعذر تحميل التقرير', 'Failed to load report'), 'error');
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
    daily: tr('تقرير الحضور والانصراف التفصيلي', 'Detailed Daily Attendance Report'),
    monthly: tr('الملخص الشهري لحضور الموظفين', 'Monthly Employee Attendance Summary'),
    late_absent: tr('تقرير التأخيرات والغياب والبصمات الناقصة', 'Late, Absence & Incomplete Punches Report'),
    payroll: tr('تقرير الرواتب والخصومات الشهري', 'Monthly Payroll & Deductions Report'),
    employee_statement: tr('كشف حضور تفصيلي لموظف', 'Individual Employee Attendance Statement'),
  };

  const deptLabel = department === 'الكل' ? tr('الكل', 'All') : department;
  const subtitle =
    reportType === 'monthly' || reportType === 'payroll'
      ? tr(`عن شهر ${month} / ${year} — القسم: ${deptLabel}`, `Month ${month} / ${year} — Dept: ${deptLabel}`)
      : tr(`الفترة من ${startDate} إلى ${endDate}`, `Period: ${startDate} to ${endDate}`);

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="no-print bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['daily', tr('تقرير يومي تفصيلي', 'Daily Detailed')],
                ['monthly', tr('ملخص شهري', 'Monthly Summary')],
                ['late_absent', tr('التأخيرات والغياب', 'Late & Absent')],
                ['payroll', tr('كشف الرواتب', 'Payroll Sheet')],
                ['employee_statement', tr('كشف حساب موظف', 'Employee Statement')],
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
              <span>{tr('تصدير Excel', 'Export Excel')}</span>
            </a>
            <button
              onClick={async () => {
                const ok = await exportReportPDF(`report_${reportType}.pdf`, true);
                if (ok) showToast(tr('تم حفظ ملف PDF بنجاح', 'PDF saved successfully'), 'success');
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{tr('تصدير PDF / طباعة', 'Export PDF / Print')}</span>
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
                    {tr(`شهر ${m}`, `Month ${m}`)}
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
              <span className="text-xs text-slate-400">{tr('إلى', 'to')}</span>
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
              <option value="الكل">{tr('كل الأقسام', 'All Departments')}</option>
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
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3">{tr('التاريخ', 'Date')}</th>
                  <th className="py-2.5 px-3">{tr('الكود', 'Code')}</th>
                  <th className="py-2.5 px-3">{tr('الموظف', 'Employee')}</th>
                  <th className="py-2.5 px-3">{tr('الدخول', 'Check-in')}</th>
                  <th className="py-2.5 px-3">{tr('الانصراف', 'Check-out')}</th>
                  <th className="py-2.5 px-3">{tr('العمل', 'Work')}</th>
                  <th className="py-2.5 px-3">{tr('تأخير', 'Late')}</th>
                  <th className="py-2.5 px-3">{tr('إضافي', 'Overtime')}</th>
                  <th className="py-2.5 px-3">{tr('الحالة', 'Status')}</th>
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
                    <td className="py-2 px-3">{formatMinutesToHHMM(r.work_minutes, lang)}</td>
                    <td className="py-2 px-3">
                      {r.late_minutes > 0 ? tr(`${r.late_minutes} د`, `${r.late_minutes}m`) : '—'}
                    </td>
                    <td className="py-2 px-3">
                      {r.overtime_minutes > 0 ? tr(`${r.overtime_minutes} د`, `${r.overtime_minutes}m`) : '—'}
                    </td>
                    <td className="py-2 px-3 font-bold">
                      {lang === 'en' ? STATUS_EN[r.status] || r.status : r.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'monthly' && (
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3">{tr('الكود', 'Code')}</th>
                  <th className="py-2.5 px-3">{tr('الموظف', 'Employee')}</th>
                  <th className="py-2.5 px-3">{tr('القسم', 'Department')}</th>
                  <th className="py-2.5 px-3">{tr('الحضور', 'Present')}</th>
                  <th className="py-2.5 px-3">{tr('التأخير', 'Late')}</th>
                  <th className="py-2.5 px-3">{tr('الغياب', 'Absent')}</th>
                  <th className="py-2.5 px-3">{tr('إجازات', 'Leaves')}</th>
                  <th className="py-2.5 px-3">{tr('ساعات العمل', 'Work Hours')}</th>
                  <th className="py-2.5 px-3">{tr('ساعات الإضافي', 'Overtime Hours')}</th>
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
                    <td className="py-2 px-3 tabular-nums">{tr(`${m.total_work_hours} س`, `${m.total_work_hours}h`)}</td>
                    <td className="py-2 px-3 tabular-nums">{tr(`${m.total_overtime_hours} س`, `${m.total_overtime_hours}h`)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'payroll' && (
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3">{tr('الكود', 'Code')}</th>
                  <th className="py-2.5 px-3">{tr('الموظف', 'Employee')}</th>
                  <th className="py-2.5 px-3">{tr('الأساسي', 'Base')}</th>
                  <th className="py-2.5 px-3">{tr('الخصومات', 'Deductions')}</th>
                  <th className="py-2.5 px-3">{tr('الإضافي', 'Overtime')}</th>
                  <th className="py-2.5 px-3">{tr('المكافآت', 'Bonus')}</th>
                  <th className="py-2.5 px-3">{tr(`الصافي (${settings.currency})`, `Net (${settings.currency})`)}</th>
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
