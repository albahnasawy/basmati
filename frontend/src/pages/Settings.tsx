import React, { useEffect, useRef, useState } from 'react';
import {
  Save,
  Download,
  Upload,
  Trash2,
  Phone,
  Globe,
  Award,
  AlertTriangle,
  RefreshCw,
  DownloadCloud,
  KeyRound,
  Languages,
  Eye,
  EyeOff,
} from 'lucide-react';
import { api } from '../api/client';
import type { AppLanguage, AppSettings, UpdateCheckResult } from '../types';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { useI18n } from '../i18n';

interface SettingsProps {
  settings: AppSettings;
  onSettingsUpdated: (s: AppSettings) => void;
  onDataChanged: () => void;
  updateInfo?: UpdateCheckResult | null;
  onUpdateChecked?: (res: UpdateCheckResult) => void;
}

const WEEKDAYS = [
  { id: 5, ar: 'السبت', en: 'Saturday' },
  { id: 6, ar: 'الأحد', en: 'Sunday' },
  { id: 0, ar: 'الإثنين', en: 'Monday' },
  { id: 1, ar: 'الثلاثاء', en: 'Tuesday' },
  { id: 2, ar: 'الأربعاء', en: 'Wednesday' },
  { id: 3, ar: 'الخميس', en: 'Thursday' },
  { id: 4, ar: 'الجمعة', en: 'Friday' },
];

