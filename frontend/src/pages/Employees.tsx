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
import { useI18n } from '../i18n';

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
  const { tr } = useI18n();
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
      showToast(err instanceof Error ? err.message : tr('تعذر تحميل الموظفين', 'Failed to load employees'), 'error');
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
      department: tr('عام', 'General'),
      shift_id: defShift ? defShift.id : '',
    });
    setModalOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setForm({
      employee_code: emp.employee_code,
      name: emp.name,
      department: emp.department || tr('عام', 'General'),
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
        department: form.department.trim() || tr('عام', 'General'),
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
        showToast(tr('تم تحديث بيانات الموظف بنجاح', 'Employee updated successfully'), 'success');
      } else {
        await api.createEmployee(payload);
        showToast(tr('تم إضافة الموظف بنجاح', 'Employee added successfully'), 'success');
      }
      setModalOpen(false);
      onDataChanged();
      loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل حفظ الموظف', 'Failed to save employee'), 'error');
    }
  };

  const handleDelete = async (emp: Employee) => {
    if (!confirm(tr(`هل تريد حذف الموظف "${emp.name}" من البرنامج؟`, `Delete employee "${emp.name}" from the app?`))) return;
    try {
      await api.deleteEmployee(emp.id, false);
      showToast(tr('تم حذف الموظف بنجاح', 'Employee deleted'), 'success');
      onDataChanged();
      loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل الحذف', 'Delete failed'), 'error');
    }
  };

  const handlePushToDevice = async (emp: Employee) => {
    try {
      const res = await api.pushEmployeeToDevice(emp.id, targetDeviceId);
      showToast(res.message, 'success');
      loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('تعذر رفع الموظف إلى الجهاز', 'Failed to push employee to device'), 'error');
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
      showToast(err instanceof Error ? err.message : tr('فشل سحب الموظفين من الجهاز', 'Failed to pull users from device'), 'error');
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
      showToast(err instanceof Error ? err.message : tr('فشل استيراد ملف Excel', 'Failed to import Excel file'), 'error');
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
      showToast(err instanceof Error ? err.message : tr('فشل رفع الموظفين للجهاز', 'Failed to push employees to device'), 'error');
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
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={tr('بحث بالاسم أو الكود أو الهاتف...', 'Search name, code, or phone...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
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
            <span>{tr('تحميل قالب Excel', 'Excel Template')}</span>
          </a>
          <button
            onClick={() => excelInputRef.current?.click()}
            disabled={importingExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{importingExcel ? tr('جاري الاستيراد...', 'Importing...') : tr('استيراد من Excel', 'Import Excel')}</span>
          </button>
          <button
            onClick={() => {
              setRemoveOthersOnPush(false);
              setPushAllModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            <UploadCloud className="w-4 h-4" />
            <span>{tr('رفع الكل للجهاز', 'Push All to Device')}</span>
          </button>
          <button
            onClick={handlePullFromDevice}
            disabled={pulling}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
          >
            <DownloadCloud className="w-4 h-4" />
            <span>{pulling ? tr('جاري السحب...', 'Pulling...') : tr('سحب من الجهاز', 'Pull from Device')}</span>
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{tr('إضافة موظف', 'Add Employee')}</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 text-xs">
              <tr>
                <th className="py-3 px-4">{tr('الكود', 'Code')}</th>
                <th className="py-3 px-4">{tr('الاسم', 'Name')}</th>
                <th className="py-3 px-4">{tr('القسم', 'Department')}</th>
                <th className="py-3 px-4">{tr('المسمى الوظيفي', 'Job Title')}</th>
                <th className="py-3 px-4">{tr('الوردية', 'Shift')}</th>
                <th className="py-3 px-4">{tr('البصمات', 'Fingerprints')}</th>
                <th className="py-3 px-4">{tr(`الراتب (${settings.currency})`, `Salary (${settings.currency})`)}</th>
                <th className="py-3 px-4">{tr('الحالة', 'Status')}</th>
                <th className="py-3 px-4 text-center">{tr('إجراءات', 'Actions')}</th>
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
                      <span className="text-[11px] text-amber-600 font-semibold">{tr('مشرف جهاز', 'Device Admin')}</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{emp.department}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{emp.job_title || '—'}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                    {emp.shift_name || tr('افتراضي', 'Default')}
                  </td>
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
                      {emp.status === 'active' ? tr('نشط', 'Active') : tr('موقوف', 'Inactive')}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => handlePushToDevice(emp)}
                        title={tr('رفع الموظف إلى جهاز البصمة', 'Push employee to biometric device')}
                        className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                      >
                        <UploadCloud className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEdit(emp)}
                        title={tr('تعديل', 'Edit')}
                        className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(emp)}
                        title={tr('حذف', 'Delete')}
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
                    {tr('لا يوجد موظفون مطابقون للبحث', 'No matching employees found')}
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
        title={editingId ? tr('تعديل بيانات الموظف', 'Edit Employee') : tr('إضافة موظف جديد', 'Add New Employee')}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                {tr('كود الموظف (على الجهاز) *', 'Employee Code (Device ID) *')}
              </label>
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
              <label className="block text-xs font-semibold mb-1">{tr('الاسم الكامل *', 'Full Name *')}</label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('القسم', 'Department')}</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('المسمى الوظيفي', 'Job Title')}</label>
              <input
                type="text"
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('الوردية', 'Shift')}</label>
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
              <label className="block text-xs font-semibold mb-1">
                {tr(`الراتب الأساسي (${settings.currency})`, `Base Salary (${settings.currency})`)}
              </label>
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
              <label className="block text-xs font-semibold mb-1">{tr('رقم الهاتف', 'Phone')}</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('رقم الكارت (RFID)', 'RFID Card No.')}</label>
              <input
                type="text"
                value={form.card_number}
                onChange={(e) => setForm({ ...form, card_number: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('صلاحية الجهاز', 'Device Privilege')}</label>
              <select
                value={form.privilege}
                onChange={(e) => setForm({ ...form, privilege: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value={0}>{tr('موظف عادي', 'Normal User')}</option>
                <option value={14}>{tr('مدير / مشرف جهاز', 'Device Admin')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('الحالة', 'Status')}</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="active">{tr('نشط', 'Active')}</option>
                <option value="inactive">{tr('موقوف', 'Inactive')}</option>
              </select>
            </div>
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
              {tr('حفظ البيانات', 'Save')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Push All to Device Confirmation Modal */}
      <Modal
        open={pushAllModal}
        onClose={() => setPushAllModal(false)}
        title={tr('رفع بيانات الموظفين إلى جهاز البصمة', 'Push Employees to Biometric Device')}
      >
        <div className="space-y-4 text-sm">
          {devices.length > 0 && (
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('الجهاز المستهدف', 'Target Device')}</label>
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
            <p className="font-bold">{tr('ماذا يحدث عند الرفع؟', 'What happens when pushing?')}</p>
            <p>
              {tr(
                `سيتم إرسال جميع الموظفين النشطين (${employees.filter((e) => e.status === 'active').length} موظف) إلى جهاز البصمة المحدد. الموظفون الموجودون بنفس الكود سيتم تحديث أسمائهم وصلاحياتهم مع الحفاظ التام على بصمات الأصابع المسجلة لهم.`,
                `All active employees (${employees.filter((e) => e.status === 'active').length}) will be synced to the selected device. Existing users keep all their enrolled fingerprints.`
              )}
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
              <strong>{tr('جعل البرنامج هو المرجع الأساسي:', 'Make app master source:')}</strong>{' '}
              {tr(
                'حذف أي مستخدمين على جهاز البصمة غير موجودين في قائمة البرنامج الحالية. (اتركه غير محدد للدمج الآمن)',
                'Remove any users on the device not present in the app list. (Leave unchecked for safe merge)'
              )}
            </span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPushAllModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {tr('إلغاء', 'Cancel')}
            </button>
            <button
              type="button"
              onClick={handlePushAll}
              disabled={pushingAll}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              {pushingAll ? tr('جاري الرفع للجهاز...', 'Pushing...') : tr('تأكيد الرفع إلى الجهاز', 'Confirm Push')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
