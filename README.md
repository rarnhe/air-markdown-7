# Air Markdown 7

桌面编辑器重构 · 阶段 3。界面来自 [lengyi-markdown-editor 的 main 资产](https://github.com/rarnhe/lengyi-markdown-editor/tree/2a582a0c185110f5f4373edfe4714a4369036df2/assets)。使用本机回环地址，仅供当前电脑访问。请用副本验证。

## 开发及离线构建

使用 Node.js 24。首次或锁文件更新后执行 `npm ci` 安装依赖。此步需要 npm 仓库或已预热的缓存。安装完成后执行 `npm run build`，构建仅使用仓库和已安装的包，无须访问 GitHub、CDN 或调用本机 C# 编译器。三个系统都生成相同的三个独立脚本。

`npm start` 运行开发宿主。使用 Chrome 运行 `npm test`，可通过 CHROME_PATH 指定浏览器。Linux 目录选择依赖 Zenity。

## 使用限制

- 现在可以导入、拖放、编辑、预览和导出。Ctrl+S 默认下载完整 Markdown。点击预览标题后选择测试目录，下一次 Ctrl+S 会由宿主在该目录创建“验证-时间戳.md”，读回并核对。每次启动只尝试一次宿主新建，后续保存下载副本。不会覆盖导入原件。
- 本阶段尚未接入完整目录列表、改名、删除、事务及跨端口恢复。换端口后不要依赖浏览器草稿，退出前请下载或保存副本。3 MiB 超长单行的输入性能尚未通过验证。
- 仅支持 Windows x64 的 64 位 cscript。WSH 仍需要可用的 .NET Framework、ActCtx、ADODB 和脚本组件。系统策略拒绝时请停止使用该入口。

## 原生组件来源

scripts/com-amd64.json 保存 [Actions 52702320436](https://github.com/rarnhe/air-markdown-7/actions/runs/52702320436) Windows 附件中已通过验证的两个 DLL 和 manifest 的 Base64 数据。[外部源码](https://github.com/rarnhe/faci-not-fancy/blob/b7726d2187712193e3c4a2c8dce4e296d242a0c5/src/adapters/activex-http-source.ts) 对应的 cscript 产物 SHA-256 为 `3c74bf44dec0f424508ecf0f53a68f21c8511ebdc701e267a0c5667d8a7745ec`。构建校验固定摘要和 PE 架构，运行时在 LocalAppData 按内容隔离并逐字节核对。更新时须重新验证并一起替换资源和摘要。

| 平台 | 使用方式 |
| --- | --- |
| Windows x64 | `cscript //Nologo dist\\markdown-editor_cscript.js` |
| macOS | `osascript -l JavaScript dist/markdown-editor_osascript.js` |
| Automator | 将 markdown-editor_automator.js 内容粘贴到“运行 JavaScript”动作 |

## 阶段 1 桌面签收

用普通用户分别复制单个脚本到只读目录。断开外网后启动，先取消选择，再选空的中文目录并写入样本。对照 UTF-8 字节、监听地址和文件变更。关闭浏览器页，复查端口和进程。Automator 另需保存工作流并重新打开，分别传入空输入和多项输入，检查原输入返回、父动作结束后继续使用和重复启动退出。记录系统、架构、浏览器、脚本摘要和结果。发布前仍需真实桌面签收。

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

运行 `npm run check:layers` 检查 TypeScript 依赖。构建还检查 esbuild 实际链接的模块。端口层暂未登记任何 core 类型例外。构建脚本只读取本仓库中经校验的 COM 资源。测试用 `npm test`，可通过 CHROME_PATH 指定本机浏览器。

### 原型协议

GET /ready 返回 v1，资源只按清单读取。POST 请求要求匹配的 Host 和 Origin。请求体第一行是凭据，换行后为可选正文。/v1/open 用一次性启动凭据换取页面凭据。/v1/beat 续期，/v1/close 进入关闭宽限。/v1/select 调用系统选择器，取消保留原目录。/v1/create 只接收 Markdown 正文，名称由宿主生成。若提交后的读回失败，原型禁止自动再次创建，须检查实际文件。单页验证的空闲上限为 120 秒，关闭宽限 1.8 秒。多页租约、刷新恢复及完整工作区留到后续阶段。

旧版 173 项按原文件、名称和验收编号登记。CI 独立运行旧版并核对顺序与名称，防止旧用例消失。新版只统计实际执行的测试。

## 阶段 3 · 界面及资源

assets/index.html 保留三栏、工具栏、菜单、对话框和无障碍标记。样式、帮助、导出模板、中英词典、图标均平铺。浏览器和 Worker 独立构建。KaTeX、Mermaid、Marked 和 dom-to-image-more 由锁文件固定，字体由独立 URL 提供。HTML 导出按需读取内嵌字体样式和公式脚本。第三方许可证位于本机 /licenses.txt，CI 附件 resources.json 列出逐资源类型、长度及摘要。

src/adapter/browser-editor.js 暂时封装基线的编辑交互和浏览器缓存，按原始 JavaScript 打包。其余入口和新适配器使用严格 TypeScript。后续阶段再将历史、列编辑、表格等规则分批提取到核心模块。
