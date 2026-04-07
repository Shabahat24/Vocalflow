const { app, BrowserWindow, ipcMain, globalShortcut } = require('electron');
const path = require('path');
const config = require('../config');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 450,
    height: 650,
    show: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();

  const shortcut = 'CommandOrControl+Alt+Q';

  const registered = globalShortcut.register(shortcut, () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;

    mainWindow.webContents.send('hotkey-down');

    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('hotkey-up');
      }
    }, 6000);
  });

  console.log('Shortcut registered:', registered, `(${shortcut})`);
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('get-config', () => ({
  HOTKEY: config.HOTKEY || 'Ctrl+Alt+Q',
  DEEPGRAM_API_KEY: config.DEEPGRAM_API_KEY,
  GROK_API_KEY: config.GROK_API_KEY
}));