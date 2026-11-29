import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import type { AppSettings, PageId } from './types';
import { ToastProvider, useToast } from './components/Toast';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { TitleBar } from './components/TitleBar';
import { SplashIntro } from './components/SplashIntro';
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
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('theme') === 'dark');
  const [deviceConnected, setDeviceConnected] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [showIntro, setShowIntro] = useState(true);

  const triggerRefresh = () => setRefreshSignal((n) => n + 1);

  const loadSettings = () => {
    api
      .getSettings()
      .then((s) => setSettings(s))
      .catch(() => {
        // backend may still be starting
      });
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
  };

  const handleQuickSync = async () => {
    setSyncing(true);
    try {
      const res = await api.pullAttendance();
      setDeviceConnected(true);
      showToast(res.message, 'success');
      triggerRefresh();
    } catch (err: unknown) {
      setDeviceConnected(false);
      showToast(err instanceof Error ? err.message : 'تعذر السحب السريع من الجهاز', 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {showIntro && <SplashIntro onComplete={handleIntroComplete} />}
      <TitleBar companyName={settings.company_name} />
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
            />
          )}
          </main>
        </div>
      </div>
    </div>
  );
};

export function App() {
  return (
    <ToastProvider>
      <MainShell />
    </ToastProvider>
  );
}

export default App;
