# My Electron App

一个用于学习 Electron 基础概念的桌面应用示例。项目演示了主进程、预加载脚本和渲染进程之间的职责划分，以及安全的 IPC 通信。

## 功能

- 启动一个 `1000 x 700` 的 Electron 窗口
- 在页面中显示 Chrome、Node.js 和 Electron 的版本信息
- 通过 `ipcRenderer.invoke` 和 `ipcMain.handle` 完成 `ping` / `pong` 通信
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
├── forge.config.js # Electron Forge 配置
└── package.json   # 项目配置与 npm 脚本
```

## IPC 示例

主进程在 `index.js` 中注册处理器：

```js
ipcMain.handle('ping', () => 'pong')
```

预加载脚本在 `preload.js` 中暴露调用方法：

```js
ping: () => ipcRenderer.invoke('ping')
```

渲染进程在 `renderer.js` 中调用：

```js
const response = await window.versions.ping()
```

## 许可证

ISC
