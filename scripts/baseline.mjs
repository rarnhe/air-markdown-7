import { verifyMigration } from "./migration.mjs";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const report = readFileSync("legacy/test_report.md", "utf8");
verifyMigration(report);
assert.equal((report.match(/^✔/gm) || []).length, 173);
mkdirSync("reference", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1440, height: 900 },
  });
  await page.addInitScript(() => {
    delete window.showSaveFilePicker;
    delete window.showDirectoryPicker;
  });
  await page.goto(pathToFileURL("legacy/dist/markdown-editor.html").href);
  await page.screenshot({ path: "reference/welcome.png" });
  const sample =
    "# Air Markdown 7\n\n中文 🌿\n\n$1+2$\n\n| A | B |\n|---|---|\n|1|2|\n\n![pixel](data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=)";
  writeFileSync("reference/sample.md", sample);
  await page.fill("#editor", sample);
  await page.waitForSelector("#preview table");
  await page.screenshot({ path: "reference/document.png" });
  const actions = await page
    .locator("[onclick],[onchange],[onkeydown]")
    .evaluateAll((nodes) => nodes.map((n) => n.outerHTML.split(">")[0]));
  writeFileSync("reference/actions.json", JSON.stringify(actions, null, 2));
  for (const [method, ext] of [
    ["exportHTML", "html"],
    ["exportWord", "doc"],
  ]) {
    const download = page.waitForEvent("download", { timeout: 10000 });
    await page.evaluate((method) => window[method](), method);
    const file = "reference/sample." + ext;
    await (await download).saveAs(file);
    assert.ok(readFileSync(file).includes(Buffer.from("Air Markdown 7")));
  }
} finally {
  await browser.close();
}
