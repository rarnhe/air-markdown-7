# Air Markdown 7

当前分支是桌面 Markdown 编辑器的宿主可行性原型。只提供一次新建测试文件及读回校验。没有自动保存，请勿输入真实稿件。服务只监听本机，无法从 iOS 7 或其他局域网设备访问。

## 本地验证

开发环境使用 Node.js 24 和 Chrome。执行 `npm ci`、`npm run build`、`npm test`。执行 `npm start` 打开开发页面，Linux 目录选择依赖 Zenity。目录选择后仅创建一个名为“验证-时间戳.md”的 UTF-8 文件。请使用空白测试目录。

Windows x64 构建全部三个脚本，其他系统只构建 macOS 两件并检查 WSH 语法。构建 Windows 版需要联网下载[固定版本 COM 模板](https://github.com/rarnhe/faci-not-fancy/blob/b7726d2187712193e3c4a2c8dce4e296d242a0c5/src/adapters/activex-http-source.ts)，校验后调用 .NET Framework 4.x 编译器。运行时不需要安装 Node。COM 缓存在当前用户 LocalAppData，按构建内容隔离并逐字节验证。策略禁止组件时停止，勿关闭安全策略。

| 平台 | 使用方式 |
| --- | --- |
| Windows x64 | `cscript //Nologo dist\\markdown-editor_cscript.js` |
| macOS | `osascript -l JavaScript dist/markdown-editor_osascript.js` |
| Automator | 将 markdown-editor_automator.js 内容粘贴到“运行 JavaScript”动作 |

## 阶段 1 桌面签收

用普通用户分别复制单个脚本到只读目录。断开外网后启动，先取消选择，再选空的中文目录并写入样本。对照 UTF-8 字节、监听地址和文件变更。关闭浏览器页，复查端口和进程。Automator 另需保存工作流并重新打开，分别传入空输入和多项输入，检查原输入返回、父动作结束后继续使用和重复启动退出。记录系统、架构、浏览器、脚本摘要和结果。未完成签收前不进入全面迁移。

[旧版迁移及断言清单](tests/baseline.md) · [平台验证](.github/workflows/probe.yml)
