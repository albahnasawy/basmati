import type {
  AppSettings,
  AttendanceSummary,
  AuthStatus,
  DailyAttendanceRecord,
  DashboardData,
  DeviceInfo,
  DeviceRecord,
  DiscoverResponse,
  Employee,
  Holiday,
  LeaveRequest,
  MonthlyEmployeeSummary,
  PayrollResponse,
  PullAllResponse,
  RawLog,
  Shift,
  UpdateCheckResult,
} from '../types';

export const API_BASE = 'http://127.0.0.1:8765/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let msg = `خطأ في الخادم (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) msg = data.detail;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string }>('/health'),

  // Settings
  getSettings: () => request<AppSettings>('/settings'),
  updateSettings: (payload: AppSettings) =>
    request<AppSettings>('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  loadDemoData: () => request<{ ok: boolean; message: string }>('/settings/demo-data', { method: 'POST' }),
  clearAllData: () => request<{ ok: boolean; message: string }>('/settings/clear-data', { method: 'POST' }),
  getBackupUrl: () => `${API_BASE}/settings/backup`,
  getDbInfo: () => request<{ db_path: string; size_bytes: number }>('/settings/db-info'),
  checkForUpdate: () => request<UpdateCheckResult>('/settings/check-update'),
  restoreDbBackup: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${API_BASE}/settings/restore`, { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.detail || 'فشل استعادة قاعدة البيانات');
    return data as { ok: boolean; message: string };
  },

  // Device
  getDevices: () => request<{ devices: DeviceRecord[] }>('/device/list'),
  saveDevice: (payload: Partial<DeviceRecord> & { name: string; ip: string }) =>
    request<DeviceRecord>('/device/save', { method: 'POST', body: JSON.stringify(payload) }),
  deleteDevice: (id: number) =>
    request<{ ok: boolean; message: string }>(`/device/${id}`, { method: 'DELETE' }),
  pullAllAttendance: () =>
    request<PullAllResponse>('/device/pull-all-attendance', { method: 'POST' }),
  discoverDevices: (payload?: { subnet?: string; port?: number }) =>
    request<DiscoverResponse>('/device/discover', {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }),
  testDevice: (conn?: Partial<{ ip: string; port: number; password: number; protocol: string; ommit_ping: boolean }>) =>
    request<DeviceInfo>('/device/test', { method: 'POST', body: JSON.stringify(conn || {}) }),
  syncDeviceTime: (conn?: object) =>
    request<{ ok: boolean; synced_time: string; message: string }>('/device/sync-time', {
      method: 'POST',
      body: JSON.stringify(conn || {}),
    }),
  restartDevice: (conn?: object) =>
    request<{ ok: boolean; message: string }>('/device/restart', {
      method: 'POST',
      body: JSON.stringify(conn || {}),
    }),
  poweroffDevice: (conn?: object) =>
    request<{ ok: boolean; message: string }>('/device/poweroff', {
      method: 'POST',
      body: JSON.stringify(conn || {}),
    }),
  testDeviceVoice: (conn?: object) =>
    request<{ ok: boolean; message: string }>('/device/test-voice', {
      method: 'POST',
      body: JSON.stringify(conn || {}),
    }),
  clearDeviceAttendance: (conn?: object) =>
    request<{ ok: boolean; message: string }>('/device/clear-attendance', {
      method: 'POST',
      body: JSON.stringify(conn || {}),
    }),
  pullUsers: (conn?: object) =>
    request<{ ok: boolean; total_pulled: number; inserted: number; updated: number; message: string }>(
      '/device/pull-users',
      { method: 'POST', body: JSON.stringify(conn || {}) }
    ),
  pullAttendance: (conn?: object) =>
    request<{
      ok: boolean;
      total_pulled: number;
      inserted: number;
      skipped_duplicates: number;
      auto_created_employees: number;
      message: string;
    }>('/device/pull-attendance', { method: 'POST', body: JSON.stringify(conn || {}) }),

  importAttlogFile: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${API_BASE}/device/import-attlog`, { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.detail || 'فشل استيراد ملف البصمات');
    return data as { ok: boolean; parsed: number; inserted: number; skipped_duplicates: number; message: string };
  },

  importUsersFile: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${API_BASE}/device/import-users`, { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.detail || 'فشل استيراد ملف الموظفين');
    return data as { ok: boolean; parsed: number; inserted: number; updated: number; message: string };
  },

  // Employees
  getEmployees: (params?: { search?: string; department?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.department) qs.set('department', params.department);
    if (params?.status) qs.set('status', params.status);
    return request<{ employees: Employee[]; departments: string[] }>(`/employees?${qs.toString()}`);
  },
  createEmployee: (payload: Partial<Employee>) =>
    request<Employee>('/employees', { method: 'POST', body: JSON.stringify(payload) }),
  updateEmployee: (id: number, payload: Partial<Employee>) =>
    request<Employee>(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteEmployee: (id: number, deleteFromDevice = false) =>
    request<{ ok: boolean; message: string }>(
      `/employees/${id}?delete_from_device=${deleteFromDevice}`,
      { method: 'DELETE' }
    ),
  pushEmployeeToDevice: (id: number, deviceId?: number) => {
    const qs = deviceId ? `?device_id=${deviceId}` : '';
    return request<{ ok: boolean; device_uid: number; message: string }>(
      `/employees/${id}/push-to-device${qs}`,
      { method: 'POST' }
    );
  },
  getEmployeesTemplateUrl: () => `${API_BASE}/employees/excel-template`,
  importEmployeesExcel: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${API_BASE}/employees/import-excel`, { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.detail || 'فشل استيراد ملف Excel للموظفين');
    return data as { ok: boolean; parsed: number; inserted: number; updated: number; message: string };
  },
  pushAllEmployeesToDevice: (removeOthers = false, deviceId?: number) =>
    request<{ ok: boolean; pushed: number; removed: number; message: string }>(
      '/employees/push-all-to-device',
      { method: 'POST', body: JSON.stringify({ remove_others: removeOthers, device_id: deviceId ?? null }) }
    ),

  // Shifts & Holidays
  getShifts: () => request<{ shifts: Shift[]; holidays: Holiday[] }>('/shifts'),
  createShift: (payload: Partial<Shift>) =>
    request<Shift>('/shifts', { method: 'POST', body: JSON.stringify(payload) }),
  updateShift: (id: number, payload: Partial<Shift>) =>
    request<Shift>(`/shifts/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteShift: (id: number) => request<{ ok: boolean }>(`/shifts/${id}`, { method: 'DELETE' }),
  createHoliday: (payload: { name: string; date: string }) =>
    request<Holiday>('/shifts/holidays', { method: 'POST', body: JSON.stringify(payload) }),
  deleteHoliday: (id: number) =>
    request<{ ok: boolean }>(`/shifts/holidays/${id}`, { method: 'DELETE' }),

  // Attendance
  getDashboard: () => request<DashboardData>('/attendance/dashboard'),
  getDailyAttendance: (params: {
    start_date: string;
    end_date?: string;
    employee_id?: number;
    department?: string;
  }) => {
    const qs = new URLSearchParams({ start_date: params.start_date });
    if (params.end_date) qs.set('end_date', params.end_date);
    if (params.employee_id) qs.set('employee_id', String(params.employee_id));
    if (params.department) qs.set('department', params.department);
    return request<{ records: DailyAttendanceRecord[]; summary: AttendanceSummary }>(
      `/attendance/daily?${qs.toString()}`
    );
  },
  getMonthlyAttendance: (params: { year: number; month: number; department?: string }) => {
    const qs = new URLSearchParams({ year: String(params.year), month: String(params.month) });
    if (params.department) qs.set('department', params.department);
    return request<{
      year: number;
      month: number;
      start_date: string;
      end_date: string;
      employees: MonthlyEmployeeSummary[];
      summary: AttendanceSummary;
    }>(`/attendance/monthly?${qs.toString()}`);
  },
  getRawLogs: (params?: { start_date?: string; end_date?: string; search?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.start_date) qs.set('start_date', params.start_date);
    if (params?.end_date) qs.set('end_date', params.end_date);
    if (params?.search) qs.set('search', params.search);
    if (params?.limit) qs.set('limit', String(params.limit));
    return request<{ logs: RawLog[] }>(`/attendance/logs?${qs.toString()}`);
  },
  addManualPunch: (payload: { employee_code: string; timestamp: string; punch_type: number; note?: string }) =>
    request<{ ok: boolean; message: string }>('/attendance/manual', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteRawLog: (id: number) =>
    request<{ ok: boolean }>(`/attendance/logs/${id}`, { method: 'DELETE' }),

  // Leaves
  getLeaves: (params?: { employee_id?: number; status?: string; leave_type?: string }) => {
    const qs = new URLSearchParams();
    if (params?.employee_id) qs.set('employee_id', String(params.employee_id));
    if (params?.status) qs.set('status', params.status);
    if (params?.leave_type) qs.set('leave_type', params.leave_type);
    return request<{ leaves: LeaveRequest[] }>(`/leaves?${qs.toString()}`);
  },
  createLeave: (payload: {
    employee_id: number;
    leave_type: string;
    start_date: string;
    end_date: string;
    hours: number;
    is_paid: boolean;
    status: string;
    reason: string;
  }) => request<LeaveRequest>('/leaves', { method: 'POST', body: JSON.stringify(payload) }),
  updateLeaveStatus: (id: number, status: 'approved' | 'pending' | 'rejected') =>
    request<{ ok: boolean }>(`/leaves/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteLeave: (id: number) => request<{ ok: boolean }>(`/leaves/${id}`, { method: 'DELETE' }),

  // Payroll
  getPayroll: (params: { year: number; month: number; department?: string }) => {
    const qs = new URLSearchParams({ year: String(params.year), month: String(params.month) });
    if (params.department) qs.set('department', params.department);
    return request<PayrollResponse>(`/payroll?${qs.toString()}`);
  },
  savePayrollAdjustment: (payload: {
    employee_id: number;
    year: number;
    month: number;
    bonus: number;
    deduction: number;
    note: string;
  }) =>
    request<{ ok: boolean; message: string }>('/payroll/adjustment', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Auth
  getAuthStatus: () => request<AuthStatus>('/auth/status'),
  login: (username: string, password: string) =>
    request<{ ok: boolean; username: string; role: string; is_default_password: boolean }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ username, password }) }
    ),
  changePassword: (payload: { username?: string; current_password: string; new_password: string }) =>
    request<{ ok: boolean; username: string; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Excel download URL
  getExcelExportUrl: (params: {
    report_type: 'daily' | 'monthly' | 'payroll' | 'raw_logs' | 'employees';
    start_date?: string;
    end_date?: string;
    year?: number;
    month?: number;
    employee_id?: number;
    department?: string;
  }) => {
    const qs = new URLSearchParams({ report_type: params.report_type });
    if (params.start_date) qs.set('start_date', params.start_date);
    if (params.end_date) qs.set('end_date', params.end_date);
    if (params.year) qs.set('year', String(params.year));
    if (params.month) qs.set('month', String(params.month));
    if (params.employee_id) qs.set('employee_id', String(params.employee_id));
    if (params.department && params.department !== 'الكل') qs.set('department', params.department);
    return `${API_BASE}/reports/export/excel?${qs.toString()}`;
  },
};

