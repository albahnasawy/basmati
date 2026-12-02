import React, { useEffect, useState } from 'react';
import {
  Users,
  UserCheck,
  Clock,
  UserX,
  RefreshCw,
  UserPlus,
  Cpu,
  AlertTriangle,
  Fingerprint,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api/client';
import type { DashboardData, PageId } from '../types';
import { StatCard } from '../components/StatCard';
import { useToast } from '../components/Toast';
import { useI18n } from '../i18n';

interface DashboardProps {
  onNavigate: (page: PageId) => void;
  refreshSignal: number;
  onQuickSync: () => void;
  syncing: boolean;
}

const PIE_COLORS = ['#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  refreshSignal,
  onQuickSync,
  syncing,
}) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const { tr } = useI18n();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : tr('تعذر تحميل بيانات لوحة التحكم', 'Failed to load dashboard data'),
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [refreshSignal]);

  const todaySummary = data?.today_summary;
  const totalPresentToday = (todaySummary?.present || 0) + (todaySummary?.late || 0) + (todaySummary?.incomplete || 0);

  const pieData = [
    { name: tr('حاضر في الموعد', 'On Time'), value: todaySummary?.present || 0, color: '#10b981' },
    { name: tr('متأخر', 'Late'), value: todaySummary?.late || 0, color: '#f59e0b' },
    { name: tr('غائب', 'Absent'), value: todaySummary?.absent || 0, color: '#f43f5e' },
    { name: tr('بصمة ناقصة', 'Incomplete'), value: todaySummary?.incomplete || 0, color: '#8b5cf6' },
  ].filter((d) => d.value > 0);

  const trendData = (data?.week_trend || []).map((item) => ({
    ...item,
    label: item.date.slice(5),
  }));

  return (
    <div className="space-y-6">
      {/* Empty state banner */}
      {!loading && data && data.total_employees === 0 && (
        <div className="rounded-2xl bg-gradient-to-l from-teal-600 to-emerald-700 text-white p-6 shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-extrabold">
              {tr('مرحباً بك في نظام بصمتي Pro لأجهزة البصمة ZKTeco', 'Welcome to Basmati Pro for ZKTeco Biometric Devices')}
            </h3>
            <p className="text-sm text-teal-100">
              {tr(
                'لا توجد بيانات موظفين حالياً. ابدأ بالاتصال بأجهزة البصمة لسحب الموظفين والسجلات، أو أضف موظفيك عبر ملف Excel.',
                'No employees yet. Connect to your biometric devices to sync users & logs, or import employees via Excel.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate('device')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-teal-800 font-bold text-sm hover:bg-teal-50 transition-colors cursor-pointer"
            >
              <Cpu className="w-4 h-4" />
              <span>{tr('إدارة أجهزة البصمة', 'Manage Biometric Devices')}</span>
            </button>
            <button
              onClick={() => onNavigate('employees')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-900/50 hover:bg-teal-900/70 border border-white/25 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{tr('إضافة الموظفين / استيراد Excel', 'Add Employees / Import Excel')}</span>
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title={tr('إجمالي الموظفين النشطين', 'Total Active Employees')}
          value={data?.total_employees ?? '—'}
          subtitle={tr(`إجمالي السجلات: ${data?.total_logs ?? 0}`, `Total Logs: ${data?.total_logs ?? 0}`)}
          icon={Users}
          color="blue"
        />
        <StatCard
          title={tr('الحضور اليوم', 'Present Today')}
          value={totalPresentToday}
          subtitle={tr(
            `في الموعد: ${todaySummary?.present ?? 0} | ناقصة: ${todaySummary?.incomplete ?? 0}`,
            `On Time: ${todaySummary?.present ?? 0} | Incomplete: ${todaySummary?.incomplete ?? 0}`
          )}
          icon={UserCheck}
          color="emerald"
        />
        <StatCard
          title={tr('المتأخرون اليوم', 'Late Today')}
          value={todaySummary?.late ?? 0}
          subtitle={tr(
            `إجمالي دقائق التأخير: ${todaySummary?.total_late_minutes ?? 0} د`,
            `Total Late Minutes: ${todaySummary?.total_late_minutes ?? 0} min`
          )}
          icon={Clock}
          color="amber"
        />
        <StatCard
          title={tr('الغائبون اليوم', 'Absent Today')}
          value={todaySummary?.absent ?? 0}
          subtitle={tr(
            `إجازات ومأموريات: ${todaySummary?.leaves ?? 0}`,
            `Leaves & Trips: ${todaySummary?.leaves ?? 0}`
          )}
          icon={UserX}
          color="rose"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {tr('اتجاه الحضور خلال آخر 7 أيام', 'Attendance Trend (Last 7 Days)')}
              </h3>
              <p className="text-xs text-slate-400">
                {tr('مقارنة يومية بين الحضور والتأخير والغياب', 'Daily comparison of present, late, and absent')}
              </p>
            </div>
            <button
              onClick={onQuickSync}
              disabled={syncing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{tr('تحديث من الجهاز', 'Sync from Devices')}</span>
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="present" name={tr('حاضر', 'Present')} fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="late" name={tr('متأخر', 'Late')} fill="#f59e0b" radius={[6, 6, 0, 0]} />
                <Bar dataKey="absent" name={tr('غائب', 'Absent')} fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-2">
            {[
              { label: tr('حاضر', 'Present'), color: '#10b981' },
              { label: tr('متأخر', 'Late'), color: '#f59e0b' },
              { label: tr('غائب', 'Absent'), color: '#f43f5e' },
            ].map((item) => (
              <div
                key={item.label}
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {tr('توزيع حالات اليوم', "Today's Status Breakdown")}
          </h3>
          <p className="text-xs text-slate-400 mb-2">{data?.today || ''}</p>
          <div className="flex-1 flex flex-col justify-center">
            {pieData.length > 0 ? (
              <>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={4}
                      >
                        {pieData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color || PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-2">
                  {pieData.map((entry) => (
                    <div
                      key={entry.name}
                      className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span>
                        {entry.name} ({entry.value})
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center text-slate-400 text-sm space-y-2">
                <AlertTriangle className="w-8 h-8 mx-auto opacity-40" />
                <p>{tr('لا توجد حالات مسجلة لليوم حتى الآن', 'No attendance records for today yet')}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Punches Feed */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Fingerprint className="w-5 h-5 text-teal-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {tr('أحدث حركات البصمة المسحوبة', 'Latest Synced Punches')}
            </h3>
          </div>
          <button
            onClick={() => onNavigate('attendance')}
            className="text-xs font-bold text-teal-600 hover:text-teal-700 cursor-pointer"
          >
            {tr('عرض السجل الكامل ←', 'View Full Log →')}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                <th className="py-2.5 px-3">{tr('الكود', 'Code')}</th>
                <th className="py-2.5 px-3">{tr('اسم الموظف', 'Employee Name')}</th>
                <th className="py-2.5 px-3">{tr('القسم', 'Department')}</th>
                <th className="py-2.5 px-3">{tr('التوقيت', 'Timestamp')}</th>
                <th className="py-2.5 px-3">{tr('المصدر', 'Source')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.recent_punches || []).map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-2.5 px-3 tabular-nums text-xs">{log.employee_code}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200">
                    {log.employee_name}
                  </td>
                  <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{log.department}</td>
                  <td className="py-2.5 px-3 tabular-nums text-xs text-slate-600 dark:text-slate-300" dir="ltr">
                    {log.timestamp}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                      {log.source === 'usb'
                        ? tr('ملف USB', 'USB File')
                        : log.source === 'manual'
                          ? tr('يدوي', 'Manual')
                          : log.source === 'live'
                            ? `${tr('مباشر', 'Live')}${log.device_name ? ` — ${log.device_name}` : ''}`
                            : log.device_name || tr('جهاز بصمة', 'Biometric Device')}
                    </span>
                  </td>
                </tr>
              ))}
              {(!data || data.recent_punches.length === 0) && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 text-sm">
                    {tr('لا توجد بصمات مسجلة بعد', 'No punches recorded yet')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
