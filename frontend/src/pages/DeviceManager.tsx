import React, { useEffect, useRef, useState } from 'react';
import {
  Wifi,
  Search,
  CheckCircle2,
  Download,
  Users,
  Clock,
  Volume2,
  RotateCcw,
  Power,
  Trash2,
  Radio,
  Square,
  Upload,
  HardDrive,
  AlertTriangle,
  Plus,
  Edit3,
  Cpu,
  Layers,
} from 'lucide-react';
import { API_BASE, api } from '../api/client';
import type {
  AppSettings,
  DeviceInfo,
  DeviceRecord,
  DiscoveredDevice,
  PullAllResponse,
} from '../types';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { useI18n } from '../i18n';

interface DeviceManagerProps {
  settings: AppSettings;
  onSettingsUpdated: (s: AppSettings) => void;
  onDeviceStatusChange: (connected: boolean) => void;
  onDataChanged: () => void;
}

interface LiveEventItem {
  employee_code: string;
  employee_name?: string;
  department?: string;
  timestamp: string;
  verify_mode: number;
  punch_type: number;
}

const emptyDeviceForm = {
  id: undefined as number | undefined,
  name: '',
  branch: 'الفرع الرئيسي',
  model: 'ZKTeco',
  ip: '192.168.1.201',
  port: '4370',
  password: '0',
  protocol: 'tcp' as 'tcp' | 'udp',
  ommit_ping: true,
  is_active: true,
  is_default: false,
};

