const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getConfig: () => ipcRenderer.invoke('get-config'),
  onHotkeyDown: (cb) => ipcRenderer.on('hotkey-down', cb),
  onHotkeyUp: (cb) => ipcRenderer.on('hotkey-up', cb)
});