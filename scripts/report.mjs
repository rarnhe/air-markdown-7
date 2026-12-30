import { readFileSync, writeFileSync, existsSync } from "node:fs";
const { SHA, RUN, BASELINE, PROBE, VERIFY } = process.env;
const passed = [BASELINE, PROBE, VERIFY].every((x) => x === "success");
const rows = ["Ubuntu", "Windows", "macOS"].map((os) => {
  const filename = "probe-" + os.toLowerCase() + "-latest/result.txt";
  const text = existsSync(filename) ? readFileSync(filename, "utf8") : "";
  if (!text.startsWith(SHA + " "))
    return "| " + os + " | 缺失或版本不符 | — | — |";
  return (
    "| " +
    os +
    " | " +
    (text.match(/pass (\d+)/)?.[1] ?? "未知") +
    " | " +
    (text.match(/fail (\d+)/)?.[1] ?? "未知") +
    " | " +
    (text.match(/skipped (\d+)/)?.[1] ?? "未知") +
    " |"
  );
});
const windows = "probe-windows-latest/result.txt";
const digests = existsSync(windows)
  ? readFileSync(windows, "utf8")
      .split(/\r?\n/)
      .filter((x) => /^[0-9a-f]{64}  dist\//.test(x))
  : [];
const cases =
  "界面与偏好|三栏与大纲|输入法与计数|命令与搜索|列编辑|表格粘贴|表格选择|公式与图表|图片|工作区启动|递归扫描|保存与另存|重名冲突|改名与删除|清空保护|导出|历史|Worker 与缓存|草稿恢复|跨宿主|独立离线|构建检查|写入冲突|静态资源|中英双语|Windows COM|JXA|Automator|租约退出|访问控制|分段传输|资源与磁盘追踪".split(
    "|",
  );
const partial = [
  1, 4, 8, 9, 12, 16, 18, 24, 25, 20, 21, 22, 26, 27, 28, 29, 30, 32,
];
writeFileSync(
  "test_report.md",
  `# 三宿主分层与契约报告

源码 ${SHA} · [Actions 与附件](${RUN})

阶段 3 分层及宿主自动检查 **${passed ? "通过" : "未通过或缺证"}**。完整编辑器双轨验收和发布均未通过。性能尚未校准。

## 基线

旧版任务状态 ${BASELINE}。[173 条断言去向](tests/baseline.md)。旧版复跑、离线截图、动作清单、HTML 和 Word 样本见 reference 附件。尚未在新编辑器复跑。

## 阶段 3

tests/resources.mjs 验证本地 COM、资源反解、HTML 与双语词典。tests/architecture.mjs 检查依赖、平台和迁移清单，tests/contracts.mjs 检查凭据、授权、超时、写入故障和拒绝覆盖。tests/probe.mjs 运行真实宿主。各系统均包含同一套通用测试。

| 环境 | 通过 | 失败 | 跳过 |
| --- | --- | --- | --- |
${rows.join("\n")}

tests/probe.mjs 使用约 3 MiB 的 HTTP 样本和约 3 MiB 的分行浏览器样本。Chrome 先填入短文，再通过 DOM 设值，在实际编辑器中选择测试目录并按 Ctrl+S。此前单行 3 MiB 的 Playwright fill 超时，未解决，不能据此判定大文档输入性能通过。Node 在三个系统运行，Windows 加测 cscript，macOS 加测 osascript 和 Automator 脚本。HTTP 与 Chrome 分别启动独立实例。探针使用测试目录，跳过系统选择器。真实桌面、普通用户权限、工作流保存重开、断网和只读目录尚未签收。

## Windows 构建产物 SHA-256

\`\`\`text
${digests.join("\n") || "缺失"}
\`\`\`

## 完整验收

| ID | 项目 | 状态 |
| --- | --- | --- |
${cases.map((name, i) => "| A" + String(i + 1).padStart(2, "0") + " | " + name + " | " + (partial.includes(i + 1) ? "部分覆盖，见 probe / resources / contracts 测试，待完整验证" : "待实施") + " |").join("\n")}
`,
);
