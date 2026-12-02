import React, { useEffect, useState } from 'react';
import { PlusCircle, Trash2 } from 'lucide-react';
import { api, formatMinutesToHHMM } from '../api/client';
import type {
  AttendanceSummary,
  DailyAttendanceRecord,
  Employee,
  MonthlyEmployeeSummary,
  RawLog,
} from '../types';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { useI18n } from '../i18n';

type TabKind = 'daily' | 'logs' | 'monthly';

const statusBadge = (status: string) => {
  switch (status) {
    case 'حاضر':
    case 'حضور في عطلة':
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300';
    case 'متأخر':
      return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300';
    case 'غائب':
      return 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300';
    case 'بصمة ناقصة':
      return 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300';
    case 'إجازة مدفوعة':
    case 'مأمورية':
      return 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300';
    default:
      return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  }
};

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

export const Attendance: React.FC<{ refreshSignal: number; onDataChanged: () => void }> = ({
  refreshSignal,
  onDataChanged,
}) => {
  const { showToast } = useToast();
  const { lang, tr } = useI18n();
  const todayStr = new Date().toISOString().slice(0, 10);
  const now = new Date();

  const [tab, setTab] = useState<TabKind>('daily');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [department, setDepartment] = useState('الكل');
  const [departments, setDepartments] = useState<string[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [searchLog, setSearchLog] = useState('');

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const [dailyRecords, setDailyRecords] = useState<DailyAttendanceRecord[]>([]);
  const [dailySummary, setDailySummary] = useState<AttendanceSummary | null>(null);
  const [rawLogs, setRawLogs] = useState<RawLog[]>([]);
  const [monthlyRows, setMonthlyRows] = useState<MonthlyEmployeeSummary[]>([]);

  // Manual punch modal
  const [manualModal, setManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    employee_code: '',
    date: todayStr,
    time: '09:00',
    punch_type: 0,
    note: 'إضافة يدوية من الإدارة',
  });

  useEffect(() => {
    api.getEmployees().then((res) => {
      setDepartments(res.departments);
      setEmployees(res.employees);
      if (res.employees.length > 0 && !manualForm.employee_code) {
        setManualForm((prev) => ({ ...prev, employee_code: res.employees[0].employee_code }));
      }
    });
  }, [refreshSignal]);

  const loadTab = async () => {
    try {
      if (tab === 'daily') {
        const res = await api.getDailyAttendance({
          start_date: startDate,
          end_date: endDate,
          department,
        });
        setDailyRecords(res.records);
        setDailySummary(res.summary);
      } else if (tab === 'logs') {
        const res = await api.getRawLogs({
          start_date: startDate,
          end_date: endDate,
          search: searchLog,
          limit: 500,
        });
        setRawLogs(res.logs);
      } else {
        const res = await api.getMonthlyAttendance({ year, month, department });
        setMonthlyRows(res.employees);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('تعذر تحميل السجلات', 'Failed to load logs'), 'error');
    }
  };

  useEffect(() => {
    loadTab();
  }, [tab, startDate, endDate, department, searchLog, year, month, refreshSignal]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.addManualPunch({
        employee_code: manualForm.employee_code,
        timestamp: `${manualForm.date} ${manualForm.time}:00`,
        punch_type: manualForm.punch_type,
        note: manualForm.note,
      });
      showToast(tr('تمت إضافة البصمة اليدوية بنجاح', 'Manual punch added successfully'), 'success');
      setManualModal(false);
      onDataChanged();
      loadTab();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل إضافة البصمة', 'Failed to add punch'), 'error');
    }
  };

  const formatStatus = (st: string) => (lang === 'en' ? STATUS_EN[st] || st : st);

  return (
    <div className="space-y-5">
      {/* Header Tabs & Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {[
            { id: 'daily', label: tr('الحضور اليومي', 'Daily Attendance') },
            { id: 'logs', label: tr('البصمات الخام', 'Raw Punches') },
            { id: 'monthly', label: tr('الملخص الشهري', 'Monthly Summary') },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as TabKind)}
              className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {tab !== 'monthly' ? (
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
          ) : (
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
                className="w-20 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </>
          )}

          {tab === 'logs' ? (
            <input
              type="text"
              placeholder={tr('بحث بالاسم أو الكود...', 'Search name or code...')}
              value={searchLog}
              onChange={(e) => setSearchLog(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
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

          <button
            onClick={() => setManualModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{tr('بصمة يدوية', 'Manual Punch')}</span>
          </button>
        </div>
      </div>

      {/* Daily summary strip */}
      {tab === 'daily' && dailySummary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400">{tr('حاضر:', 'Present:')}</span>{' '}
            <strong className="text-emerald-600 font-bold">{dailySummary.present}</strong>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400">{tr('متأخر:', 'Late:')}</span>{' '}
            <strong className="text-amber-600 font-bold">{dailySummary.late}</strong>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400">{tr('غائب:', 'Absent:')}</span>{' '}
            <strong className="text-rose-600 font-bold">{dailySummary.absent}</strong>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400">{tr('بصمة ناقصة:', 'Incomplete:')}</span>{' '}
            <strong className="text-violet-600 font-bold">{dailySummary.incomplete}</strong>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400">{tr('ساعات العمل:', 'Work Hours:')}</span>{' '}
            <strong className="text-teal-600 font-bold">
              {formatMinutesToHHMM(dailySummary.total_work_minutes, lang)}
            </strong>
          </div>
        </div>
      )}

      {/* Tables */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'daily' && (
            <table className="w-full text-sm text-start">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4">{tr('التاريخ', 'Date')}</th>
                  <th className="py-3 px-4">{tr('الكود', 'Code')}</th>
                  <th className="py-3 px-4">{tr('الموظف', 'Employee')}</th>
                  <th className="py-3 px-4">{tr('القسم', 'Department')}</th>
                  <th className="py-3 px-4">{tr('الدخول', 'Check-in')}</th>
                  <th className="py-3 px-4">{tr('الانصراف', 'Check-out')}</th>
                  <th className="py-3 px-4">{tr('ساعات العمل', 'Work Hours')}</th>
                  <th className="py-3 px-4">{tr('تأخير', 'Late')}</th>
                  <th className="py-3 px-4">{tr('مبكر', 'Early')}</th>
                  <th className="py-3 px-4">{tr('إضافي', 'Overtime')}</th>
                  <th className="py-3 px-4">{tr('الحالة', 'Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dailyRecords.map((r, i) => (
                  <tr key={`${r.date}-${r.employee_id}-${i}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 tabular-nums text-xs">{r.date}</td>
                    <td className="py-2.5 px-4 tabular-nums text-xs">{r.employee_code}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-800 dark:text-white">{r.employee_name}</td>
                    <td className="py-2.5 px-4 text-slate-500">{r.department}</td>
                    <td className="py-2.5 px-4 tabular-nums text-xs" dir="ltr">
                      {r.check_in || '—'}
                    </td>
                    <td className="py-2.5 px-4 tabular-nums text-xs" dir="ltr">
                      {r.check_out || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-xs">{formatMinutesToHHMM(r.work_minutes, lang)}</td>
                    <td className="py-2.5 px-4 text-xs text-amber-600 font-semibold">
                      {r.late_minutes > 0 ? tr(`${r.late_minutes} د`, `${r.late_minutes}m`) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-rose-600">
                      {r.early_leave_minutes > 0 ? tr(`${r.early_leave_minutes} د`, `${r.early_leave_minutes}m`) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-emerald-600 font-semibold">
                      {r.overtime_minutes > 0 ? tr(`${r.overtime_minutes} د`, `${r.overtime_minutes}m`) : '—'}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusBadge(r.status)}`}>
                        {formatStatus(r.status)}
                      </span>
                    </td>
                  </tr>
                ))}
                {dailyRecords.length === 0 && (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-slate-400">
                      {tr('لا توجد سجلات لهذه الفترة', 'No records for this period')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === 'logs' && (
            <table className="w-full text-sm text-start">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4">{tr('الكود', 'Code')}</th>
                  <th className="py-3 px-4">{tr('الموظف', 'Employee')}</th>
                  <th className="py-3 px-4">{tr('القسم', 'Department')}</th>
                  <th className="py-3 px-4">{tr('التاريخ والوقت', 'Date & Time')}</th>
                  <th className="py-3 px-4">{tr('المصدر', 'Source')}</th>
                  <th className="py-3 px-4">{tr('ملاحظة', 'Note')}</th>
                  <th className="py-3 px-4 text-center">{tr('حذف', 'Delete')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rawLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 tabular-nums text-xs">{l.employee_code}</td>
                    <td className="py-2.5 px-4 font-bold">{l.employee_name}</td>
                    <td className="py-2.5 px-4 text-slate-500">{l.department}</td>
                    <td className="py-2.5 px-4 tabular-nums text-xs" dir="ltr">
                      {l.timestamp}
                    </td>
                    <td className="py-2.5 px-4 text-xs">
                      {l.device_name ? `${l.device_name}` : l.source}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-500">{l.note || '—'}</td>
                    <td className="py-2.5 px-4 text-center">
                      <button
                        onClick={async () => {
                          await api.deleteRawLog(l.id);
                          onDataChanged();
                          loadTab();
                        }}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {rawLogs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      {tr('لا توجد بصمات خام مطابقة', 'No matching raw punches')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === 'monthly' && (
            <table className="w-full text-sm text-start">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4">{tr('الكود', 'Code')}</th>
                  <th className="py-3 px-4">{tr('الموظف', 'Employee')}</th>
                  <th className="py-3 px-4">{tr('القسم', 'Department')}</th>
                  <th className="py-3 px-4">{tr('أيام الحضور', 'Present Days')}</th>
                  <th className="py-3 px-4">{tr('التأخير', 'Late')}</th>
                  <th className="py-3 px-4">{tr('الغياب', 'Absent')}</th>
                  <th className="py-3 px-4">{tr('بصمة ناقصة', 'Incomplete')}</th>
                  <th className="py-3 px-4">{tr('ساعات العمل', 'Work Hours')}</th>
                  <th className="py-3 px-4">{tr('دقائق التأخير', 'Late Mins')}</th>
                  <th className="py-3 px-4">{tr('ساعات الإضافي', 'Overtime Hours')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {monthlyRows.map((m) => (
                  <tr key={m.employee_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 tabular-nums text-xs">{m.employee_code}</td>
                    <td className="py-2.5 px-4 font-bold">{m.employee_name}</td>
                    <td className="py-2.5 px-4 text-slate-500">{m.department}</td>
                    <td className="py-2.5 px-4 font-bold text-emerald-600">{m.present_days}</td>
                    <td className="py-2.5 px-4 text-amber-600 font-semibold">{m.late_days}</td>
                    <td className="py-2.5 px-4 text-rose-600 font-semibold">{m.absent_days}</td>
                    <td className="py-2.5 px-4 text-violet-600">{m.incomplete_days}</td>
                    <td className="py-2.5 px-4 tabular-nums">{tr(`${m.total_work_hours} س`, `${m.total_work_hours}h`)}</td>
                    <td className="py-2.5 px-4 tabular-nums">{tr(`${m.total_late_minutes} د`, `${m.total_late_minutes}m`)}</td>
                    <td className="py-2.5 px-4 tabular-nums text-teal-600 font-semibold">
                      {tr(`${m.total_overtime_hours} س`, `${m.total_overtime_hours}h`)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Manual Punch Modal */}
      <Modal
        open={manualModal}
        onClose={() => setManualModal(false)}
        title={tr('إضافة بصمة حضور/انصراف يدوية', 'Add Manual Attendance Punch')}
      >
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{tr('الموظف', 'Employee')}</label>
            <select
              required
              value={manualForm.employee_code}
              onChange={(e) => setManualForm({ ...manualForm, employee_code: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.employee_code}>
                  {e.name} (#{e.employee_code})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('التاريخ', 'Date')}</label>
              <input
                type="date"
                required
                value={manualForm.date}
                onChange={(e) => setManualForm({ ...manualForm, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('الوقت', 'Time')}</label>
              <input
                type="time"
                required
                value={manualForm.time}
                onChange={(e) => setManualForm({ ...manualForm, time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{tr('نوع الحركة', 'Punch Type')}</label>
            <select
              value={manualForm.punch_type}
              onChange={(e) => setManualForm({ ...manualForm, punch_type: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value={0}>{tr('دخول', 'Check-in')}</option>
              <option value={1}>{tr('خروج', 'Check-out')}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{tr('ملاحظة', 'Note')}</label>
            <input
              type="text"
              value={manualForm.note}
              onChange={(e) => setManualForm({ ...manualForm, note: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setManualModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {tr('إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
            >
              {tr('حفظ البصمة', 'Save Punch')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
