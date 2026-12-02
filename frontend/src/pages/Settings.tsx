import React, { useEffect, useRef, useState } from 'react';
import { Save, Download, Upload, Trash2, Phone, Globe, Award, AlertTriangle, RefreshCw, DownloadCloud } from 'lucide-react';
import { api } from '../api/client';
import type { AppSettings, UpdateCheckResult } from '../types';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

interface SettingsProps {
  settings: AppSettings;
  onSettingsUpdated: (s: AppSettings) => void;
  onDataChanged: () => void;
  updateInfo?: UpdateCheckResult | null;
  onUpdateChecked?: (res: UpdateCheckResult) => void;
}

const WEEKDAYS = [
  { id: 5, label: 'السبت' },
  { id: 6, label: 'الأحد' },
  { id: 0, label: 'الإثنين' },
  { id: 1, label: 'الثلاثاء' },
  { id: 2, label: 'الأربعاء' },
  { id: 3, label: 'الخميس' },
  { id: 4, label: 'الجمعة' },
];

export const Settings: React.FC<SettingsProps> = ({
  settings,
  onSettingsUpdated,
  onDataChanged,
  updateInfo,
  onUpdateChecked,
}) => {
  const { showToast } = useToast();
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [dbInfo, setDbInfo] = useState<{ db_path: string; size_bytes: number } | null>(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [clearing, setClearing] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [localUpdate, setLocalUpdate] = useState<UpdateCheckResult | null>(updateInfo || null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (updateInfo) setLocalUpdate(updateInfo);
  }, [updateInfo]);

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    try {
      const res = await api.checkForUpdate();
      setLocalUpdate(res);
      onUpdateChecked?.(res);
      showToast(res.message, res.has_update ? 'info' : 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر التحقق من التحديثات', 'error');
    } finally {
      setCheckingUpdate(false);
    }
  };

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    api.getDbInfo().then(setDbInfo).catch(() => {});
  }, []);

  const handleRestoreDb = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm('سيتم استبدال قاعدة البيانات الحالية بالنسخة المختارة. هل تريد المتابعة؟')) {
      e.target.value = '';
      return;
    }
    try {
      const res = await api.restoreDbBackup(file);
      showToast(res.message, 'success');
      onDataChanged();
      api.getDbInfo().then(setDbInfo).catch(() => {});
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل استعادة النسخة الاحتياطية', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const openWebsite = (url: string) => {
    if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const toggleWeekendDay = (dayId: number) => {
    setForm((prev) => {
      const exists = prev.weekend_days.includes(dayId);
      return {
        ...prev,
        weekend_days: exists
          ? prev.weekend_days.filter((d) => d !== dayId)
          : [...prev.weekend_days, dayId],
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateSettings(form);
      onSettingsUpdated(updated);
      onDataChanged();
      showToast('تم حفظ الإعدادات بنجاح', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل حفظ الإعدادات', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearData = async () => {
    if (clearConfirmText.trim() !== 'مسح') return;
    setClearing(true);
    try {
      const res = await api.clearAllData();
      showToast(res.message, 'info');
      setClearModalOpen(false);
      setClearConfirmText('');
      onDataChanged();
      api.getDbInfo().then(setDbInfo).catch(() => {});
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل مسح البيانات', 'error');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6"
      >
        <h3 className="text-base font-bold text-slate-900 dark:text-white">بيانات المنشأة وقواعد الحساب</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">اسم الشركة / المنشأة</label>
            <input
              type="text"
              required
              value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">العملة</label>
            <input
              type="text"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">العنوان (يظهر في التقارير المطبوعة)</label>
            <input
              type="text"
              value={form.company_address}
              onChange={(e) => setForm({ ...form, company_address: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        {/* Weekend days */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold">أيام العطلة الأسبوعية</label>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((d) => {
              const active = form.weekend_days.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleWeekendDay(d.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Payroll calculation rules */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">أيام العمل الشهرية (لقسمة الراتب)</label>
            <input
              type="number"
              min="1"
              max="31"
              value={form.work_days_per_month}
              onChange={(e) => setForm({ ...form, work_days_per_month: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">معامل احتساب الإضافي</label>
            <input
              type="number"
              min="1"
              step="0.25"
              value={form.overtime_multiplier}
              onChange={(e) => setForm({ ...form, overtime_multiplier: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">خصم يوم الغياب (بالأيام)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={form.absence_deduction_days}
              onChange={(e) => setForm({ ...form, absence_deduction_days: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}</span>
          </button>
        </div>
      </form>

      {/* Database & Maintenance */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">قاعدة البيانات والنسخ الاحتياطي</h3>
        {dbInfo && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-500">مسار الحفظ المحلي الدائم على الجهاز:</span>
            <span className="tabular-nums text-slate-800 dark:text-slate-200 select-all" dir="ltr">
              {dbInfo.db_path} ({Math.max(1, Math.round(dbInfo.size_bytes / 1024))} KB)
            </span>
          </div>
        )}
        <input
          ref={restoreInputRef}
          type="file"
          accept=".db,.sqlite,.sqlite3"
          onChange={handleRestoreDb}
          className="hidden"
        />
        <div className="flex flex-wrap gap-3">
          <a
            href={api.getBackupUrl()}
            download
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
          >
            <Download className="w-4 h-4" />
            <span>تحميل نسخة احتياطية (SQLite)</span>
          </a>
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>استعادة نسخة احتياطية (.db)</span>
          </button>
        </div>

        {/* Protected Danger Zone */}
        <div className="mt-4 pt-4 border-t border-rose-200 dark:border-rose-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-rose-700 dark:text-rose-300 space-y-0.5">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>منطقة خطرة — تصفير قاعدة البيانات</span>
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              يُستخدم فقط عند الرغبة في مسح جميع الموظفين والسجلات والبدء من جديد (يتطلب كتابة كلمة &quot;مسح&quot; للتأكيد).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setClearConfirmText('');
              setClearModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white dark:bg-rose-950/40 dark:text-rose-300 text-xs font-bold transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>مسح كافة البيانات...</span>
          </button>
        </div>
      </div>

      {/* About, Updates & Copyright */}
      <div className="rounded-2xl bg-gradient-to-l from-slate-900 to-slate-800 text-white p-6 shadow-md border border-slate-700 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-teal-400" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">عن البرنامج والتحديثات وحقوق التصميم</h3>
              <p className="text-xs text-slate-300">
                بصمتي Pro — نظام إدارة الحضور والانصراف لأجهزة ZKTeco (الإصدار v1.1.0)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={checkingUpdate}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`} />
              <span>{checkingUpdate ? 'جاري الفحص...' : 'التحقق من التحديثات'}</span>
            </button>
            {localUpdate?.has_update && (
              <button
                type="button"
                onClick={() => openWebsite(localUpdate.download_url)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
              >
                <DownloadCloud className="w-4 h-4" />
                <span>تحميل v{localUpdate.latest_version}</span>
              </button>
            )}
          </div>
        </div>

        {localUpdate && (
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className={localUpdate.has_update ? 'text-amber-300 font-bold' : 'text-teal-300'}>
              {localUpdate.message}
            </span>
            <span className="text-slate-400 tabular-nums">آخر فحص: {localUpdate.checked_at}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-slate-400 block mb-1">تصميم وتطوير</span>
            <strong className="text-white text-sm">Right Advisor - Ahmed Al-Bahnasawy</strong>
          </div>
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-slate-400 block mb-1">الهاتف / واتساب</span>
            <span className="inline-flex items-center gap-1.5 tabular-nums text-teal-300 text-sm font-bold" dir="ltr">
              <Phone className="w-3.5 h-3.5" />
              +201000823808
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-slate-400 block mb-1">الموقع الإلكتروني</span>
            <button
              type="button"
              onClick={() => openWebsite('https://rightadvisorgroup.com/studio')}
              className="inline-flex items-center gap-1.5 tabular-nums text-teal-300 hover:text-teal-200 underline text-xs font-bold cursor-pointer"
              dir="ltr"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              rightadvisorgroup.com/studio
            </button>
          </div>
        </div>
      </div>

      {/* Strict Clear Data Confirmation Modal */}
      <Modal
        open={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        title="تأكيد تصفير قاعدة البيانات"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs leading-relaxed">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-sm">تحذير: هذا الإجراء لا يمكن التراجع عنه!</p>
              <p>
                سيتم حذف جميع الموظفين، سجلات الحضور والانصراف، الإجازات، العطلات، والرواتب نهائياً. يُنصح بتحميل نسخة احتياطية (.db) أولاً قبل المتابعة.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              للتأكيد، اكتب كلمة <span className="text-rose-600 font-extrabold">مسح</span> في الخانة التالية:
            </label>
            <input
              type="text"
              value={clearConfirmText}
              onChange={(e) => setClearConfirmText(e.target.value)}
              placeholder="اكتب كلمة مسح"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setClearModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={clearConfirmText.trim() !== 'مسح' || clearing}
              onClick={handleClearData}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold cursor-pointer"
            >
              {clearing ? 'جاري المسح...' : 'تأكيد المسح النهائي'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
