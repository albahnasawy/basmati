export type PageId =
  | 'dashboard'
  | 'device'
  | 'employees'
  | 'shifts'
  | 'attendance'
  | 'leaves'
  | 'payroll'
  | 'reports'
  | 'guide'
  | 'settings';

export type AppLanguage = 'ar' | 'en';

export interface AppSettings {
  company_name: string;
  company_address: string;
  currency: string;
  app_language?: AppLanguage;
  device_ip: string;
  device_port: number;
  device_password: number;
  device_protocol: 'tcp' | 'udp';
  ommit_ping: boolean;
  weekend_days: number[];
  overtime_multiplier: number;
  absence_deduction_days: number;
  work_days_per_month: number;
}

export interface DiscoveredDevice {
  ip: string;
  port: number;
  latency_ms: number;
  device_name: string;
  serial_number: string;
  verified: boolean;
}

export interface DiscoverResponse {
  local_ip: string;
  subnet: string;
  prefix: string;
  devices: DiscoveredDevice[];
}

export interface DeviceRecord {
  id: number;
  name: string;
  branch: string;
  model: string;
  ip: string;
  port: number;
  password: number;
  protocol: 'tcp' | 'udp';
  ommit_ping: number | boolean;
  is_active: number | boolean;
  is_default: number | boolean;
  last_sync: string;
  created_at: string;
}

export interface PullAllResponse {
  ok: boolean;
  total_devices: number;
  succeeded: number;
  failed: number;
  total_pulled: number;
  inserted: number;
  results: {
    device_id: number;
    name: string;
    ip: string;
    ok: boolean;
    pulled: number;
    inserted: number;
    error: string | null;
  }[];
  message: string;
}

export interface DeviceInfo {
  connected: boolean;
  ip: string;
  port: number;
  protocol: string;
  serial_number: string;
  firmware_version: string;
  platform: string;
  device_name: string;
  mac: string;
  device_time: string | null;
  users_count: number;
  users_cap: number;
  fingers_count: number;
  fingers_cap: number;
  records_count: number;
  records_cap: number;
}

export interface Shift {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  grace_minutes: number;
  early_leave_grace: number;
  overtime_min_minutes: number;
  break_minutes: number;
  is_overnight: number | boolean;
  is_default: number | boolean;
}

export interface Holiday {
  id: number;
  name: string;
  date: string;
}

export interface Employee {
  id: number;
  employee_code: string;
  device_uid: number | null;
  name: string;
  department: string;
  job_title: string;
  phone: string;
  card_number: string;
  privilege: number;
  fingerprint_count: number;
  shift_id: number | null;
  shift_name?: string | null;
  base_salary: number;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface DailyAttendanceRecord {
  date: string;
  employee_id: number;
  employee_code: string;
  employee_name: string;
  department: string;
  shift_name: string;
  scheduled_minutes: number;
  check_in: string | null;
  check_out: string | null;
  punch_count: number;
  late_minutes: number;
  early_leave_minutes: number;
  work_minutes: number;
  overtime_minutes: number;
  status: string;
  note: string;
}

export interface AttendanceSummary {
  total_records: number;
  present: number;
  late: number;
  absent: number;
  incomplete: number;
  leaves: number;
  holidays_weekends: number;
  total_work_minutes: number;
  total_late_minutes: number;
  total_overtime_minutes: number;
}

export interface RawLog {
  id: number;
  employee_code: string;
  employee_name: string;
  department: string;
  timestamp: string;
  punch_type: number;
  verify_mode: number;
  source: string;
  device_ip: string;
  device_name?: string;
  note: string;
}

export interface MonthlyEmployeeSummary {
  employee_id: number;
  employee_code: string;
  employee_name: string;
  department: string;
  job_title: string;
  shift_name: string;
  base_salary: number;
  present_days: number;
  late_days: number;
  absent_days: number;
  incomplete_days: number;
  paid_leave_days: number;
  unpaid_leave_days: number;
  business_trip_days: number;
  weekend_holiday_days: number;
  total_work_minutes: number;
  total_late_minutes: number;
  total_early_leave_minutes: number;
  total_overtime_minutes: number;
  total_work_hours: number;
  total_overtime_hours: number;
}

export interface LeaveRequest {
  id: number;
  employee_id: number;
  employee_code: string;
  employee_name: string;
  department: string;
  leave_type:
    | 'annual'
    | 'sick'
    | 'casual'
    | 'unpaid'
    | 'late_permission'
    | 'early_permission'
    | 'business_trip';
  start_date: string;
  end_date: string;
  hours: number;
  is_paid: number;
  status: 'approved' | 'pending' | 'rejected';
  reason: string;
  created_at: string;
}

export interface PayrollRow {
  employee_id: number;
  employee_code: string;
  employee_name: string;
  department: string;
  job_title: string;
  base_salary: number;
  daily_rate: number;
  hourly_rate: number;
  present_days: number;
  absent_days: number;
  unpaid_leave_days: number;
  total_late_minutes: number;
  total_early_leave_minutes: number;
  total_overtime_minutes: number;
  absence_deduction: number;
  unpaid_leave_deduction: number;
  late_deduction: number;
  early_leave_deduction: number;
  overtime_pay: number;
  bonus: number;
  manual_deduction: number;
  total_deductions: number;
  net_salary: number;
  note: string;
}

export interface PayrollResponse {
  year: number;
  month: number;
  currency: string;
  settings: {
    work_days_per_month: number;
    overtime_multiplier: number;
    absence_deduction_days: number;
  };
  rows: PayrollRow[];
  totals: {
    total_base_salary: number;
    total_overtime_pay: number;
    total_bonus: number;
    total_deductions: number;
    total_net_salary: number;
  };
}

export interface DashboardData {
  today: string;
  total_employees: number;
  total_logs: number;
  today_summary: AttendanceSummary;
  week_trend: {
    date: string;
    present: number;
    late: number;
    absent: number;
    incomplete: number;
  }[];
  recent_punches: RawLog[];
}

export interface UpdateCheckResult {
  current_version: string;
  latest_version: string;
  has_update: boolean;
  status: 'update_available' | 'up_to_date' | 'unavailable' | 'offline';
  release_name: string;
  release_notes: string;
  download_url: string;
  checked_at: string;
  message: string;
}

export interface AuthStatus {
  username: string;
  role: string;
  is_default_password: boolean;
  updated_at?: string;
}

declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean;
      exportPDF: (options: {
        filename?: string;
        landscape?: boolean;
      }) => Promise<{ canceled: boolean; filePath?: string }>;
      minimizeWindow?: () => Promise<void>;
      toggleMaximizeWindow?: () => Promise<boolean>;
      closeWindow?: () => Promise<void>;
      isWindowMaximized?: () => Promise<boolean>;
      openExternal?: (url: string) => Promise<void>;
      onMaximizedChange?: (cb: (val: boolean) => void) => () => void;
    };
  }
}
