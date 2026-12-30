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

## 阶段 2 · 分层与契约

沿用 [faci-not-fancy 的模块划分](https://github.com/rarnhe/faci-not-fancy/tree/b7726d2187712193e3c4a2c8dce4e296d242a0c5/src)，保留任务书的单数目录和启动路径。每个源码层下只放文件。

| 位置 | 职责 |
| --- | --- |
| src/shared/protocol.ts | 版本、请求体格式、大小和时间常量 |
| src/port | http-port、file-port、dialog-port、clock-port，仅声明契约 |
| src/core | application 处理请求和授权，lifecycle 管理超时、关闭宽限及同步操作 |
| src/adapter | node、activex、cocoa 各自的 fs 和 http 实现，浏览器仅使用 browser-http |
| src/host | 装配入口及界面事件绑定 |
| scripts | 构建、架构检查、旧版证据采集与报告生成 |

运行 `npm run check:layers` 检查 TypeScript 依赖。构建还检查 esbuild 实际链接的模块。端口层暂未登记任何 core 类型例外。构建脚本只允许从已校验的临时路径加载固定版本 COM 模板。测试用 `npm test`，可通过 CHROME_PATH 指定本机浏览器。

### 原型协议

GET /ready 返回 v1，资源只按清单读取。POST 请求要求匹配的 Host 和 Origin。请求体第一行是凭据，换行后为可选正文。/v1/open 用一次性启动凭据换取页面凭据。/v1/beat 续期，/v1/close 进入关闭宽限。/v1/select 调用系统选择器，取消保留原目录。/v1/create 只接收 Markdown 正文，名称由宿主生成。若提交后的读回失败，原型禁止自动再次创建，须检查实际文件。单页验证的空闲上限为 120 秒，关闭宽限 1.8 秒。多页租约、刷新恢复及完整工作区留到后续阶段。

旧版 173 项按原文件、名称和验收编号登记。CI 独立运行旧版并核对顺序与名称，防止旧用例消失。新版只统计实际执行的测试。
