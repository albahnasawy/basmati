import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  UserPlus,
  Edit3,
  Trash2,
  UploadCloud,
  DownloadCloud,
  Fingerprint,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { api, formatNum } from '../api/client';
import type { AppSettings, DeviceRecord, Employee, Shift } from '../types';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

interface EmployeesProps {
  settings: AppSettings;
  refreshSignal: number;
  onDataChanged: () => void;
}

const emptyForm = {
  employee_code: '',
  name: '',
  department: 'عام',
  job_title: '',
  phone: '',
  card_number: '',
  privilege: 0,
  shift_id: '' as string | number,
  base_salary: '0',
  status: 'active' as 'active' | 'inactive',
};

export const Employees: React.FC<EmployeesProps> = ({ settings, refreshSignal, onDataChanged }) => {
  const { showToast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [targetDeviceId, setTargetDeviceId] = useState<number | undefined>(undefined);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('الكل');
  const [loading, setLoading] = useState(true);
  const [pulling, setPulling] = useState(false);
  const [importingExcel, setImportingExcel] = useState(false);
  const [pushAllModal, setPushAllModal] = useState(false);
  const [pushingAll, setPushingAll] = useState(false);
  const [removeOthersOnPush, setRemoveOthersOnPush] = useState(false);
  const excelInputRef = useRef<HTMLInputElement | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [empRes, shiftRes, devRes] = await Promise.all([
        api.getEmployees({ search, department: deptFilter }),
        api.getShifts(),
        api.getDevices(),
      ]);
      setEmployees(empRes.employees);
      setDepartments(empRes.departments);
      setShifts(shiftRes.shifts);
      setDevices(devRes.devices);
      if (devRes.devices.length > 0 && targetDeviceId === undefined) {
        setTargetDeviceId(devRes.devices[0].id);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر تحميل الموظفين', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [search, deptFilter, refreshSignal]);

  const openAdd = () => {
    const defShift = shifts.find((s) => s.is_default) || shifts[0];
    setEditingId(null);
    setForm({
      ...emptyForm,
      shift_id: defShift ? defShift.id : '',
    });
    setModalOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setForm({
      employee_code: emp.employee_code,
      name: emp.name,
      department: emp.department || 'عام',
      job_title: emp.job_title || '',
      phone: emp.phone || '',
      card_number: emp.card_number || '',
      privilege: emp.privilege || 0,
      shift_id: emp.shift_id ?? '',
      base_salary: String(emp.base_salary || 0),
      status: emp.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        employee_code: form.employee_code.trim(),
        name: form.name.trim(),
        department: form.department.trim() || 'عام',
        job_title: form.job_title.trim(),
        phone: form.phone.trim(),
        card_number: form.card_number.trim(),
        privilege: Number(form.privilege) || 0,
        shift_id: form.shift_id ? Number(form.shift_id) : null,
        base_salary: Number(form.base_salary) || 0,
        status: form.status,
      };
      if (editingId) {
        await api.updateEmployee(editingId, payload);
        showToast('تم تحديث بيانات الموظف بنجاح', 'success');
      } else {
        await api.createEmployee(payload);
        showToast('تم إضافة الموظف بنجاح', 'success');
      }
      setModalOpen(false);
      onDataChanged();
      loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل حفظ الموظف', 'error');
    }
  };

  const handleDelete = async (emp: Employee) => {
    if (!confirm(`هل تريد حذف الموظف "${emp.name}" من البرنامج؟`)) return;
    try {
      await api.deleteEmployee(emp.id, false);
      showToast('تم حذف الموظف بنجاح', 'success');
      onDataChanged();
      loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل الحذف', 'error');
    }
  };

  const handlePushToDevice = async (emp: Employee) => {
    try {
      const res = await api.pushEmployeeToDevice(emp.id);
      showToast(res.message, 'success');
      loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر رفع الموظف إلى الجهاز', 'error');
    }
  };

  const handlePullFromDevice = async () => {
    setPulling(true);
    try {
      const res = await api.pullUsers();
      showToast(res.message, 'success');
      onDataChanged();
      loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل سحب الموظفين من الجهاز', 'error');
    } finally {
      setPulling(false);
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportingExcel(true);
    try {
      const res = await api.importEmployeesExcel(file);
      showToast(res.message, 'success');
      onDataChanged();
      loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل استيراد ملف Excel', 'error');
    } finally {
      setImportingExcel(false);
      e.target.value = '';
    }
  };

  const handlePushAll = async () => {
    setPushingAll(true);
    try {
      const res = await api.pushAllEmployeesToDevice(removeOthersOnPush, targetDeviceId);
      showToast(res.message, 'success');
      setPushAllModal(false);
      loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل رفع الموظفين للجهاز', 'error');
    } finally {
      setPushingAll(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-64">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="بحث بالاسم أو الكود أو الهاتف..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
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

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xlsm,.csv,.tsv"
            onChange={handleImportExcel}
            className="hidden"
          />
          <a
            href={api.getEmployeesTemplateUrl()}
            download
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>تحميل قالب Excel</span>
          </a>
          <button
            onClick={() => excelInputRef.current?.click()}
            disabled={importingExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{importingExcel ? 'جاري الاستيراد...' : 'استيراد من Excel'}</span>
          </button>
          <button
            onClick={() => {
              setRemoveOthersOnPush(false);
              setPushAllModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            <UploadCloud className="w-4 h-4" />
            <span>رفع الكل للجهاز</span>
          </button>
          <button
            onClick={handlePullFromDevice}
            disabled={pulling}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
          >
            <DownloadCloud className="w-4 h-4" />
            <span>{pulling ? 'جاري السحب...' : 'سحب من الجهاز'}</span>
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>إضافة موظف</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 text-xs">
              <tr>
                <th className="py-3 px-4">الكود</th>
                <th className="py-3 px-4">الاسم</th>
                <th className="py-3 px-4">القسم</th>
                <th className="py-3 px-4">المسمى الوظيفي</th>
                <th className="py-3 px-4">الوردية</th>
                <th className="py-3 px-4">البصمات</th>
                <th className="py-3 px-4">الراتب ({settings.currency})</th>
                <th className="py-3 px-4">الحالة</th>
                <th className="py-3 px-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 tabular-nums font-bold text-slate-700 dark:text-slate-200">
                    {emp.employee_code}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900 dark:text-white">{emp.name}</div>
                    {emp.privilege >= 14 && (
                      <span className="text-[11px] text-amber-600 font-semibold">مشرف جهاز</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{emp.department}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{emp.job_title || '—'}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{emp.shift_name || 'افتراضي'}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                      <Fingerprint className="w-3.5 h-3.5" />
                      {emp.fingerprint_count}
                    </span>
                  </td>
                  <td className="py-3 px-4 tabular-nums font-semibold">
                    {formatNum(emp.base_salary)}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        emp.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {emp.status === 'active' ? 'نشط' : 'موقوف'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => handlePushToDevice(emp)}
                        title="رفع الموظف إلى جهاز K14"
                        className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                      >
                        <UploadCloud className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEdit(emp)}
                        title="تعديل"
                        className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(emp)}
                        title="حذف"
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && employees.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    لا يوجد موظفون مطابقون للبحث
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'تعديل بيانات الموظف' : 'إضافة موظف جديد'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">كود الموظف (على الجهاز) *</label>
              <input
                required
                type="text"
                value={form.employee_code}
                onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">الاسم الكامل *</label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">القسم</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">المسمى الوظيفي</label>
              <input
                type="text"
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">الوردية</label>
              <select
                value={form.shift_id}
                onChange={(e) => setForm({ ...form, shift_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.start_time} - {s.end_time})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">الراتب الأساسي ({settings.currency})</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.base_salary}
                onChange={(e) => setForm({ ...form, base_salary: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">رقم الهاتف</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">رقم الكارت (RFID)</label>
              <input
                type="text"
                value={form.card_number}
                onChange={(e) => setForm({ ...form, card_number: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">صلاحية الجهاز</label>
              <select
                value={form.privilege}
                onChange={(e) => setForm({ ...form, privilege: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value={0}>موظف عادي</option>
                <option value={14}>مدير / مشرف جهاز</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">الحالة</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="active">نشط</option>
                <option value="inactive">موقوف</option>
              </select>
            </div>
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
              حفظ البيانات
            </button>
          </div>
        </form>
      </Modal>

      {/* Push All to Device Confirmation Modal */}
      <Modal
        open={pushAllModal}
        onClose={() => setPushAllModal(false)}
        title="رفع بيانات الموظفين إلى جهاز البصمة"
      >
        <div className="space-y-4 text-sm">
          {devices.length > 0 && (
            <div>
              <label className="block text-xs font-semibold mb-1">الجهاز المستهدف</label>
              <select
                value={targetDeviceId ?? ''}
                onChange={(e) => setTargetDeviceId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.branch}) — {d.ip}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200 space-y-1.5 text-xs leading-relaxed">
            <p className="font-bold">ماذا يحدث عند الرفع؟</p>
            <p>
              سيتم إرسال جميع الموظفين النشطين ({employees.filter((e) => e.status === 'active').length} موظف) إلى جهاز البصمة المحدد.
              الموظفون الموجودون بنفس الكود سيتم تحديث أسمائهم وصلاحياتهم مع <strong>الحفاظ التام على بصمات الأصابع المسجلة لهم</strong>.
            </p>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/20 text-xs text-rose-800 dark:text-rose-300 cursor-pointer">
            <input
              type="checkbox"
              checked={removeOthersOnPush}
              onChange={(e) => setRemoveOthersOnPush(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <strong>جعل البرنامج هو المرجع الأساسي:</strong> حذف أي مستخدمين على جهاز البصمة غير موجودين في قائمة البرنامج الحالية. (اتركه غير محدد للدمج الآمن)
            </span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPushAllModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handlePushAll}
              disabled={pushingAll}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              {pushingAll ? 'جاري الرفع للجهاز...' : 'تأكيد الرفع إلى الجهاز'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
