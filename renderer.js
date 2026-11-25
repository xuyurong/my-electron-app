const information = document.getElementById('info')
information.innerText = `本应用正在使用 Chrome (v${versions.chrome()}), Node.js (v${versions.node()}), 和 Electron (v${versions.electron()})`;

const func = async () => {
    // 渲染进程调用主进程方法
  const response = await window.versions.ping()
    console.log(response) // 打印 'pong'
    const message = document.getElementById('msg')
    message.innerText = `渲染进程和主进程通信，发送了 ping 事件，收到了主进程的返回值：${response}`;
}

func()

