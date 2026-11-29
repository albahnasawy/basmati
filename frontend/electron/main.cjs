const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn, execSync } = require('child_process');

let mainWindow = null;
let pythonProc = null;
let spawnedBackend = false;

const BACKEND_HEALTH_URL = 'http://127.0.0.1:8765/api/health';

function checkBackendHealth() {
  return new Promise((resolve) => {
    const req = http.get(BACKEND_HEALTH_URL, (res) => {
      resolve(res.statusCode === 200);
      res.resume();
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForBackend(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await checkBackendHealth()) return true;
    await new Promise((r) => setTimeout(r, 350));
  }
  return false;
}

async function ensureBackendRunning() {
  const alreadyRunning = await checkBackendHealth();
  if (alreadyRunning) return;

  if (app.isPackaged) {
    const backendExe = path.join(process.resourcesPath, 'backend', 'zk_backend.exe');
    if (!fs.existsSync(backendExe)) {
      console.error('Packaged backend not found at:', backendExe);
      return;
    }
    const dataDir = app.getPath('userData');
    pythonProc = spawn(backendExe, [], {
      cwd: path.dirname(backendExe),
      windowsHide: true,
      env: { ...process.env, ZK_DATA_DIR: dataDir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    spawnedBackend = true;
  } else {
    const projectRoot = path.resolve(__dirname, '..', '..');
    const venvPython = path.join(projectRoot, 'backend', '.venv', 'Scripts', 'python.exe');
    const pythonExec = fs.existsSync(venvPython) ? venvPython : 'python';
    const mainPy = path.join(projectRoot, 'backend', 'main.py');

    if (!fs.existsSync(mainPy)) {
      console.error('Backend main.py not found at:', mainPy);
      return;
    }

    pythonProc = spawn(pythonExec, [mainPy], {
      cwd: path.join(projectRoot, 'backend'),
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    spawnedBackend = true;
  }

  pythonProc.stdout?.on('data', (d) => console.log('[backend]', d.toString().trim()));
  pythonProc.stderr?.on('data', (d) => console.error('[backend]', d.toString().trim()));

  await waitForBackend(20000);
}

function stopBackend() {
  if (spawnedBackend && pythonProc && pythonProc.pid) {
    try {
      if (process.platform === 'win32') {
        execSync(`taskkill /pid ${pythonProc.pid} /T /F`, { stdio: 'ignore' });
      } else {
        pythonProc.kill('SIGTERM');
      }
    } catch (_) {
      // ignore already exited
    }
    pythonProc = null;
    spawnedBackend = false;
  }
}

function createWindow() {
  const iconPath = path.join(__dirname, 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 850,
    minWidth: 1100,
    minHeight: 700,
    title: 'بصمتي Pro — نظام إدارة الحضور والانصراف ZKTeco K14',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#0f172a',
    frame: false,
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window-maximized-changed', true);
  });
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window-maximized-changed', false);
  });

  const devUrl =
    process.env.VITE_DEV_SERVER_URL ||
    (process.argv.includes('--dev') ? 'http://localhost:5173' : null);
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Windows 11 custom titlebar IPC
ipcMain.handle('window-minimize', () => {
  mainWindow?.minimize();
});
ipcMain.handle('window-toggle-maximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
    return false;
  }
  mainWindow.maximize();
  return true;
});
ipcMain.handle('window-close', () => {
  mainWindow?.close();
});
ipcMain.handle('window-is-maximized', () => {
  return mainWindow ? mainWindow.isMaximized() : false;
});
ipcMain.handle('open-external', async (_event, url) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    await shell.openExternal(url);
  }
});

ipcMain.handle('export-pdf', async (_event, options = {}) => {
  if (!mainWindow) return { canceled: true };
  const filename = options.filename || 'report.pdf';
  const landscape = Boolean(options.landscape);

  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'حفظ التقرير كملف PDF',
    defaultPath: filename,
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
  });

  if (canceled || !filePath) {
    return { canceled: true };
  }

  const pdfBuffer = await mainWindow.webContents.printToPDF({
    printBackground: true,
    pageSize: 'A4',
    landscape,
    margins: {
      top: 0.4,
      bottom: 0.4,
      left: 0.4,
      right: 0.4,
    },
  });

  fs.writeFileSync(filePath, pdfBuffer);
  return { canceled: false, filePath };
});

app.whenReady().then(() => {
  createWindow();
  ensureBackendRunning().catch((err) => console.error('Backend launch error:', err));

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => {
  stopBackend();
});

app.on('window-all-closed', () => {
  stopBackend();
  if (process.platform !== 'darwin') app.quit();
});
