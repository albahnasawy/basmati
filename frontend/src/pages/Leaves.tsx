import React, { useEffect, useState } from 'react';
import { CalendarPlus, Check, X, Trash2 } from 'lucide-react';
import { api, LEAVE_TYPE_LABELS, LEAVE_TYPE_LABELS_EN } from '../api/client';
import type { Employee, LeaveRequest } from '../types';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { useI18n } from '../i18n';

export const Leaves: React.FC<{ refreshSignal: number; onDataChanged: () => void }> = ({
  refreshSignal,
  onDataChanged,
}) => {
  const { showToast } = useToast();
  const { lang, tr } = useI18n();
  const leaveLabels = lang === 'en' ? LEAVE_TYPE_LABELS_EN : LEAVE_TYPE_LABELS;
  const todayStr = new Date().toISOString().slice(0, 10);

  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    employee_id: '',
    leave_type: 'annual',
    start_date: todayStr,
    end_date: todayStr,
    hours: '0',
    is_paid: true,
    status: 'approved',
    reason: '',
  });

  const load = async () => {
    try {
      const [lvRes, empRes] = await Promise.all([
        api.getLeaves({ status: statusFilter }),
        api.getEmployees(),
      ]);
      setLeaves(lvRes.leaves);
      setEmployees(empRes.employees);
      if (empRes.employees.length > 0 && !form.employee_id) {
        setForm((p) => ({ ...p, employee_id: String(empRes.employees[0].id) }));
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('تعذر تحميل الإجازات', 'Failed to load leaves'), 'error');
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter, refreshSignal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createLeave({
        employee_id: Number(form.employee_id),
        leave_type: form.leave_type,
        start_date: form.start_date,
        end_date: form.end_date,
        hours: Number(form.hours) || 0,
        is_paid: form.leave_type === 'unpaid' ? false : form.is_paid,
        status: form.status,
        reason: form.reason,
      });
      showToast(tr('تم تسجيل الإجازة / الإذن بنجاح', 'Leave / permission recorded successfully'), 'success');
      setModalOpen(false);
      onDataChanged();
      load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل الحفظ', 'Failed to save'), 'error');
    }
  };

  const handleStatusChange = async (id: number, status: 'approved' | 'rejected') => {
    await api.updateLeaveStatus(id, status);
    onDataChanged();
    load();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">{tr('تصفية الحالة:', 'Filter Status:')}</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="all">{tr('الكل', 'All')}</option>
            <option value="approved">{tr('معتمد', 'Approved')}</option>
            <option value="pending">{tr('قيد المراجعة', 'Pending')}</option>
            <option value="rejected">{tr('مرفوض', 'Rejected')}</option>
          </select>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>{tr('تسجيل إجازة / إذن / مأمورية', 'New Leave / Permission / Trip')}</span>
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-3 px-4">{tr('الموظف', 'Employee')}</th>
                <th className="py-3 px-4">{tr('النوع', 'Type')}</th>
                <th className="py-3 px-4">{tr('من تاريخ', 'From Date')}</th>
                <th className="py-3 px-4">{tr('إلى تاريخ', 'To Date')}</th>
                <th className="py-3 px-4">{tr('الساعات', 'Hours')}</th>
                <th className="py-3 px-4">{tr('الاحتساب', 'Pay Status')}</th>
                <th className="py-3 px-4">{tr('السبب', 'Reason')}</th>
                <th className="py-3 px-4">{tr('الحالة', 'Status')}</th>
                <th className="py-3 px-4 text-center">{tr('إجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {leaves.map((lv) => (
                <tr key={lv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <div className="font-bold">{lv.employee_name}</div>
                    <div className="text-xs text-slate-400">#{lv.employee_code}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold text-teal-700 dark:text-teal-300">
                    {leaveLabels[lv.leave_type] || lv.leave_type}
                  </td>
                  <td className="py-3 px-4 tabular-nums text-xs">{lv.start_date}</td>
                  <td className="py-3 px-4 tabular-nums text-xs">{lv.end_date}</td>
                  <td className="py-3 px-4 tabular-nums text-xs">
                    {lv.hours > 0 ? tr(`${lv.hours} س`, `${lv.hours} h`) : tr('يوم كامل', 'Full Day')}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        lv.is_paid
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      }`}
                    >
                      {lv.is_paid ? tr('مدفوعة', 'Paid') : tr('بدون أجر', 'Unpaid')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500 max-w-48 truncate">{lv.reason || '—'}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        lv.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : lv.status === 'rejected'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {lv.status === 'approved'
                        ? tr('معتمد', 'Approved')
                        : lv.status === 'rejected'
                          ? tr('مرفوض', 'Rejected')
                          : tr('معلق', 'Pending')}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => handleStatusChange(lv.id, 'approved')}
                        title={tr('اعتماد', 'Approve')}
                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleStatusChange(lv.id, 'rejected')}
                        title={tr('رفض', 'Reject')}
                        className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await api.deleteLeave(lv.id);
                          onDataChanged();
                          load();
                        }}
                        title={tr('حذف', 'Delete')}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {leaves.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    {tr('لا توجد طلبات إجازة أو أذونات مسجلة', 'No leave or permission requests found')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={tr('تسجيل إجازة / إذن / مأمورية', 'Record Leave / Permission / Trip')}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{tr('الموظف', 'Employee')}</label>
            <select
              required
              value={form.employee_id}
              onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} (#{e.employee_code})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('النوع', 'Type')}</label>
              <select
                value={form.leave_type}
                onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {Object.entries(leaveLabels).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('الحالة', 'Status')}</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="approved">{tr('معتمد', 'Approved')}</option>
                <option value="pending">{tr('قيد المراجعة', 'Pending')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('من تاريخ', 'From Date')}</label>
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('إلى تاريخ', 'To Date')}</label>
              <input
                type="date"
                required
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          {(form.leave_type === 'late_permission' || form.leave_type === 'early_permission') && (
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('عدد ساعات الإذن', 'Permission Hours')}</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={form.hours}
                onChange={(e) => setForm({ ...form, hours: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">{tr('السبب / ملاحظات', 'Reason / Notes')}</label>
            <input
              type="text"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {tr('إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
            >
              {tr('حفظ الطلب', 'Save Request')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