export const Settings: React.FC<SettingsProps> = ({
  settings,
  onSettingsUpdated,
  onDataChanged,
  updateInfo,
  onUpdateChecked,
}) => {
  const { showToast } = useToast();
  const { lang, setLang, tr } = useI18n();
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [dbInfo, setDbInfo] = useState<{ db_path: string; size_bytes: number } | null>(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [clearing, setClearing] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [localUpdate, setLocalUpdate] = useState<UpdateCheckResult | null>(updateInfo || null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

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
      showToast(
        err instanceof Error ? err.message : tr('تعذر التحقق من التحديثات', 'Could not check for updates'),
        'error'
      );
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
    if (
      !confirm(
        tr(
          'سيتم استبدال قاعدة البيانات الحالية بالنسخة المختارة. هل تريد المتابعة؟',
          'The current database will be replaced with the selected backup. Continue?'
        )
      )
    ) {
      e.target.value = '';
      return;
    }
    try {
      const res = await api.restoreDbBackup(file);
      showToast(res.message, 'success');
      onDataChanged();
      api.getDbInfo().then(setDbInfo).catch(() => {});
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : tr('فشل استعادة النسخة الاحتياطية', 'Failed to restore database backup'),
        'error'
      );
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
      const payload: AppSettings = { ...form, app_language: lang };
      const updated = await api.updateSettings(payload);
      onSettingsUpdated(updated);
      onDataChanged();
      showToast(tr('تم حفظ الإعدادات بنجاح', 'Settings saved successfully'), 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل حفظ الإعدادات', 'Failed to save settings'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast(
        tr('يرجى إدخال كلمة المرور الحالية والجديدة', 'Please enter current and new password'),
        'error'
      );
      return;
    }
    if (newPassword.length < 4) {
      showToast(
        tr('يجب ألا تقل كلمة المرور الجديدة عن 4 أحرف', 'New password must be at least 4 characters'),
        'error'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast(
        tr('تأكيد كلمة المرور الجديدة غير متطابق', 'New password confirmation does not match'),
        'error'
      );
      return;
    }

    setChangingPass(true);
    try {
      await api.changePassword({
        username: 'admin',
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast(tr('تم تغيير كلمة مرور الدخول بنجاح', 'Login password updated successfully'), 'success');
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : tr('فشل تغيير كلمة المرور', 'Failed to change password'),
        'error'
      );
    } finally {
      setChangingPass(false);
    }
  };

  const expectedClearWord = lang === 'en' ? 'DELETE' : 'مسح';

  const handleClearData = async () => {
    if (clearConfirmText.trim() !== expectedClearWord && clearConfirmText.trim() !== 'مسح') return;
    setClearing(true);
    try {
      const res = await api.clearAllData();
      showToast(res.message, 'info');
      setClearModalOpen(false);
      setClearConfirmText('');
      onDataChanged();
      api.getDbInfo().then(setDbInfo).catch(() => {});
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل مسح البيانات', 'Failed to clear data'), 'error');
    } finally {
      setClearing(false);
    }
  };

  const handleLanguagePick = (nextLang: AppLanguage) => {
    setLang(nextLang);
    setForm((prev) => ({ ...prev, app_language: nextLang }));
  };

  return (
    <div className="space-y-6">
      {/* Language & Interface Direction Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 flex items-center justify-center shrink-0">
            <Languages className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {tr('لغة التطبيق واتجاه العرض', 'Application Language & Layout Direction')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr(
                'اختر العربية (من اليمين لليسار RTL) أو الإنجليزية (من اليسار لليمين LTR)',
                'Choose Arabic (RTL) or English (LTR) interface'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleLanguagePick('ar')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              lang === 'ar'
                ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            العربية (RTL)
          </button>
          <button
            type="button"
            onClick={() => handleLanguagePick('en')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              lang === 'en'
                ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            English (LTR)
          </button>
        </div>
      </div>

      {/* Company & Payroll Rules */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6"
      >
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          {tr('بيانات المنشأة وقواعد الحساب', 'Company Profile & Calculation Rules')}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {tr('اسم الشركة / المنشأة', 'Company / Organization Name')}
            </label>
            <input
              type="text"
              required
              value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{tr('العملة', 'Currency')}</label>
            <input
              type="text"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">
              {tr('العنوان (يظهر في التقارير المطبوعة)', 'Address (shown in printed reports)')}
            </label>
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
          <label className="block text-xs font-semibold">{tr('أيام العطلة الأسبوعية', 'Weekend Days')}</label>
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
                  {tr(d.ar, d.en)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Payroll calculation rules */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {tr('أيام العمل الشهرية (لقسمة الراتب)', 'Monthly Work Days (for daily rate)')}
            </label>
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
            <label className="block text-xs font-semibold mb-1">
              {tr('معامل احتساب الإضافي', 'Overtime Multiplier')}
            </label>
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
            <label className="block text-xs font-semibold mb-1">
              {tr('خصم يوم الغياب (بالأيام)', 'Absence Deduction (days)')}
            </label>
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
            <span>{saving ? tr('جاري الحفظ...', 'Saving...') : tr('حفظ الإعدادات', 'Save Settings')}</span>
          </button>
        </div>
      </form>

      {/* Change Login Password */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {tr('أمان الدخول وتغيير كلمة المرور', 'Login Security & Change Password')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tr('اسم المستخدم: admin — كلمة المرور الافتراضية: admin', 'Username: admin — Default password: admin')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPasswords ? tr('إخفاء', 'Hide') : tr('إظهار', 'Show')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {tr('كلمة المرور الحالية', 'Current Password')}
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {tr('كلمة المرور الجديدة', 'New Password')}
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {tr('تأكيد كلمة المرور الجديدة', 'Confirm New Password')}
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={changingPass}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{changingPass ? tr('جاري التحديث...', 'Updating...') : tr('تحديث كلمة المرور', 'Update Password')}</span>
          </button>
        </div>
      </form>

      {/* Database & Maintenance */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          {tr('قاعدة البيانات والنسخ الاحتياطي', 'Database & Backup')}
        </h3>
        {dbInfo && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-500">
              {tr('مسار الحفظ المحلي الدائم على الجهاز:', 'Local database storage path:')}
            </span>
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
            <span>{tr('تحميل نسخة احتياطية (SQLite)', 'Download Backup (SQLite)')}</span>
          </a>
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{tr('استعادة نسخة احتياطية (.db)', 'Restore Backup (.db)')}</span>
          </button>
        </div>

        {/* Protected Danger Zone */}
        <div className="mt-4 pt-4 border-t border-rose-200 dark:border-rose-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-rose-700 dark:text-rose-300 space-y-0.5">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>{tr('منطقة خطرة — تصفير قاعدة البيانات', 'Danger Zone — Reset Database')}</span>
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              {tr(
                'يُستخدم فقط عند الرغبة في مسح جميع الموظفين والسجلات والبدء من جديد (يتطلب كتابة كلمة "مسح" للتأكيد).',
                'Deletes all employees, attendance logs, leaves, holidays, and payroll records (requires typing "DELETE" to confirm).'
              )}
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
            <span>{tr('مسح كافة البيانات...', 'Clear All Data...')}</span>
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
              <h3 className="text-base font-extrabold">
                {tr('عن البرنامج والتحديثات وحقوق التصميم', 'About, Updates & Copyright')}
              </h3>
              <p className="text-xs text-slate-300">
                {tr(
                  'بصمتي Pro — نظام إدارة الحضور والانصراف لأجهزة ZKTeco (الإصدار v1.2.0)',
                  'Basmati Pro — ZKTeco Attendance & Payroll System (v1.2.0)'
                )}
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
              <span>{checkingUpdate ? tr('جاري الفحص...', 'Checking...') : tr('التحقق من التحديثات', 'Check for Updates')}</span>
            </button>
            {localUpdate?.has_update && (
              <button
                type="button"
                onClick={() => openWebsite(localUpdate.download_url)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
              >
                <DownloadCloud className="w-4 h-4" />
                <span>{tr(`تحميل v${localUpdate.latest_version}`, `Download v${localUpdate.latest_version}`)}</span>
              </button>
            )}
          </div>
        </div>

        {localUpdate && (
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className={localUpdate.has_update ? 'text-amber-300 font-bold' : 'text-teal-300'}>
              {localUpdate.message}
            </span>
            <span className="text-slate-400 tabular-nums">
              {tr('آخر فحص:', 'Last checked:')} {localUpdate.checked_at}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-slate-400 block mb-1">{tr('تصميم وتطوير', 'Designed & Developed by')}</span>
            <strong className="text-white text-sm">Right Advisor - Ahmed Al-Bahnasawy</strong>
          </div>
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-slate-400 block mb-1">{tr('الهاتف / واتساب', 'Phone / WhatsApp')}</span>
            <span className="inline-flex items-center gap-1.5 tabular-nums text-teal-300 text-sm font-bold" dir="ltr">
              <Phone className="w-3.5 h-3.5" />
              +201000823808
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <span className="text-slate-400 block mb-1">{tr('الموقع الإلكتروني', 'Website')}</span>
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
        title={tr('تأكيد تصفير قاعدة البيانات', 'Confirm Database Reset')}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs leading-relaxed">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-sm">
                {tr('تحذير: هذا الإجراء لا يمكن التراجع عنه!', 'Warning: This action cannot be undone!')}
              </p>
              <p>
                {tr(
                  'سيتم حذف جميع الموظفين، سجلات الحضور والانصراف، الإجازات، العطلات، والرواتب نهائياً. يُنصح بتحميل نسخة احتياطية (.db) أولاً قبل المتابعة.',
                  'All employees, attendance logs, leaves, holidays, and payroll records will be permanently deleted. Download a (.db) backup first.'
                )}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {tr('للتأكيد، اكتب كلمة ', 'To confirm, type ')}
              <span className="text-rose-600 font-extrabold">{expectedClearWord}</span>
              {tr(' في الخانة التالية:', ' below:')}
            </label>
            <input
              type="text"
              value={clearConfirmText}
              onChange={(e) => setClearConfirmText(e.target.value)}
              placeholder={tr('اكتب كلمة مسح', 'Type DELETE')}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setClearModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {tr('إلغاء', 'Cancel')}
            </button>
            <button
              type="button"
              disabled={(clearConfirmText.trim() !== expectedClearWord && clearConfirmText.trim() !== 'مسح') || clearing}
              onClick={handleClearData}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold cursor-pointer"
            >
              {clearing ? tr('جاري المسح...', 'Clearing...') : tr('تأكيد المسح النهائي', 'Confirm Permanent Reset')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