export async function exportReportPDF(filename: string, landscape = false): Promise<boolean> {
  if (window.electronAPI?.exportPDF) {
    const res = await window.electronAPI.exportPDF({ filename, landscape });
    return !res.canceled;
  }
  window.print();
  return true;
}

export function formatMinutesToHHMM(minutes: number, lang: 'ar' | 'en' = 'ar'): string {
  const m = Math.max(0, Math.round(minutes || 0));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return lang === 'en' ? `${h}h ${rem}m` : `${h}س ${rem}د`;
}

export function formatNum(value: number | string | null | undefined, maxDecimals = 2): string {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: maxDecimals,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatArabicDate(d: Date = new Date(), lang: 'ar' | 'en' = 'ar'): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ar-EG-u-nu-latn', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}

export function formatArabicDateTime(d: Date = new Date(), lang: 'ar' | 'en' = 'ar'): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ar-EG-u-nu-latn', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(d);
}

export const LEAVE_TYPE_LABELS: Record<string, string> = {
  annual: 'إجازة سنوية',
  sick: 'إجازة مرضية',
  casual: 'إجازة عارضة',
  unpaid: 'إجازة بدون أجر',
  late_permission: 'إذن تأخير',
  early_permission: 'إذن انصراف مبكر',
  business_trip: 'مأمورية عمل',
};

export const LEAVE_TYPE_LABELS_EN: Record<string, string> = {
  annual: 'Annual Leave',
  sick: 'Sick Leave',
  casual: 'Casual Leave',
  unpaid: 'Unpaid Leave',
  late_permission: 'Late Arrival Permission',
  early_permission: 'Early Leave Permission',
  business_trip: 'Business Trip',
};
