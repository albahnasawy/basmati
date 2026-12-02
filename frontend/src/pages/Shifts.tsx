import React, { useEffect, useState } from 'react';
import { Clock, Plus, Edit3, Trash2, Calendar } from 'lucide-react';
import { api } from '../api/client';
import type { Holiday, Shift } from '../types';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { useI18n } from '../i18n';

export const Shifts: React.FC<{ onDataChanged: () => void }> = ({ onDataChanged }) => {
  const { showToast } = useToast();
  const { tr } = useI18n();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);

  const [shiftModal, setShiftModal] = useState(false);
  const [editingShiftId, setEditingShiftId] = useState<number | null>(null);
  const [shiftForm, setShiftForm] = useState({
    name: '',
    start_time: '09:00',
    end_time: '17:00',
    grace_minutes: 15,
    early_leave_grace: 10,
    overtime_min_minutes: 30,
    break_minutes: 0,
    is_overnight: false,
    is_default: false,
  });

  const [holidayName, setHolidayName] = useState('');
  const [holidayDate, setHolidayDate] = useState('');

  const load = async () => {
    try {
      const res = await api.getShifts();
      setShifts(res.shifts);
      setHolidays(res.holidays);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('تعذر تحميل الورديات', 'Failed to load shifts'), 'error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAddShift = () => {
    setEditingShiftId(null);
    setShiftForm({
      name: '',
      start_time: '09:00',
      end_time: '17:00',
      grace_minutes: 15,
      early_leave_grace: 10,
      overtime_min_minutes: 30,
      break_minutes: 0,
      is_overnight: false,
      is_default: false,
    });
    setShiftModal(true);
  };

  const openEditShift = (s: Shift) => {
    setEditingShiftId(s.id);
    setShiftForm({
      name: s.name,
      start_time: s.start_time,
      end_time: s.end_time,
      grace_minutes: s.grace_minutes,
      early_leave_grace: s.early_leave_grace,
      overtime_min_minutes: s.overtime_min_minutes,
      break_minutes: s.break_minutes,
      is_overnight: Boolean(s.is_overnight),
      is_default: Boolean(s.is_default),
    });
    setShiftModal(true);
  };

  const handleSaveShift = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingShiftId) {
        await api.updateShift(editingShiftId, shiftForm);
        showToast(tr('تم تحديث الوردية بنجاح', 'Shift updated successfully'), 'success');
      } else {
        await api.createShift(shiftForm);
        showToast(tr('تم إضافة الوردية بنجاح', 'Shift added successfully'), 'success');
      }
      setShiftModal(false);
      onDataChanged();
      load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل حفظ الوردية', 'Failed to save shift'), 'error');
    }
  };

  const handleDeleteShift = async (s: Shift) => {
    if (!confirm(tr(`هل تريد حذف وردية "${s.name}"؟`, `Delete shift "${s.name}"?`))) return;
    try {
      await api.deleteShift(s.id);
      showToast(tr('تم حذف الوردية', 'Shift deleted'), 'success');
      onDataChanged();
      load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('لا يمكن حذف الوردية', 'Cannot delete shift'), 'error');
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayName.trim() || !holidayDate) return;
    try {
      await api.createHoliday({ name: holidayName.trim(), date: holidayDate });
      setHolidayName('');
      setHolidayDate('');
      showToast(tr('تم إضافة العطلة الرسمية', 'Public holiday added'), 'success');
      onDataChanged();
      load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل إضافة العطلة', 'Failed to add holiday'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Shifts Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-600" />
            <span>{tr('مواعيد العمل والورديات', 'Work Schedules & Shifts')}</span>
          </h3>
          <button
            onClick={openAddShift}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{tr('إضافة وردية', 'Add Shift')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {shifts.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-white">{s.name}</h4>
                  <p className="text-xs tabular-nums text-teal-600 mt-0.5" dir="ltr">
                    {s.start_time} → {s.end_time}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {Boolean(s.is_default) && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      {tr('افتراضية', 'Default')}
                    </span>
                  )}
                  <button
                    onClick={() => openEditShift(s)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteShift(s)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>{tr(`سماح التأخير: ${s.grace_minutes} د`, `Late Grace: ${s.grace_minutes}m`)}</span>
                <span>{tr(`سماح المبكر: ${s.early_leave_grace} د`, `Early Grace: ${s.early_leave_grace}m`)}</span>
                <span>{tr(`حد الإضافي: ${s.overtime_min_minutes} د`, `Overtime Min: ${s.overtime_min_minutes}m`)}</span>
                <span>{tr(`الاستراحة: ${s.break_minutes} د`, `Break: ${s.break_minutes}m`)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Holidays Section */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Calendar className="w-5 h-5 text-teal-600" />
          <span>{tr('العطلات الرسمية', 'Public Holidays')}</span>
        </h3>

        <form onSubmit={handleAddHoliday} className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            required
            placeholder={tr('اسم العطلة (مثل: عيد الفطر)', 'Holiday name (e.g. National Day)')}
            value={holidayName}
            onChange={(e) => setHolidayName(e.target.value)}
            className="flex-1 min-w-52 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <input
            type="date"
            required
            value={holidayDate}
            onChange={(e) => setHolidayDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
          >
            {tr('إضافة عطلة', 'Add Holiday')}
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {holidays.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            >
              <div>
                <p className="font-bold text-slate-800 dark:text-white">{h.name}</p>
                <p className="text-xs tabular-nums text-slate-500">{h.date}</p>
              </div>
              <button
                onClick={async () => {
                  await api.deleteHoliday(h.id);
                  onDataChanged();
                  load();
                }}
                className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {holidays.length === 0 && (
            <p className="text-xs text-slate-400 col-span-full py-4 text-center">
              {tr('لا توجد عطلات رسمية مضافة', 'No public holidays added')}
            </p>
          )}
        </div>
      </div>

      {/* Shift Modal */}
      <Modal
        open={shiftModal}
        onClose={() => setShiftModal(false)}
        title={editingShiftId ? tr('تعديل الوردية', 'Edit Shift') : tr('إضافة وردية جديدة', 'Add New Shift')}
      >
        <form onSubmit={handleSaveShift} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{tr('اسم الوردية *', 'Shift Name *')}</label>
            <input
              required
              type="text"
              value={shiftForm.name}
              onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('وقت البداية', 'Start Time')}</label>
              <input
                type="time"
                value={shiftForm.start_time}
                onChange={(e) => setShiftForm({ ...shiftForm, start_time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('وقت النهاية', 'End Time')}</label>
              <input
                type="time"
                value={shiftForm.end_time}
                onChange={(e) => setShiftForm({ ...shiftForm, end_time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('سماح التأخير (دقيقة)', 'Late Grace (min)')}</label>
              <input
                type="number"
                min="0"
                value={shiftForm.grace_minutes}
                onChange={(e) => setShiftForm({ ...shiftForm, grace_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('سماح الانصراف المبكر (دقيقة)', 'Early Leave Grace (min)')}</label>
              <input
                type="number"
                min="0"
                value={shiftForm.early_leave_grace}
                onChange={(e) => setShiftForm({ ...shiftForm, early_leave_grace: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('الحد الأدنى لاحتساب الإضافي (دقيقة)', 'Min Overtime (min)')}</label>
              <input
                type="number"
                min="0"
                value={shiftForm.overtime_min_minutes}
                onChange={(e) => setShiftForm({ ...shiftForm, overtime_min_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('دقائق الاستراحة المخصومة', 'Break Deduction (min)')}</label>
              <input
                type="number"
                min="0"
                value={shiftForm.break_minutes}
                onChange={(e) => setShiftForm({ ...shiftForm, break_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={shiftForm.is_overnight}
                onChange={(e) => setShiftForm({ ...shiftForm, is_overnight: e.target.checked })}
              />
              <span>{tr('وردية ليلية (تمتد لليوم التالي)', 'Overnight Shift (spans next day)')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={shiftForm.is_default}
                onChange={(e) => setShiftForm({ ...shiftForm, is_default: e.target.checked })}
              />
              <span>{tr('تعيين كوردية افتراضية للموظفين الجدد', 'Set as default shift for new employees')}</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShiftModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {tr('إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
            >
              {tr('حفظ الوردية', 'Save Shift')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
