import React, { useEffect, useState } from 'react';
import { CalendarPlus, Check, X, Trash2 } from 'lucide-react';
import { api, LEAVE_TYPE_LABELS } from '../api/client';
import type { Employee, LeaveRequest } from '../types';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export const Leaves: React.FC<{ refreshSignal: number; onDataChanged: () => void }> = ({
  refreshSignal,
  onDataChanged,
}) => {
  const { showToast } = useToast();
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
      showToast(err instanceof Error ? err.message : 'تعذر تحميل الإجازات', 'error');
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
      showToast('تم تسجيل الإجازة / الإذن بنجاح', 'success');
      setModalOpen(false);
      onDataChanged();
      load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل الحفظ', 'error');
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
          <span className="text-xs font-semibold text-slate-500">تصفية الحالة:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="all">الكل</option>
            <option value="approved">معتمد</option>
            <option value="pending">قيد المراجعة</option>
            <option value="rejected">مرفوض</option>
          </select>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>تسجيل إجازة / إذن / مأمورية</span>
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-3 px-4">الموظف</th>
                <th className="py-3 px-4">النوع</th>
                <th className="py-3 px-4">من تاريخ</th>
                <th className="py-3 px-4">إلى تاريخ</th>
                <th className="py-3 px-4">الساعات</th>
                <th className="py-3 px-4">الاحتساب</th>
                <th className="py-3 px-4">السبب</th>
                <th className="py-3 px-4">الحالة</th>
                <th className="py-3 px-4 text-center">إجراءات</th>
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
                    {LEAVE_TYPE_LABELS[lv.leave_type] || lv.leave_type}
                  </td>
                  <td className="py-3 px-4 tabular-nums text-xs">{lv.start_date}</td>
                  <td className="py-3 px-4 tabular-nums text-xs">{lv.end_date}</td>
                  <td className="py-3 px-4 tabular-nums text-xs">{lv.hours > 0 ? `${lv.hours} س` : 'يوم كامل'}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        lv.is_paid
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      }`}
                    >
                      {lv.is_paid ? 'مدفوعة' : 'بدون أجر'}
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
                      {lv.status === 'approved' ? 'معتمد' : lv.status === 'rejected' ? 'مرفوض' : 'معلق'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => handleStatusChange(lv.id, 'approved')}
                        title="اعتماد"
                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleStatusChange(lv.id, 'rejected')}
                        title="رفض"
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
                        title="حذف"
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
                    لا توجد طلبات إجازة أو أذونات مسجلة
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="تسجيل إجازة / إذن / مأمورية">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">الموظف</label>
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
              <label className="block text-xs font-semibold mb-1">النوع</label>
              <select
                value={form.leave_type}
                onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {Object.entries(LEAVE_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">الحالة</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="approved">معتمد</option>
                <option value="pending">قيد المراجعة</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">من تاريخ</label>
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">إلى تاريخ</label>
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
              <label className="block text-xs font-semibold mb-1">عدد ساعات الإذن</label>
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
            <label className="block text-xs font-semibold mb-1">السبب / ملاحظات</label>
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
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
            >
              حفظ الطلب
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
