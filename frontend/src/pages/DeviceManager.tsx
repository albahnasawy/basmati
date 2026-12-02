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
      name: prefill?.name || `جهاز فرع ${devices.length + 1}`,
      branch: `فرع ${devices.length + 1}`,
    });
    setDeviceModalOpen(true);
  };

  const handleOpenEditDevice = (dev: DeviceRecord) => {
    setDevForm({
      id: dev.id,
      name: dev.name,
      branch: dev.branch || 'الفرع الرئيسي',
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
        branch: devForm.branch.trim() || 'الفرع الرئيسي',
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
      showToast('تم حفظ بيانات الجهاز بنجاح', 'success');
      await loadDevices(true);
      selectDevice(saved);
      const updatedSettings = await api.getSettings();
      onSettingsUpdated(updatedSettings);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل حفظ الجهاز', 'error');
    }
  };

  const handleDeleteDevice = async (dev: DeviceRecord) => {
    if (!confirm(`هل تريد حذف الجهاز "${dev.name}"؟`)) return;
    try {
      await api.deleteDevice(dev.id);
      showToast('تم حذف الجهاز', 'success');
      await loadDevices(false);
      const updatedSettings = await api.getSettings();
      onSettingsUpdated(updatedSettings);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'لا يمكن حذف الجهاز', 'error');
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
      showToast(err instanceof Error ? err.message : 'تعذر السحب من الأجهزة', 'error');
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
        showToast(`تم العثور على ${res.devices.length} جهاز على الشبكة`, 'success');
      } else {
        showToast(`لم يُعثر على أجهزة مفتوحة على المنفذ ${port || 4370} في النطاق ${res.subnet}`, 'info');
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'فشل البحث في الشبكة', 'error');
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
      showToast(`تم الاتصال بنجاح بالجهاز ${info.device_name} (${conn.ip})`, 'success');
    } catch (err: unknown) {
      onDeviceStatusChange(false);
      showToast(err instanceof Error ? err.message : 'تعذر الاتصال بالجهاز', 'error');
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
      showToast(res.message || 'تم تنفيذ العملية بنجاح', 'success');
      if (refreshAfter) {
        onDataChanged();
        await loadDevices(true);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'حدث خطأ أثناء تنفيذ العملية', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const toggleLiveCapture = () => {
    if (liveActive) {
      sseRef.current?.close();
      sseRef.current = null;
      setLiveActive(false);
      showToast('تم إيقاف المراقبة الحية', 'info');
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
    showToast('بدأت المراقبة الحية للبصمات عبر الشبكة...', 'info');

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
          showToast(`خطأ في البث الحي: ${parsed.error}`, 'error');
        } catch {
          showToast('انقطع اتصال المراقبة الحية بالجهاز', 'error');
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
      showToast(err instanceof Error ? err.message : 'فشل قراءة ملف attlog.dat', 'error');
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
      showToast(err instanceof Error ? err.message : 'فشل استيراد ملف الموظفين', 'error');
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
              <span>أجهزة البصمة والفروع المسجلة ({devices.length})</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              يدعم النظام الربط بأكثر من جهاز بصمة ZKTeco في فروع أو أقسام مختلفة وسحبها جميعاً بضغطة واحدة.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePullAllDevices}
              disabled={busyAction !== null}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{busyAction === 'pull_all' ? 'جاري السحب من كل الأجهزة...' : 'سحب من جميع الأجهزة الآن'}</span>
            </button>
            <button
              onClick={() => handleOpenAddDevice()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة جهاز جديد</span>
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
                          افتراضي
                        </span>
                      )}
                      {!dev.is_active && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">
                          موقوف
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
                      title="تعديل"
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-white dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {devices.length > 1 && (
                      <button
                        onClick={() => handleDeleteDevice(dev)}
                        title="حذف"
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
                    {dev.last_sync ? `آخر سحب: ${dev.last_sync.slice(5, 16)}` : 'لم يُسحب بعد'}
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
                      مسحوب: {r.pulled} | جديد: {r.inserted}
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
              <span>البحث التلقائي وسحب البيانات عبر الواي فاي والشبكة المحلية (LAN)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              لا تحتاج لتوصيل كابل باللابتوب! يكفي أن يكون جهاز البصمة موصلاً بكابل إيثرنت في الراوتر، واللابتوب متصلاً بنفس شبكة الواي فاي الخاصة بالراوتر. اضغط بحث وسيكتشف التطبيق جميع أجهزة البصمة المتاحة على الشبكة.
            </p>
            {localIp && (
              <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                عنوان اللابتوب على الشبكة: <span className="tabular-nums">{localIp}</span> | النطاق المفحوص:{' '}
                <span className="tabular-nums">{scannedSubnet}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="نطاق مخصص مثل 192.168.1 (اختياري)"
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
              <span>{scanning ? 'جاري فحص الشبكة...' : 'بحث في الشبكة الآن'}</span>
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
                    حفظ كجهاز
                  </button>
                  <button
                    onClick={() => handleTestConnection(dev.ip)}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                  >
                    اتصال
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
            إعدادات الاتصال — {selectedDevice ? `${selectedDevice.name} (${selectedDevice.branch})` : 'جهاز البصمة'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                عنوان IP للجهاز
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
                المنفذ (Port)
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
                مفتاح الاتصال (Comm Key)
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
                البروتوكول
              </label>
              <select
                value={protocol}
                onChange={(e) => setProtocol(e.target.value as 'tcp' | 'udp')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="tcp">TCP (موصى به)</option>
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
            <span>تخطي اختبار Ping قبل الاتصال (موصى به على Windows وعبر الواي فاي)</span>
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => handleTestConnection()}
              disabled={busyAction !== null}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{busyAction === 'test' ? 'جاري الاختبار...' : 'حفظ واختبار الاتصال'}</span>
            </button>
          </div>
        </div>

        {/* Device Details & Capacity */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">معلومات وسعة الجهاز</h3>
          {deviceInfo ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400 block">اسم الجهاز</span>
                  <span className="font-bold text-slate-800 dark:text-white">{deviceInfo.device_name}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400 block">الرقم التسلسلي</span>
                  <span className="tabular-nums font-bold text-slate-800 dark:text-white">{deviceInfo.serial_number}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400 block">إصدار النظام</span>
                  <span className="tabular-nums font-bold text-slate-800 dark:text-white">{deviceInfo.firmware_version}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400 block">وقت الجهاز الحالي</span>
                  <span className="tabular-nums font-bold text-slate-800 dark:text-white" dir="ltr">
                    {deviceInfo.device_time || 'غير متاح'}
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {renderCapacityBar('سعة الموظفين', deviceInfo.users_count, deviceInfo.users_cap)}
                {renderCapacityBar('سعة البصمات', deviceInfo.fingers_count, deviceInfo.fingers_cap)}
                {renderCapacityBar('سعة سجلات الحضور', deviceInfo.records_count, deviceInfo.records_cap)}
              </div>
            </div>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-slate-400 text-sm gap-2">
              <HardDrive className="w-10 h-10 opacity-40" />
              <p>اضغط &quot;حفظ واختبار الاتصال&quot; لعرض حالة وسعة جهاز البصمة</p>
            </div>
          )}
        </div>
      </div>

      {/* Operations Grid */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          عمليات التحكم والمزامنة مع الجهاز المحدد ({ip})
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            onClick={() => runAction('pull_att', () => api.pullAttendance(currentConn()), true)}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Download className="w-5 h-5" />
            <span>{busyAction === 'pull_att' ? 'جاري السحب...' : 'سحب سجلات الحضور'}</span>
          </button>

          <button
            onClick={() => runAction('pull_users', () => api.pullUsers(currentConn()), true)}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Users className="w-5 h-5" />
            <span>{busyAction === 'pull_users' ? 'جاري السحب...' : 'سحب الموظفين والبصمات'}</span>
          </button>

          <button
            onClick={() => runAction('sync_time', () => api.syncDeviceTime(currentConn()))}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Clock className="w-5 h-5" />
            <span>مزامنة وقت الجهاز</span>
          </button>

          <button
            onClick={() => runAction('voice', () => api.testDeviceVoice(currentConn()))}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/40 dark:hover:bg-violet-950/70 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Volume2 className="w-5 h-5" />
            <span>اختبار الصوت</span>
          </button>

          <button
            onClick={() => runAction('restart', () => api.restartDevice(currentConn()))}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
            <span>إعادة تشغيل الجهاز</span>
          </button>

          <button
            onClick={() => setConfirmClearModal(true)}
            disabled={busyAction !== null}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold text-xs cursor-pointer transition-colors"
          >
            <Trash2 className="w-5 h-5" />
            <span>مسح سجلات الجهاز</span>
          </button>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={() => runAction('poweroff', () => api.poweroffDevice(currentConn()))}
            disabled={busyAction !== null}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
          >
            <Power className="w-3.5 h-3.5" />
            <span>إيقاف تشغيل الجهاز عن بُعد</span>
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
                <span>المراقبة الحية للبصمات (Real-Time)</span>
              </h3>
              <p className="text-xs text-slate-400">تظهر البصمة فور تسجيلها على الجهاز وتُحفظ تلقائياً</p>
            </div>
            <button
              onClick={toggleLiveCapture}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer ${
                liveActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {liveActive ? <Square className="w-3.5 h-3.5" /> : <Radio className="w-3.5 h-3.5" />}
              <span>{liveActive ? 'إيقاف البث' : 'بدء المراقبة الحية'}</span>
            </button>
          </div>

          <div className="h-52 overflow-y-auto rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-2">
            {liveEvents.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-16">
                {liveActive ? 'في انتظار تسجيل بصمة على الجهاز...' : 'اضغط "بدء المراقبة الحية" للاستماع لبصمات الموظفين لحظياً'}
              </p>
            ) : (
              liveEvents.map((ev, i) => (
                <div
                  key={`${ev.employee_code}-${ev.timestamp}-${i}`}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {ev.employee_name || `موظف ${ev.employee_code}`}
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
              <span>استيراد ملفات فلاشة USB الاحتياطية</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              في حال عدم توفر الشبكة، اسحب البيانات من الجهاز إلى فلاشة USB ثم ارفع الملفات هنا.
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
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">استيراد سجلات البصمة</span>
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
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">استيراد الموظفين</span>
              <span className="text-xs text-slate-400 tabular-nums">user.dat / CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Device Modal */}
      <Modal
        open={deviceModalOpen}
        onClose={() => setDeviceModalOpen(false)}
        title={devForm.id ? 'تعديل بيانات جهاز البصمة' : 'إضافة جهاز بصمة جديد'}
      >
        <form onSubmit={handleSaveDeviceModal} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">اسم الجهاز *</label>
              <input
                required
                type="text"
                value={devForm.name}
                onChange={(e) => setDevForm({ ...devForm, name: e.target.value })}
                placeholder="مثال: جهاز البوابة الرئيسية"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">الفرع / الموقع</label>
              <input
                type="text"
                value={devForm.branch}
                onChange={(e) => setDevForm({ ...devForm, branch: e.target.value })}
                placeholder="مثال: فرع القاهرة"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">الطراز / الموديل</label>
              <input
                type="text"
                value={devForm.model}
                onChange={(e) => setDevForm({ ...devForm, model: e.target.value })}
                placeholder="ZKTeco K14 / K40 / iClock"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">عنوان IP *</label>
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
              <label className="block text-xs font-semibold mb-1">المنفذ (Port)</label>
              <input
                type="number"
                value={devForm.port}
                onChange={(e) => setDevForm({ ...devForm, port: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">مفتاح الاتصال (Comm Key)</label>
              <input
                type="number"
                value={devForm.password}
                onChange={(e) => setDevForm({ ...devForm, password: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">البروتوكول</label>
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
              <span>تخطي اختبار Ping قبل الاتصال</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={devForm.is_active}
                onChange={(e) => setDevForm({ ...devForm, is_active: e.target.checked })}
              />
              <span>جهاز نشط (يُشمل عند السحب من جميع الأجهزة)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={devForm.is_default}
                onChange={(e) => setDevForm({ ...devForm, is_default: e.target.checked })}
              />
              <span>تعيين كجهاز افتراضي</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDeviceModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
            >
              حفظ الجهاز
            </button>
          </div>
        </form>
      </Modal>

      {/* Clear Confirmation Modal */}
      <Modal
        open={confirmClearModal}
        onClose={() => setConfirmClearModal(false)}
        title="تأكيد مسح سجلات الحضور من الجهاز"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              تحذير: سيؤدي هذا الإجراء إلى مسح جميع سجلات البصمة المخزنة في ذاكرة الجهاز ({ip}) نهائياً. تأكد من سحب السجلات إلى البرنامج أولاً!
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setConfirmClearModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              onClick={() => {
                setConfirmClearModal(false);
                runAction('clear', () => api.clearDeviceAttendance(currentConn()));
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
            >
              تأكيد المسح النهائي
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
