# My Electron App

一个用于学习 Electron 基础概念的桌面应用示例。项目演示了主进程、预加载脚本和渲染进程之间的职责划分，以及安全的 IPC 通信。

## 功能

- 启动一个 `1000 x 700` 的 Electron 窗口
- 在页面中显示 Chrome、Node.js 和 Electron 的版本信息
- 演示渲染进程到主进程的单向消息（`send` / `on`）
- 演示渲染进程与主进程的双向请求（`invoke` / `handle`）
- 演示主进程定时向渲染进程主动推送消息（`webContents.send`）
- 启用 `contextIsolation`，并关闭渲染进程的 `nodeIntegration`

## 环境要求

- Node.js `>= 22.12.0`
- npm

## 安装与运行

```bash
npm install
npm start
```

## 打包

项目使用 Electron Forge 打包。先执行：

```bash
npm run make
```

Forge 会先将应用打包到 `out/`，再在 `out/make/zip/darwin/` 生成 macOS ZIP 文件。该产物未进行 Apple 代码签名和公证；将它分发给其他用户前，需要完成签名和公证配置。

只生成未压缩的应用程序目录时，执行：

```bash
npm run package
```

## 项目结构

```text
.
├── index.js       # 主进程：创建窗口并处理 IPC
├── preload.js     # 预加载脚本：通过 contextBridge 暴露受限 API
├── index.html     # 渲染进程页面
├── renderer.js    # 渲染进程逻辑
├── styles.css     # 页面样式
├── forge.config.js # Electron Forge 配置
└── package.json   # 项目配置与 npm 脚本
```

## IPC 演示

启动应用后，页面包含三个交互示例：

1. **单向消息**：点击“发送单向消息”，主进程会在启动应用的终端输出消息。此模式不返回处理结果。
2. **双向请求**：点击“发送 Ping”，页面通过 `invoke/handle` 等待主进程返回 `pong` 和收到的内容。
3. **主进程主动推送**：主进程在页面加载完成后每 3 秒推送一条通知，页面收到后更新序号和时间。

页面只通过 `preload.js` 暴露的 `window.appAPI` 调用具体能力；不会直接访问 Electron 模块或 IPC 通道。通知监听器在页面卸载时会被移除，推送定时器在窗口关闭时会被清理。

## 许可证

ISC
