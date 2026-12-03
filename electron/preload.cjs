const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('myPixelLifeDesktop', {
  setLanHosting: (enabled) => ipcRenderer.invoke('lan-hosting:set', enabled),
});