export const DeviceManager: React.FC<DeviceManagerProps> = ({
  settings,
  onSettingsUpdated,
  onDeviceStatusChange,
  onDataChanged,
}) => {
  const { showToast } = useToast();
  const { tr } = useI18n();

  // Multi-device list & selected device
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | null>(null);
  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [devForm, setDevForm] = useState(emptyDeviceForm);
  const [pullAllRes, setPullAllRes] = useState<PullAllResponse | null>(null);

  // Active connection form
  const [ip, setIp] = useState(settings.device_ip);
  const [port, setPort] = useState(String(settings.device_port));
  const [password, setPassword] = useState(String(settings.device_password));
  const [protocol, setProtocol] = useState<'tcp' | 'udp'>(settings.device_protocol);
  const [ommitPing, setOmmitPing] = useState(settings.ommit_ping);

  // Discovery state (Wi-Fi / LAN)
  const [scanning, setScanning] = useState(false);
  const [subnetInput, setSubnetInput] = useState('');
  const [localIp, setLocalIp] = useState<string>('');
  const [scannedSubnet, setScannedSubnet] = useState<string>('');
  const [discovered, setDiscovered] = useState<DiscoveredDevice[]>([]);

  // Device status & busy states
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [confirmClearModal, setConfirmClearModal] = useState(false);

  // Live capture SSE
  const [liveActive, setLiveActive] = useState(false);
  const [liveEvents, setLiveEvents] = useState<LiveEventItem[]>([]);
  const sseRef = useRef<EventSource | null>(null);

  // USB upload refs
  const attlogInputRef = useRef<HTMLInputElement | null>(null);
  const usersInputRef = useRef<HTMLInputElement | null>(null);

  const selectDevice = (dev: DeviceRecord) => {
    setSelectedDeviceId(dev.id);
    setIp(dev.ip);
    setPort(String(dev.port));
    setPassword(String(dev.password));
    setProtocol(dev.protocol);
    setOmmitPing(Boolean(dev.ommit_ping));
    setDeviceInfo(null);
  };

  const loadDevices = async (keepSelection = true) => {
    try {
      const res = await api.getDevices();
      setDevices(res.devices);
      if (res.devices.length > 0) {
        const current = keepSelection
          ? res.devices.find((d) => d.id === selectedDeviceId) || res.devices[0]
          : res.devices[0];
        selectDevice(current);
      }
    } catch {
      // ignore if backend still starting
    }
  };

  useEffect(() => {
    loadDevices(false);
    return () => {
      if (sseRef.current) {
        sseRef.current.close();
      }
    };
  }, []);

  const currentConn = (overrideIp?: string) => ({
    device_id: selectedDeviceId ?? undefined,
    ip: (overrideIp ?? ip).trim(),
    port: Number(port) || 4370,
    password: Number(password) || 0,
    protocol,
    ommit_ping: ommitPing,
  });

  const saveConnToSelectedDevice = async (targetIp?: string) => {
    const activeDev = devices.find((d) => d.id === selectedDeviceId);
    if (activeDev) {
      await api.saveDevice({
        id: activeDev.id,
        name: activeDev.name,
        branch: activeDev.branch,
        model: activeDev.model,
        ip: (targetIp ?? ip).trim(),
        port: Number(port) || 4370,
        password: Number(password) || 0,
        protocol,
        ommit_ping: ommitPing,
        is_active: Boolean(activeDev.is_active),
        is_default: Boolean(activeDev.is_default),
      });
      await loadDevices(true);
    }
    const updatedSettings = await api.getSettings();
    onSettingsUpdated(updatedSettings);
  };

  const handleOpenAddDevice = (prefill?: { ip?: string; port?: number; name?: string }) => {
    setDevForm({
      ...emptyDeviceForm,
      ip: prefill?.ip || '192.168.1.202',
      port: String(prefill?.port || 4370),
      name: prefill?.name || tr(`جهاز فرع ${devices.length + 1}`, `Branch Device ${devices.length + 1}`),
      branch: tr(`فرع ${devices.length + 1}`, `Branch ${devices.length + 1}`),
    });
    setDeviceModalOpen(true);
  };

  const handleOpenEditDevice = (dev: DeviceRecord) => {
    setDevForm({
      id: dev.id,
      name: dev.name,
      branch: dev.branch || tr('الفرع الرئيسي', 'Main Branch'),
      model: dev.model || 'ZKTeco',
      ip: dev.ip,
      port: String(dev.port),
      password: String(dev.password),
      protocol: dev.protocol,
      ommit_ping: Boolean(dev.ommit_ping),
      is_active: Boolean(dev.is_active),
      is_default: Boolean(dev.is_default),
    });
    setDeviceModalOpen(true);
  };

  const handleSaveDeviceModal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const saved = await api.saveDevice({
        id: devForm.id,
        name: devForm.name.trim(),
        branch: devForm.branch.trim() || tr('الفرع الرئيسي', 'Main Branch'),
        model: devForm.model.trim() || 'ZKTeco',
        ip: devForm.ip.trim(),
        port: Number(devForm.port) || 4370,
        password: Number(devForm.password) || 0,
        protocol: devForm.protocol,
        ommit_ping: devForm.ommit_ping,
        is_active: devForm.is_active,
        is_default: devForm.is_default,
      });
      setDeviceModalOpen(false);
      showToast(tr('تم حفظ بيانات الجهاز بنجاح', 'Device saved successfully'), 'success');
      await loadDevices(true);
      selectDevice(saved);
      const updatedSettings = await api.getSettings();
      onSettingsUpdated(updatedSettings);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل حفظ الجهاز', 'Failed to save device'), 'error');
    }
  };

  const handleDeleteDevice = async (dev: DeviceRecord) => {
    if (!confirm(tr(`هل تريد حذف الجهاز "${dev.name}"؟`, `Delete device "${dev.name}"?`))) return;
    try {
      await api.deleteDevice(dev.id);
      showToast(tr('تم حذف الجهاز', 'Device deleted'), 'success');
      await loadDevices(false);
      const updatedSettings = await api.getSettings();
      onSettingsUpdated(updatedSettings);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('لا يمكن حذف الجهاز', 'Cannot delete device'), 'error');
    }
  };

  const handlePullAllDevices = async () => {
    setBusyAction('pull_all');
    setPullAllRes(null);
    try {
      const res = await api.pullAllAttendance();
      setPullAllRes(res);
      onDeviceStatusChange(true);
      showToast(res.message, 'success');
      onDataChanged();
      await loadDevices(true);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('تعذر السحب من الأجهزة', 'Failed to sync devices'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDiscover = async () => {
    setScanning(true);
    try {
      const res = await api.discoverDevices({
        subnet: subnetInput.trim() || undefined,
        port: Number(port) || 4370,
      });
      setLocalIp(res.local_ip);
      setScannedSubnet(res.subnet);
      setDiscovered(res.devices);
      if (res.devices.length > 0) {
        showToast(
          tr(`تم العثور على ${res.devices.length} جهاز على الشبكة`, `Found ${res.devices.length} device(s) on network`),
          'success'
        );
      } else {
        showToast(
          tr(
            `لم يُعثر على أجهزة مفتوحة على المنفذ ${port || 4370} في النطاق ${res.subnet}`,
            `No devices found on port ${port || 4370} in ${res.subnet}`
          ),
          'info'
        );
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل البحث في الشبكة', 'Network discovery failed'), 'error');
    } finally {
      setScanning(false);
    }
  };

  const handleTestConnection = async (overrideIp?: string) => {
    const conn = currentConn(overrideIp);
    setBusyAction('test');
    try {
      if (overrideIp) setIp(overrideIp);
      await saveConnToSelectedDevice(conn.ip);
      const info = await api.testDevice(conn);
      setDeviceInfo(info);
      onDeviceStatusChange(true);
      showToast(
        tr(`تم الاتصال بنجاح بالجهاز ${info.device_name} (${conn.ip})`, `Connected to ${info.device_name} (${conn.ip})`),
        'success'
      );
    } catch (err: unknown) {
      onDeviceStatusChange(false);
      showToast(err instanceof Error ? err.message : tr('تعذر الاتصال بالجهاز', 'Device connection failed'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const runAction = async (
    key: string,
    fn: () => Promise<{ message?: string; synced_time?: string }>,
    refreshAfter = false
  ) => {
    setBusyAction(key);
    try {
      await saveConnToSelectedDevice();
      const res = await fn();
      showToast(res.message || tr('تم تنفيذ العملية بنجاح', 'Operation completed successfully'), 'success');
      if (refreshAfter) {
        onDataChanged();
        await loadDevices(true);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('حدث خطأ أثناء تنفيذ العملية', 'Operation failed'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const toggleLiveCapture = () => {
    if (liveActive) {
      sseRef.current?.close();
      sseRef.current = null;
      setLiveActive(false);
      showToast(tr('تم إيقاف المراقبة الحية', 'Live monitor stopped'), 'info');
      return;
    }

    const qs = new URLSearchParams({
      ip: ip.trim(),
      port: String(Number(port) || 4370),
      password: String(Number(password) || 0),
      protocol,
      ommit_ping: String(ommitPing),
    });
    if (selectedDeviceId) qs.set('device_id', String(selectedDeviceId));
    const es = new EventSource(`${API_BASE}/device/live?${qs.toString()}`);
    sseRef.current = es;
    setLiveActive(true);
    showToast(tr('بدأت المراقبة الحية للبصمات عبر الشبكة...', 'Live fingerprint monitor started...'), 'info');

    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed.connected || parsed.heartbeat) return;
        setLiveEvents((prev) => [parsed, ...prev].slice(0, 50));
        onDataChanged();
      } catch {
        // ignore parse errors
      }
    };

    es.addEventListener('error', (ev: Event) => {
      const msgEvent = ev as MessageEvent;
      if (msgEvent.data) {
        try {
          const parsed = JSON.parse(msgEvent.data);
          showToast(tr(`خطأ في البث الحي: ${parsed.error}`, `Live stream error: ${parsed.error}`), 'error');
        } catch {
          showToast(tr('انقطع اتصال المراقبة الحية بالجهاز', 'Live monitor connection lost'), 'error');
        }
      }
      es.close();
      sseRef.current = null;
      setLiveActive(false);
    });
  };

  const handleUploadAttlog = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyAction('usb_attlog');
    try {
      const res = await api.importAttlogFile(file);
      showToast(res.message, 'success');
      onDataChanged();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل قراءة ملف attlog.dat', 'Failed to import attlog.dat'), 'error');
    } finally {
      setBusyAction(null);
      e.target.value = '';
    }
  };

  const handleUploadUsers = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyAction('usb_users');
    try {
      const res = await api.importUsersFile(file);
      showToast(res.message, 'success');
      onDataChanged();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : tr('فشل استيراد ملف الموظفين', 'Failed to import users file'), 'error');
    } finally {
      setBusyAction(null);
      e.target.value = '';
    }
  };

  const renderCapacityBar = (label: string, count: number, cap: number) => {
    const pct = cap > 0 ? Math.min(100, Math.round((count / cap) * 100)) : 0;
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-slate-600 dark:text-slate-300">{label}</span>
          <span className="tabular-nums text-slate-500">
            {count} / {cap || '—'} ({pct}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div className="h-full bg-teal-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  };

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId);

  return (
    <div className="space-y-6">
      {/* Multi-Device / Branches Registry */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-teal-600" />
              <span>{tr(`أجهزة البصمة والفروع المسجلة (${devices.length})`, `Registered Devices & Branches (${devices.length})`)}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'يدعم النظام الربط بأكثر من جهاز بصمة ZKTeco في فروع أو أقسام مختلفة وسحبها جميعاً بضغطة واحدة.',
                'Supports connecting multiple ZKTeco devices across branches/departments and syncing all with one click.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePullAllDevices}
              disabled={busyAction !== null}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {busyAction === 'pull_all'
                  ? tr('جاري السحب من كل الأجهزة...', 'Syncing all devices...')
                  : tr('سحب من جميع الأجهزة الآن', 'Pull All Devices Now')}
              </span>
            </button>
            <button
              onClick={() => handleOpenAddDevice()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{tr('إضافة جهاز جديد', 'Add New Device')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {devices.map((dev) => {
            const isSelected = dev.id === selectedDeviceId;
            return (
              <div
                key={dev.id}
                onClick={() => selectDevice(dev)}
                className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2.5 ${
                  isSelected
                    ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/20 ring-2 ring-teal-500/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-teal-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Cpu className="w-4 h-4 text-teal-600 shrink-0" />
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                        {dev.name}
                      </h4>
                      {Boolean(dev.is_default) && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                          {tr('افتراضي', 'Default')}
                        </span>
                      )}
                      {!dev.is_active && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">
                          {tr('موقوف', 'Disabled')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {dev.branch} · {dev.model}
                    </p>
                  </div>
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => handleOpenEditDevice(dev)}
                      title={tr('تعديل', 'Edit')}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-white dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {devices.length > 1 && (
                      <button
                        onClick={() => handleDeleteDevice(dev)}
                        title={tr('حذف', 'Delete')}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                  <span className="tabular-nums font-bold text-slate-700 dark:text-slate-200" dir="ltr">
                    {dev.ip}:{dev.port} ({dev.protocol.toUpperCase()})
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {dev.last_sync
                      ? tr(`آخر سحب: ${dev.last_sync.slice(5, 16)}`, `Last: ${dev.last_sync.slice(5, 16)}`)
                      : tr('لم يُسحب بعد', 'Never synced')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Multi-Device Pull Summary */}
        {pullAllRes && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
            <p className="font-bold text-slate-800 dark:text-white">{pullAllRes.message}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {pullAllRes.results.map((r) => (
                <div
                  key={r.device_id}
                  className={`px-3 py-2 rounded-lg border ${
                    r.ok
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300'
                      : 'bg-rose-50/70 border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-300'
                  }`}
                >
                  <div className="font-bold">{r.name}</div>
                  {r.ok ? (
                    <div className="tabular-nums">
                      {tr(`مسحوب: ${r.pulled} | جديد: ${r.inserted}`, `Pulled: ${r.pulled} | New: ${r.inserted}`)}
                    </div>
                  ) : (
                    <div className="truncate">{r.error}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Wi-Fi / LAN Auto Discovery Banner */}
      <div className="rounded-2xl bg-gradient-to-l from-sky-50 to-teal-50 dark:from-slate-900 dark:to-slate-900 border border-teal-200 dark:border-teal-900/60 p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-extrabold text-base">
              <Wifi className="w-5 h-5" />
              <span>
                {tr(
                  'البحث التلقائي وسحب البيانات عبر الواي فاي والشبكة المحلية (LAN)',
                  'Auto Discovery & Sync over Wi-Fi / Local Network (LAN)'
                )}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {tr(
                'لا تحتاج لتوصيل كابل باللابتوب! يكفي أن يكون جهاز البصمة موصلاً بكابل إيثرنت في الراوتر، واللابتوب متصلاً بنفس شبكة الواي فاي الخاصة بالراوتر. اضغط بحث وسيكتشف التطبيق جميع أجهزة البصمة المتاحة على الشبكة.',
                'No direct cable to your PC needed! Connect the biometric device to your router via Ethernet and join the same Wi-Fi/LAN. Click Scan to discover all available ZKTeco devices.'
              )}
            </p>
            {localIp && (
              <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                {tr('عنوان اللابتوب على الشبكة:', 'PC Network IP:')}{' '}
                <span className="tabular-nums">{localIp}</span> | {tr('النطاق المفحوص:', 'Scanned Subnet:')}{' '}
                <span className="tabular-nums">{scannedSubnet}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder={tr('نطاق مخصص مثل 192.168.1 (اختياري)', 'Custom subnet e.g. 192.168.1 (optional)')}
              value={subnetInput}
              onChange={(e) => setSubnetInput(e.target.value)}
              dir="ltr"
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs w-56 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              onClick={handleDiscover}
              disabled={scanning}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Search className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
              <span>{scanning ? tr('جاري فحص الشبكة...', 'Scanning Network...') : tr('بحث في الشبكة الآن', 'Scan Network Now')}</span>
            </button>
          </div>
        </div>

        {discovered.length > 0 && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {discovered.map((dev) => (
              <div
                key={dev.ip}
                className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-teal-200 dark:border-slate-700 shadow-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-bold text-sm text-slate-900 dark:text-white">{dev.ip}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 tabular-nums">
                      {dev.latency_ms} ms
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {dev.device_name} — {dev.serial_number}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleOpenAddDevice({ ip: dev.ip, port: dev.port, name: dev.device_name })}
                    className="px-2.5 py-1.5 rounded-lg border border-teal-600 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-xs font-bold cursor-pointer"
                  >
                    {tr('حفظ كجهاز', 'Save Device')}
                  </button>
                  <button
                    onClick={() => handleTestConnection(dev.ip)}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                  >
                    {tr('اتصال', 'Connect')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Connection Settings + Device Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {tr('إعدادات الاتصال —', 'Connection Settings —')}{' '}
            {selectedDevice ? `${selectedDevice.name} (${selectedDevice.branch})` : tr('جهاز البصمة', 'Biometric Device')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr('عنوان IP للجهاز', 'Device IP Address')}
              </label>
              <input
                type="text"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr('المنفذ (Port)', 'Port')}
              </label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr('مفتاح الاتصال (Comm Key)', 'Comm Key')}
              </label>
              <input
                type="number"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr('البروتوكول', 'Protocol')}
              </label>
              <select
                value={protocol}
                onChange={(e) => setProtocol(e.target.value as 'tcp' | 'udp')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="tcp">{tr('TCP (موصى به)', 'TCP (Recommended)')}</option>
                <option value="udp">UDP</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={ommitPing}
              onChange={(e) => setOmmitPing(e.target.checked)}
              className="rounded text-teal-600"
            />
            <span>
              {tr(
                'تخطي اختبار Ping قبل الاتصال (موصى به على Windows وعبر الواي فاي)',
                'Skip Ping check before connecting (Recommended on Windows & Wi-Fi)'
              )}
            </span>
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => handleTestConnection()}
              disabled={busyAction !== null}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{busyAction === 'test' ? tr('جاري الاختبار...', 'Testing...') : tr('حفظ واختبار الاتصال', 'Save & Test Connection')}</span>
            </button>
          </div>
        </div>

        {/* Device Details & Capacity */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {tr('معلومات وسعة الجهاز', 'Device Info & Capacity')}
          </h3>
          {deviceInfo ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400 block">{tr('اسم الجهاز', 'Device Name')}</span>
                  <span className="font-bold text-slate-800 dark:text-white">{deviceInfo.device_name}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400 block">{tr('الرقم التسلسلي', 'Serial Number')}</span>
                  <span className="tabular-nums font-bold text-slate-800 dark:text-white">{deviceInfo.serial_number}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400 block">{tr('إصدار النظام', 'Firmware')}</span>
                  <span className="tabular-nums font-bold text-slate-800 dark:text-white">{deviceInfo.firmware_version}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400 block">{tr('وقت الجهاز الحالي', 'Device Time')}</span>
                  <span className="tabular-nums font-bold text-slate-800 dark:text-white" dir="ltr">
                    {deviceInfo.device_time || tr('غير متاح', 'N/A')}
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {renderCapacityBar(tr('سعة الموظفين', 'Users Capacity'), deviceInfo.users_count, deviceInfo.users_cap)}
                {renderCapacityBar(tr('سعة البصمات', 'Fingerprints Capacity'), deviceInfo.fingers_count, deviceInfo.fingers_cap)}
                {renderCapacityBar(tr('سعة سجلات الحضور', 'Logs Capacity'), deviceInfo.records_count, deviceInfo.records_cap)}
              </div>
            </div>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-slate-400 text-sm gap-2 text-center">
              <HardDrive className="w-10 h-10 opacity-40" />
              <p>{tr('اضغط "حفظ واختبار الاتصال" لعرض حالة وسعة جهاز البصمة', 'Click "Save & Test Connection" to view device status & capacity')}</p>
            </div>
          )}
        </div>
      </div>

      {/* Operations Grid */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          {tr(`عمليات التحكم والمزامنة مع الجهاز المحدد (${ip})`, `Control & Sync Operations (${ip})`)}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            onClick={() => runAction('pull_att', () => api.pullAttendance(currentConn()), true)}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Download className="w-5 h-5" />
            <span>{busyAction === 'pull_att' ? tr('جاري السحب...', 'Pulling...') : tr('سحب سجلات الحضور', 'Pull Attendance Logs')}</span>
          </button>

          <button
            onClick={() => runAction('pull_users', () => api.pullUsers(currentConn()), true)}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Users className="w-5 h-5" />
            <span>{busyAction === 'pull_users' ? tr('جاري السحب...', 'Pulling...') : tr('سحب الموظفين والبصمات', 'Pull Users & Fingers')}</span>
          </button>

          <button
            onClick={() => runAction('sync_time', () => api.syncDeviceTime(currentConn()))}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Clock className="w-5 h-5" />
            <span>{tr('مزامنة وقت الجهاز', 'Sync Device Time')}</span>
          </button>

          <button
            onClick={() => runAction('voice', () => api.testDeviceVoice(currentConn()))}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/40 dark:hover:bg-violet-950/70 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Volume2 className="w-5 h-5" />
            <span>{tr('اختبار الصوت', 'Test Voice')}</span>
          </button>

          <button
            onClick={() => runAction('restart', () => api.restartDevice(currentConn()))}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
            <span>{tr('إعادة تشغيل الجهاز', 'Restart Device')}</span>
          </button>

          <button
            onClick={() => setConfirmClearModal(true)}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Trash2 className="w-5 h-5" />
            <span>{tr('مسح سجلات الجهاز', 'Clear Device Logs')}</span>
          </button>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={() => runAction('poweroff', () => api.poweroffDevice(currentConn()))}
            disabled={busyAction !== null}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
          >
            <Power className="w-3.5 h-3.5" />
            <span>{tr('إيقاف تشغيل الجهاز عن بُعد', 'Power Off Device Remotely')}</span>
          </button>
        </div>
      </div>

      {/* Live Monitor + USB Fallback */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Radio className={`w-4 h-4 ${liveActive ? 'text-emerald-500 animate-pulse' : 'text-slate-400'}`} />
                <span>{tr('المراقبة الحية للبصمات (Real-Time)', 'Real-Time Live Monitor')}</span>
              </h3>
              <p className="text-xs text-slate-400">
                {tr('تظهر البصمة فور تسجيلها على الجهاز وتُحفظ تلقائياً', 'Punches appear instantly and save automatically')}
              </p>
            </div>
            <button
              onClick={toggleLiveCapture}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer ${
                liveActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {liveActive ? <Square className="w-3.5 h-3.5" /> : <Radio className="w-3.5 h-3.5" />}
              <span>{liveActive ? tr('إيقاف البث', 'Stop Stream') : tr('بدء المراقبة الحية', 'Start Live Monitor')}</span>
            </button>
          </div>

          <div className="h-52 overflow-y-auto rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-2">
            {liveEvents.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-16">
                {liveActive
                  ? tr('في انتظار تسجيل بصمة على الجهاز...', 'Waiting for a punch on the device...')
                  : tr('اضغط "بدء المراقبة الحية" للاستماع لبصمات الموظفين لحظياً', 'Click "Start Live Monitor" to listen for punches in real time')}
              </p>
            ) : (
              liveEvents.map((ev, i) => (
                <div
                  key={`${ev.employee_code}-${ev.timestamp}-${i}`}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {ev.employee_name || tr(`موظف ${ev.employee_code}`, `Employee ${ev.employee_code}`)}
                    </span>
                    <span className="mx-2 text-slate-400 tabular-nums">#{ev.employee_code}</span>
                  </div>
                  <span className="tabular-nums text-teal-600" dir="ltr">
                    {ev.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* USB .dat Import */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-teal-600" />
              <span>{tr('استيراد ملفات فلاشة USB الاحتياطية', 'Import USB Flash Backup Files')}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'في حال عدم توفر الشبكة، اسحب البيانات من الجهاز إلى فلاشة USB ثم ارفع الملفات هنا.',
                'If network is unavailable, export data from the device to a USB drive and upload here.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <input
              ref={attlogInputRef}
              type="file"
              accept=".dat,.txt,.log"
              onChange={handleUploadAttlog}
              className="hidden"
            />
            <button
              onClick={() => attlogInputRef.current?.click()}
              disabled={busyAction !== null}
              className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/20 transition-colors cursor-pointer"
            >
              <Upload className="w-6 h-6 text-teal-600" />
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {tr('استيراد سجلات البصمة', 'Import Attendance Logs')}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">attlog.dat / .txt</span>
            </button>

            <input
              ref={usersInputRef}
              type="file"
              accept=".dat,.csv,.tsv,.txt"
              onChange={handleUploadUsers}
              className="hidden"
            />
            <button
              onClick={() => usersInputRef.current?.click()}
              disabled={busyAction !== null}
              className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors cursor-pointer"
            >
              <Users className="w-6 h-6 text-blue-600" />
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {tr('استيراد الموظفين', 'Import Users')}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">user.dat / CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Device Modal */}
      <Modal
        open={deviceModalOpen}
        onClose={() => setDeviceModalOpen(false)}
        title={devForm.id ? tr('تعديل بيانات جهاز البصمة', 'Edit Biometric Device') : tr('إضافة جهاز بصمة جديد', 'Add New Biometric Device')}
      >
        <form onSubmit={handleSaveDeviceModal} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('اسم الجهاز *', 'Device Name *')}</label>
              <input
                required
                type="text"
                value={devForm.name}
                onChange={(e) => setDevForm({ ...devForm, name: e.target.value })}
                placeholder={tr('مثال: جهاز البوابة الرئيسية', 'e.g. Main Gate Device')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('الفرع / الموقع', 'Branch / Location')}</label>
              <input
                type="text"
                value={devForm.branch}
                onChange={(e) => setDevForm({ ...devForm, branch: e.target.value })}
                placeholder={tr('مثال: فرع القاهرة', 'e.g. Cairo Branch')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('الطراز / الموديل', 'Device Model')}</label>
              <input
                type="text"
                value={devForm.model}
                onChange={(e) => setDevForm({ ...devForm, model: e.target.value })}
                placeholder="ZKTeco K14 / K40 / iClock"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('عنوان IP *', 'IP Address *')}</label>
              <input
                required
                type="text"
                value={devForm.ip}
                onChange={(e) => setDevForm({ ...devForm, ip: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('المنفذ (Port)', 'Port')}</label>
              <input
                type="number"
                value={devForm.port}
                onChange={(e) => setDevForm({ ...devForm, port: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('مفتاح الاتصال (Comm Key)', 'Comm Key')}</label>
              <input
                type="number"
                value={devForm.password}
                onChange={(e) => setDevForm({ ...devForm, password: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{tr('البروتوكول', 'Protocol')}</label>
              <select
                value={devForm.protocol}
                onChange={(e) => setDevForm({ ...devForm, protocol: e.target.value as 'tcp' | 'udp' })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="tcp">TCP</option>
                <option value="udp">UDP</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2 text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={devForm.ommit_ping}
                onChange={(e) => setDevForm({ ...devForm, ommit_ping: e.target.checked })}
              />
              <span>{tr('تخطي اختبار Ping قبل الاتصال', 'Skip Ping check before connecting')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={devForm.is_active}
                onChange={(e) => setDevForm({ ...devForm, is_active: e.target.checked })}
              />
              <span>{tr('جهاز نشط (يُشمل عند السحب من جميع الأجهزة)', 'Active device (included in Pull All)')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={devForm.is_default}
                onChange={(e) => setDevForm({ ...devForm, is_default: e.target.checked })}
              />
              <span>{tr('تعيين كجهاز افتراضي', 'Set as default device')}</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDeviceModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {tr('إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
            >
              {tr('حفظ الجهاز', 'Save Device')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Clear Confirmation Modal */}
      <Modal
        open={confirmClearModal}
        onClose={() => setConfirmClearModal(false)}
        title={tr('تأكيد مسح سجلات الحضور من الجهاز', 'Confirm Clear Device Attendance Logs')}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              {tr(
                `تحذير: سيؤدي هذا الإجراء إلى مسح جميع سجلات البصمة المخزنة في ذاكرة الجهاز (${ip}) نهائياً. تأكد من سحب السجلات إلى البرنامج أولاً!`,
                `Warning: This will permanently erase all attendance logs stored in device (${ip}) memory. Pull logs to the app first!`
              )}
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setConfirmClearModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {tr('إلغاء', 'Cancel')}
            </button>
            <button
              onClick={() => {
                setConfirmClearModal(false);
                runAction('clear', () => api.clearDeviceAttendance(currentConn()));
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
            >
              {tr('تأكيد المسح النهائي', 'Confirm Permanent Clear')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
