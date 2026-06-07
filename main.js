const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, globalShortcut } = require('electron');
const path = require('path');

let petWindow  = null;
let panelWindow = null;
let tray = null;

// ── uIOhook for global keyboard/mouse detection ──────────────
// npm install uiohook-napi
let uIOhook = null;
try {
  uIOhook = require('uiohook-napi');
} catch (e) {
  console.log('[main] uiohook-napi not found — typing detection limited to Electron window');
}

function createPetWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  petWindow = new BrowserWindow({
    width, height, x: 0, y: 0,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    type: 'toolbar',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  petWindow.setIgnoreMouseEvents(true, { forward: true });
  petWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Always on top across all workspaces
  petWindow.setAlwaysOnTop(true, 'screen-saver');
  petWindow.setVisibleOnAllWorkspaces(true);
}

function createPanelWindow() {
  const { width } = screen.getPrimaryDisplay().workAreaSize;

  panelWindow = new BrowserWindow({
    width: 220, height: 430,
    x: width - 240, y: 20,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  panelWindow.loadFile(path.join(__dirname, 'src', 'panel.html'));
}

// ── Global hook setup ────────────────────────────────────────
function setupGlobalHooks() {
  if (!uIOhook) return;

  let typingThrottle = null;
  let mouseSpeedSamples = [];
  let lastMousePos = { x: 0, y: 0 };

  uIOhook.uIOhook.on('keydown', (e) => {
    // Ignore pure modifiers
    const modifiers = [29, 42, 54, 56, 57, 3613, 3640, 3675, 3676, 58];
    if (modifiers.includes(e.keycode)) return;

    if (petWindow && !petWindow.isDestroyed()) {
      petWindow.webContents.send('global-keydown', { keycode: e.keycode });
    }

    clearTimeout(typingThrottle);
    typingThrottle = setTimeout(() => {
      if (petWindow && !petWindow.isDestroyed()) {
        petWindow.webContents.send('global-typing-stop');
      }
    }, 1500);
  });

  uIOhook.uIOhook.on('mousemove', (e) => {
    const dx = e.x - lastMousePos.x;
    const dy = e.y - lastMousePos.y;
    const speed = Math.hypot(dx, dy);
    lastMousePos = { x: e.x, y: e.y };

    mouseSpeedSamples.push(speed);
    if (mouseSpeedSamples.length > 10) mouseSpeedSamples.shift();

    const avgSpeed = mouseSpeedSamples.reduce((a, b) => a + b, 0) / mouseSpeedSamples.length;

    if (petWindow && !petWindow.isDestroyed()) {
      petWindow.webContents.send('global-mouse-speed', { speed: avgSpeed, x: e.x, y: e.y });
    }
  });

  uIOhook.uIOhook.on('mouseclick', () => {
    if (petWindow && !petWindow.isDestroyed()) {
      petWindow.webContents.send('global-click');
    }
  });

  uIOhook.uIOhook.start();
}

// ── IPC ──────────────────────────────────────────────────────
function setupIPC() {
  ipcMain.on('set-ignore-mouse', (_e, ignore) => {
    if (petWindow && !petWindow.isDestroyed()) {
      petWindow.setIgnoreMouseEvents(ignore, { forward: true });
    }
  });

  ipcMain.on('state-update', (_e, state) => {
    if (panelWindow && !panelWindow.isDestroyed()) {
      panelWindow.webContents.send('state-update', state);
    }
  });

  ipcMain.on('pet-action', (_e, action) => {
    if (petWindow && !petWindow.isDestroyed()) {
      petWindow.webContents.send('pet-action', action);
    }
  });

  ipcMain.on('toggle-panel', () => {
    if (!panelWindow) return;
    panelWindow.isVisible() ? panelWindow.hide() : panelWindow.show();
  });

  ipcMain.on('pet-moved', (_e, pos) => {
    // persist position here if desired
  });
}

function createTray() {
   const { nativeImage } = require('electron');
  const icon = nativeImage.createFromDataURL(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAA7AAAAOwBeShxvQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAABQSURBVFiF7c4xCgAgDENR7+LFPLiHEReCGP8HaCYlQlPh9F4C6W26O3P3iIjoJLNvQvYCmAEzQKADAAAAgA+gJ8kREe2oqkn+VlU+MzO7AAAA//8A5BMIqkH3gwAAAABJRU5ErkJggg=='
  );
  tray = new Tray(icon);
  const menu = Menu.buildFromTemplate([
    { label: 'Show/Hide Panel', click: () => panelWindow?.isVisible() ? panelWindow.hide() : panelWindow?.show() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);
  tray.setToolTip('Emotional Pet — bebo~');
  tray.setContextMenu(menu);
  tray.on('click', () => panelWindow?.isVisible() ? panelWindow.hide() : panelWindow?.show());
}

app.whenReady().then(() => {
  createPetWindow();
  createPanelWindow();
  createTray();
  setupIPC();
  setupGlobalHooks();

    globalShortcut.register('CommandOrControl+Shift+B', () => {
    if (!panelWindow || panelWindow.isDestroyed()) return;
    if (panelWindow.isVisible()) {
      panelWindow.hide();
    } else {
      panelWindow.show();
      panelWindow.focus();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createPetWindow();
  });
});

app.on('will-quit', () => {
  if (uIOhook) {
    try { uIOhook.uIOhook.stop(); } catch (_) {}
  }
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});