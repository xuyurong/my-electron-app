// 渲染进程负责页面交互和 DOM 更新；Electron 能力统一通过 preload 白名单 API 调用。
const information = document.getElementById('info');

const oneWayInput = document.getElementById('one-way-message');
const oneWayButton = document.getElementById('send-one-way');
const oneWayStatus = document.getElementById('one-way-status');

// preload 通过 contextBridge 暴露 window.appAPI；用不同的局部变量名，避免与桥接全局重名。
const electronAPI = window.appAPI;

// 页面启动时显示运行环境信息；若 preload 未加载，给出可见提示而不是让后续初始化中断。
if (electronAPI?.versions) {
  try {
    information.innerText = `Chrome v${electronAPI.versions.chrome()} · Node.js v${electronAPI.versions.node()} · Electron v${electronAPI.versions.electron()}`;
  } catch (error) {
    information.innerText = `读取预加载版本信息失败：${error.message}`;
    console.error('[renderer] 读取版本信息失败', error);
  }
} else {
  information.innerText = '未检测到预加载脚本提供的 appAPI。请从项目目录重新运行 npm start；如果仍出现此提示，请查看启动终端中的 preload 错误。';
  console.error('[renderer] window.appAPI 不存在，preload.js 可能未加载或执行失败');
}

// 单向示例：send 只发送消息，不等待主进程返回；处理日志可在启动终端查看。
oneWayButton.addEventListener('click', () => {
  const message = oneWayInput.value.trim();

  if (!message) {
    oneWayStatus.innerText = '请输入要发送的消息。';
    return;
  }

  if (typeof electronAPI?.ipcDemo?.sendLogMessage !== 'function') {
    oneWayStatus.innerText = '无法发送：预加载 API 不可用，请检查启动终端中的 preload 错误。';
    return;
  }

  try {
    electronAPI.ipcDemo.sendLogMessage(message);
    oneWayStatus.innerText = `已发送「${message}」。这是单向消息，主进程不会返回结果；可在启动应用的终端查看接收日志。`;
  } catch (error) {
    oneWayStatus.innerText = `发送失败：${error.message}`;
    console.error('[renderer] 单向 IPC 发送失败', error);
  }
});

const pingInput = document.getElementById('ping-message');
const pingButton = document.getElementById('send-ping');
const pingResult = document.getElementById('ping-result');

// 双向示例：invoke 返回 Promise，await 等待主进程 handle 的结果。
pingButton.addEventListener('click', async () => {
  const message = pingInput.value.trim();

  if (!message) {
    pingResult.innerText = '请输入要发送的内容。';
    return;
  }

  // 请求期间禁用按钮，避免重复点击并发发送；无论成功或失败都会在 finally 中恢复。
  pingButton.disabled = true;
  pingResult.innerText = '等待主进程响应…';

  try {
    if (typeof electronAPI?.ipcDemo?.ping !== 'function') {
      throw new Error('预加载 API 不可用，请检查启动终端中的 preload 错误');
    }

    const response = await electronAPI.ipcDemo.ping(message);
    pingResult.innerText = `主进程回复：${response.reply}；收到「${response.echo}」；处理时间：${response.receivedAt}`;
  } catch (error) {
    pingResult.innerText = `请求失败：${error.message}`;
  } finally {
    pingButton.disabled = false;
  }
});

const notificationStatus = document.getElementById('notification-status');
if (typeof electronAPI?.ipcDemo?.onNotification === 'function') {
  try {
    // 主进程主动推送时更新页面；这里只接收数据，不暴露原始 IPC 事件对象。
    const unsubscribeFromNotifications = electronAPI.ipcDemo.onNotification((notification) => {
      notificationStatus.innerText = `收到第 ${notification.sequence} 条主动推送，主进程发送时间：${notification.sentAt}`;
    });

    // 页面卸载时移除监听器，避免重载后重复订阅。
    window.addEventListener('beforeunload', unsubscribeFromNotifications, { once: true });
  } catch (error) {
    notificationStatus.innerText = `无法订阅主进程推送：${error.message}`;
    console.error('[renderer] 注册主动推送监听失败', error);
  }
} else {
  notificationStatus.innerText = '主进程推送不可用：预加载 API 未加载。';
}

// 记录同步脚本错误和未处理的异步错误，便于从 Electron 启动终端定位问题。
window.addEventListener('error', (event) => {
  console.error('[renderer] 未处理错误', event.error ?? event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[renderer] 未处理的异步错误', event.reason);
});
