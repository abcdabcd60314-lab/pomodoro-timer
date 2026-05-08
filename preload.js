const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  minimize: () => ipcRenderer.send('window-minimize'),
  close: () => ipcRenderer.send('window-close'),
  notify: (title, body) => ipcRenderer.send('notify', { title, body }),
  setTitle: (title) => ipcRenderer.send('set-title', title)
});
