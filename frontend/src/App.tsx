import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import type { AppSettings, PageId, UpdateCheckResult } from './types';
import { I18nProvider, useI18n } from './i18n';
import { ToastProvider, useToast } from './components/Toast';
import { Modal } from './components/Modal';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { TitleBar } from './components/TitleBar';
import { SplashIntro } from './components/SplashIntro';
import { LoginScreen } from './components/LoginScreen';
import { Dashboard } from './pages/Dashboard';
import { DeviceManager } from './pages/DeviceManager';
import { Employees } from './pages/Employees';
import { Shifts } from './pages/Shifts';
import { Attendance } from './pages/Attendance';
import { Leaves } from './pages/Leaves';
import { Payroll } from './pages/Payroll';
import { Reports } from './pages/Reports';
import { UserGuide } from './pages/UserGuide';
import { Settings } from './pages/Settings';

const defaultSettings: AppSettings = {
  company_name: 'شركتي لإدارة الأعمال',
  company_address: '',
  currency: 'ج.م',
  device_ip: '192.168.1.201',
  device_port: 4370,
  device_password: 0,
  device_protocol: 'tcp',
  ommit_ping: true,
  weekend_days: [4, 5],
  overtime_multiplier: 1.5,
  absence_deduction_days: 1.0,
  work_days_per_month: 30,
};

const MainShell: React.FC = () => {
  const { showToast } = useToast();
  const { tr } = useI18n();
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('theme') === 'dark');
  const [deviceConnected, setDeviceConnected] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [showIntro, setShowIntro] = useState(true);
  const [authenticatedUser, setAuthenticatedUser] = useState<string | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);

  const triggerRefresh = () => setRefreshSignal((n) => n + 1);

  const loadSettings = () => {
    api
      .getSettings()
      .then((s) => setSettings(s))
      .catch(() => {
        // backend may still be starting
      });
  };

  const checkUpdatesSilently = () => {
    api
      .checkForUpdate()
      .then((res) => {
        setUpdateInfo(res);
        if (res.has_update) {
          showToast(res.message, 'info');
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    loadSettings();
  }, []);

  const handleIntroComplete = () => {
    setShowIntro(false);
    loadSettings();
    triggerRefresh();
    checkUpdatesSilently();
  };

  const handleQuickSync = async () => {
    setSyncing(true);
    try {
      const res = await api.pullAllAttendance();
      setDeviceConnected(true);
      showToast(res.message, 'success');
      triggerRefresh();
    } catch (err: unknown) {
      setDeviceConnected(false);
      showToast(err instanceof Error ? err.message : tr('تعذر السحب السريع من الأجهزة', 'Quick sync failed'), 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleLoginSuccess = (username: string, isDefaultPassword: boolean) => {
    setAuthenticatedUser(username);
    loadSettings();
    triggerRefresh();
    if (isDefaultPassword) {
      showToast(
        tr(
          'مرحباً بك! يُنصح بتغيير كلمة المرور الافتراضية من الإعدادات',
          'Welcome! We recommend changing the default password in Settings'
        ),
        'info'
      );
    }
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {showIntro && <SplashIntro onComplete={handleIntroComplete} />}
      <TitleBar companyName={settings.company_name} />
      {!authenticatedUser ? (
        <LoginScreen
          companyName={settings.company_name}
          onLoginSuccess={handleLoginSuccess}
        />
      ) : (
      <div className="flex-1 min-h-0 flex">
        <Sidebar
          activePage={activePage}
          onSelect={setActivePage}
          companyName={settings.company_name}
        />

        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <Header
            activePage={activePage}
            darkMode={darkMode}
            onToggleDark={() => setDarkMode((d) => !d)}
            deviceIp={settings.device_ip}
            deviceConnected={deviceConnected}
            onQuickSync={handleQuickSync}
            syncing={syncing}
            updateInfo={updateInfo}
            onOpenUpdateModal={() => setUpdateModalOpen(true)}
            username={authenticatedUser}
            onLogout={() => setAuthenticatedUser(null)}
          />

          <main className="flex-1 p-6 overflow-y-auto">
          {activePage === 'dashboard' && (
            <Dashboard
              onNavigate={setActivePage}
              refreshSignal={refreshSignal}
              onQuickSync={handleQuickSync}
              syncing={syncing}
            />
          )}
          {activePage === 'device' && (
            <DeviceManager
              settings={settings}
              onSettingsUpdated={setSettings}
              onDeviceStatusChange={setDeviceConnected}
              onDataChanged={triggerRefresh}
            />
          )}
          {activePage === 'employees' && (
            <Employees
              settings={settings}
              refreshSignal={refreshSignal}
              onDataChanged={triggerRefresh}
            />
          )}
          {activePage === 'shifts' && <Shifts onDataChanged={triggerRefresh} />}
          {activePage === 'attendance' && (
            <Attendance refreshSignal={refreshSignal} onDataChanged={triggerRefresh} />
          )}
          {activePage === 'leaves' && (
            <Leaves refreshSignal={refreshSignal} onDataChanged={triggerRefresh} />
          )}
          {activePage === 'payroll' && (
            <Payroll settings={settings} refreshSignal={refreshSignal} />
          )}
          {activePage === 'reports' && (
            <Reports settings={settings} refreshSignal={refreshSignal} />
          )}
          {activePage === 'guide' && <UserGuide onNavigate={setActivePage} />}
          {activePage === 'settings' && (
            <Settings
              settings={settings}
              onSettingsUpdated={setSettings}
              onDataChanged={triggerRefresh}
              updateInfo={updateInfo}
              onUpdateChecked={setUpdateInfo}
            />
          )}
          </main>
        </div>
      </div>
      )}

      {/* Remote Update Modal */}
      <Modal
        open={updateModalOpen && Boolean(updateInfo)}
        onClose={() => setUpdateModalOpen(false)}
        title={
          updateInfo?.has_update
            ? tr(`يتوفر تحديث جديد (v${updateInfo.latest_version})`, `New Update Available (v${updateInfo.latest_version})`)
            : tr('حالة التحديثات', 'Update Status')
        }
      >
        {updateInfo && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 space-y-1 text-xs">
              <p>
                {tr('الإصدار الحالي:', 'Current Version:')} <strong className="tabular-nums">v{updateInfo.current_version}</strong> |{' '}
                {tr('أحدث إصدار:', 'Latest Version:')}{' '}
                <strong className="tabular-nums text-teal-700 dark:text-teal-300">v{updateInfo.latest_version}</strong>
              </p>
              {updateInfo.release_name && <p className="font-bold text-slate-900 dark:text-white">{updateInfo.release_name}</p>}
            </div>
            {updateInfo.release_notes && (
              <pre className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
                {updateInfo.release_notes}
              </pre>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setUpdateModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
              >
                {tr('إغلاق', 'Close')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const u = updateInfo.download_url;
                  if (window.electronAPI?.openExternal) {
                    window.electronAPI.openExternal(u);
                  } else {
                    window.open(u, '_blank', 'noopener,noreferrer');
                  }
                }}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
              >
                {tr('تحميل التحديث الآن', 'Download Update Now')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <MainShell />
      </ToastProvider>
    </I18nProvider>
  );
}

export default App;
