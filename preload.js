const { contextBridge, ipcRenderer } = require('electron');

const IPC_CHANNELS = {
  logMessage: 'demo:log-message',
  ping: 'demo:ping',
  notification: 'demo:notification'
};

contextBridge.exposeInMainWorld('appAPI', {
  versions: {
    node: () => process.versions.node,
    chrome: () => process.versions.chrome,
    electron: () => process.versions.electron
  },
  ipcDemo: {
    // 只暴露具体能力，不把 ipcRenderer 或任意通道开放给页面。
    sendLogMessage: (message) => ipcRenderer.send(IPC_CHANNELS.logMessage, message),
    ping: (message) => ipcRenderer.invoke(IPC_CHANNELS.ping, message),
    onNotification: (callback) => {
      const listener = (_event, payload) => callback(payload);
      ipcRenderer.on(IPC_CHANNELS.notification, listener);

      return () => ipcRenderer.removeListener(IPC_CHANNELS.notification, listener);
    }
  }
});
