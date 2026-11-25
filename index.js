const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      contextIsolation: true, // 参数代表是否允许渲染进程访问Electron中的模块
      nodeIntegration: false, // 参数代表是否允许渲染进程访问Node.js中的模块
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  // 处理ipcRender进程的ping事件，并返回pong
  ipcMain.handle('ping', () => 'pong');
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // 判断当前平台，darwin为MacOS平台，表示Mac系统
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
