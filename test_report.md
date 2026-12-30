# 三宿主可行性报告

源码 9599c6259b13161b24e394432635dc70538b9702 · [Actions 与附件](https://github.com/rarnhe/air-markdown-7/actions/runs/52699078805)

宿主原型自动检查 **通过**。完整编辑器双轨验收和发布均未通过。性能尚未校准。

## 基线

旧版任务状态 success。[173 条断言去向](tests/baseline.md)。旧版复跑、离线截图、动作清单、HTML 和 Word 样本见 reference 附件。尚未在新编辑器复跑。

## 本轮原型

| 环境 | 通过 | 失败 | 跳过 |
| --- | --- | --- | --- |
| Ubuntu | 3 | 0 | 0 |
| Windows | 5 | 0 | 0 |
| macOS | 7 | 0 | 0 |

tests/probe.mjs 使用约 3 MiB 的 HTTP 样本和约 3 MiB 的分行浏览器样本。Chrome 先填入短文，再通过 DOM 设值，实际点击保存。此前单行 3 MiB 的 Playwright fill 超时，未解决，不能据此判定大文档输入性能通过。Node 在三个系统运行，Windows 加测 cscript，macOS 加测 osascript 和 Automator 脚本。HTTP 与 Chrome 分别启动独立实例。探针使用测试目录，跳过系统选择器。真实桌面、普通用户权限、工作流保存重开、断网和只读目录尚未签收。

## Windows 构建产物 SHA-256

```text
b52308d24440e4a7120c24eb1985a5b3b7eafb113f073a108cff0a3d20116c4c  dist/markdown-editor_automator.js
791850a3a217f363ffb629654851358dafa98aa6b374523d7b642e267efb3aba  dist/markdown-editor_cscript.js
a329c952e9bc40e9c3ccedbfc6320f4fa77cb8eb737e3eb178ab2a3f34860079  dist/markdown-editor_osascript.js
```

## 完整验收

| ID | 项目 | 状态 |
| --- | --- | --- |
| A01 | 界面与偏好 | 待实施 |
| A02 | 三栏与大纲 | 待实施 |
| A03 | 输入法与计数 | 待实施 |
| A04 | 命令与搜索 | 待实施 |
| A05 | 列编辑 | 待实施 |
| A06 | 表格粘贴 | 待实施 |
| A07 | 表格选择 | 待实施 |
| A08 | 公式与图表 | 待实施 |
| A09 | 图片 | 待实施 |
| A10 | 工作区启动 | 待实施 |
| A11 | 递归扫描 | 待实施 |
| A12 | 保存与另存 | 待实施 |
| A13 | 重名冲突 | 待实施 |
| A14 | 改名与删除 | 待实施 |
| A15 | 清空保护 | 待实施 |
| A16 | 导出 | 待实施 |
| A17 | 历史 | 待实施 |
| A18 | Worker 与缓存 | 待实施 |
| A19 | 草稿恢复 | 待实施 |
| A20 | 跨宿主 | 部分覆盖，见 tests/probe.mjs，待完整验证 |
| A21 | 独立离线 | 部分覆盖，见 tests/probe.mjs，待完整验证 |
| A22 | 构建检查 | 部分覆盖，见 tests/probe.mjs，待完整验证 |
| A23 | 写入冲突 | 待实施 |
| A24 | 静态资源 | 待实施 |
| A25 | 中英双语 | 待实施 |
| A26 | Windows COM | 部分覆盖，见 tests/probe.mjs，待完整验证 |
| A27 | JXA | 部分覆盖，见 tests/probe.mjs，待完整验证 |
| A28 | Automator | 部分覆盖，见 tests/probe.mjs，待完整验证 |
| A29 | 租约退出 | 部分覆盖，见 tests/probe.mjs，待完整验证 |
| A30 | 访问控制 | 部分覆盖，见 tests/probe.mjs，待完整验证 |
| A31 | 分段传输 | 待实施 |
| A32 | 资源与磁盘追踪 | 部分覆盖，见 tests/probe.mjs，待完整验证 |
