const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');

// IPC 通道名由主进程和 preload 共同约定；渲染进程只调用 preload 暴露的具体方法，
// 不直接获得 ipcRenderer，也不能任意选择 IPC 通道。
const IPC_CHANNELS = {
  logMessage: 'demo:log-message',
  ping: 'demo:ping',
  notification: 'demo:notification'
};

const MAX_MESSAGE_LENGTH = 200;

// 渲染进程提交的数据不能默认可信，因此在主进程边界再次校验类型、空值和长度。
function isValidDemoMessage(message) {
  return typeof message === 'string'
    && message.trim().length > 0
    && message.length <= MAX_MESSAGE_LENGTH;
}

function registerIpcHandlers() {
  // 单向（send/on）：只接收并处理消息，不向渲染进程返回处理结果。
  ipcMain.on(IPC_CHANNELS.logMessage, (_event, message) => {
    if (!isValidDemoMessage(message)) {
      console.warn('[IPC 单向] 收到无效消息');
      return;
    }

    console.log(`[IPC 单向] 收到渲染进程消息：${message}`);
  });

  // 双向（invoke/handle）：渲染进程等待此处理器的返回值；返回数据需可被 IPC 序列化。
  ipcMain.handle(IPC_CHANNELS.ping, async (_event, message) => {
    if (!isValidDemoMessage(message)) {
      throw new TypeError(`消息必须是 1 到 ${MAX_MESSAGE_LENGTH} 个字符`);
    }

    return {
      reply: 'pong',
      echo: message,
      receivedAt: new Date().toLocaleTimeString()
    };
  });
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      // 隔离网页脚本与 preload 的执行环境；网页不能直接访问 preload 的内部变量。
      contextIsolation: true,
      // 页面不直接开放 Node.js，所需能力通过下面的 preload 白名单 API 提供。
      nodeIntegration: false,
      // preload 在页面脚本之前执行，通过 contextBridge 安全暴露有限能力。
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // 把 preload 和网页脚本错误打印到启动终端，方便开发时排查“页面没反应”。
  mainWindow.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error(`[preload] 加载失败：${preloadPath}`, error);
  });

  mainWindow.webContents.on('console-message', (details) => {
    if (details.level === 'error' || details.level === 'warning') {
      console.error(`[renderer:${details.level}] ${details.message} (${details.sourceId}:${details.lineNumber})`);
    }
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, description, url, isMainFrame) => {
    if (isMainFrame) {
      console.error(`[renderer] 页面加载失败：${description} (${errorCode}) ${url}`);
    }
  });

  let notificationSequence = 0;
  let notificationTimer = null;

  // did-finish-load 在页面脚本执行完成后触发，此时 preload 暴露的推送监听已可接收消息。
  mainWindow.webContents.on('did-finish-load', () => {
    // 页面重新加载时先清除旧定时器，确保同一个窗口不会重复推送。
    if (notificationTimer) {
      clearInterval(notificationTimer);
    }

    const sendNotification = () => {
      // 窗口销毁后不能再向它的 webContents 发送消息。
      if (mainWindow.isDestroyed() || mainWindow.webContents.isDestroyed()) {
        clearInterval(notificationTimer);
        notificationTimer = null;
        return;
      }

      notificationSequence += 1;
      // 主进程通过 webContents.send 主动推送；这不是由页面按钮请求触发的。
      mainWindow.webContents.send(IPC_CHANNELS.notification, {
        sequence: notificationSequence,
        sentAt: new Date().toLocaleTimeString()
      });
    };

    sendNotification();
    notificationTimer = setInterval(sendNotification, 3000);
  });

  mainWindow.on('closed', () => {
    // 清理窗口专属定时器，防止窗口关闭后仍有后台任务运行。
    if (notificationTimer) {
      clearInterval(notificationTimer);
      notificationTimer = null;
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  // IPC 处理器只注册一次，放在创建窗口之前，避免重建窗口时重复注册。
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      // macOS 点击 Dock 图标时，若窗口已关闭则重新创建。
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // macOS 通常在窗口关闭后仍保持应用运行；其他平台则退出应用。
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
