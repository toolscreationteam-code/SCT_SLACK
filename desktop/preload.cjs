const { contextBridge, ipcRenderer } = require('electron');

const desktopApi = {
  isDesktop: true,
  platform: process.platform,
  version: '1.0.0',
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close')
};

contextBridge.exposeInMainWorld('avkDesktop', desktopApi);
contextBridge.exposeInMainWorld('sctDesktop', desktopApi);
