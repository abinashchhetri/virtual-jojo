const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petBridge', {
  // Renderer → Main
  setIgnoreMouse:    (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  sendStateUpdate:   (state)  => ipcRenderer.send('state-update', state),
  sendPetAction:     (action) => ipcRenderer.send('pet-action', action),
  togglePanel:       ()       => ipcRenderer.send('toggle-panel'),
  notifyMoved:       (pos)    => ipcRenderer.send('pet-moved', pos),

  // Main → Renderer
  onStateUpdate:      (cb) => ipcRenderer.on('state-update',         (_e, s) => cb(s)),
  onPetAction:        (cb) => ipcRenderer.on('pet-action',           (_e, a) => cb(a)),
  onGlobalKeydown:    (cb) => ipcRenderer.on('global-keydown',       (_e, d) => cb(d)),
  onGlobalTypingStop: (cb) => ipcRenderer.on('global-typing-stop',   ()      => cb()),
  onGlobalMouseSpeed: (cb) => ipcRenderer.on('global-mouse-speed',   (_e, d) => cb(d)),
  onGlobalClick:      (cb) => ipcRenderer.on('global-click',         ()      => cb()),
});