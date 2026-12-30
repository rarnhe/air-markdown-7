import { chromium } from "playwright-core";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { once } from "node:events";
import {
  mkdtempSync,
  copyFileSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { createServer } from "node:net";
import { createCoreApplication } from "../src/core/application.ts";
import { resources } from "../scripts/resources.mjs";
test("session, origin, host, expiry, cancellation and failure", () => {
  let now = 0,
    writes = 0,
    dir = "first";
  const app = createCoreApplication(
    "localhost",
    "id",
    {},
    {
      pick: () => dir,
      createAndRead(d) {
        assert.equal(d, "first");
        writes++;
        throw Error("private");
      },
    },
    () => now,
    () => "page",
  );
  const send = (path, options = {}) =>
    app.handle({
      method: "POST",
      path: "/v1/" + path,
      body:
        (path === "open" ? "id" : "page") +
        "\n" +
        (path === "create" ? "x" : ""),
      host: "localhost",
      origin: "http://localhost",
      ...options,
    });
  assert.equal(send("create").status, 403);
  assert.equal(send("open").status, 200);
  assert.equal(send("open").status, 403);
  assert.equal(send("select").status, 200);
  dir = "";
  assert.equal(send("select").status, 409);
  for (const bad of [
    { host: "elsewhere" },
    { origin: "null" },
    { body: "bad\nx" },
    { path: "/missing" },
  ])
    assert.ok(send("create", bad).status >= 400);
  assert.equal(writes, 0);
  assert.equal(send("create").data, "IO");
  assert.equal(writes, 1);
  now = 120001;
  assert.ok(app.expired());
  assert.equal(send("create").status, 403);
});
const hosts = ["node"];
if (process.platform === "win32") hosts.push("cscript");
if (process.platform === "darwin") hosts.push("osascript", "automator");
for (const ui of [false, true])
  for (const host of hosts)
    test(
      host +
        (ui ? " Chrome" : " HTTP") +
        (ui
          ? " 3 MiB multiline UI save and close"
          : " isolated loopback, resources, 3 MiB UTF-8, exit"),
      { timeout: 150000 },
      async (t) => {
        const cwd = mkdtempSync(join(tmpdir(), "测试-"));
        const file = "markdown-editor_" + host + ".js";
        if (host !== "node") copyFileSync("dist/" + file, join(cwd, file));
        const child = spawn(
          host === "node"
            ? process.execPath
            : host === "automator"
              ? "osascript"
              : host,
          host === "node"
            ? [resolve("src/host/node.ts"), "--probe"]
            : host === "cscript"
              ? ["//Nologo", file, "--probe"]
              : ["-l", "JavaScript", file, "--probe"],
          {
            cwd,
            env: { ...process.env, AIR_MD_PROBE: "1" },
            stdio: ["ignore", "pipe", "inherit"],
          },
        );
        const exit = once(child, "exit");
        const watchdog = setTimeout(() => {
          if (child.exitCode === null) child.kill();
        }, 135000);
        t.after(() => clearTimeout(watchdog));
        t.after(async () => {
          if (child.exitCode === null) child.kill();
          await exit;
          rmSync(cwd, { recursive: true, force: true });
        });
        const lines = createInterface({ input: child.stdout });
        const [line] = await Promise.race([
          once(lines, "line"),
          exit.then(() => {
            throw Error("startup failed");
          }),
        ]);
        assert.match(line, /^http:\/\/127\.0\.0\.1:\d+\/#/);
        const url = new URL(line);
        if (host === "automator") assert.equal((await exit)[0], 0);
        const get = (path) => fetch(url.origin + path);
        let credential = url.hash.slice(1);
        const post = (action, data = "") =>
          fetch(url.origin + "/v1/" + action, {
            method: "POST",
            headers: { Origin: url.origin },
            body: credential + "\n" + data,
          });
        assert.equal(await (await get("/ready")).text(), "v1");
        assert.equal((await get("/package.json")).status, 404);
        for (const [path, asset] of Object.entries(await resources())) {
          const r = await get(path);
          assert.equal(r.headers.get("content-type"), asset.mime);
          assert.ok(
            Buffer.from(await r.arrayBuffer()).equals(
              Buffer.from(asset.data, asset.binary ? "base64" : "utf8"),
            ),
            path,
          );
        }
        let data = "# 你好 🌱\n" + ("abc中".repeat(16) + "\n").repeat(32768);
        let browser;
        if (ui) {
          browser = await chromium.launch(
            process.env.CHROME_PATH
              ? { executablePath: process.env.CHROME_PATH }
              : { channel: "chrome" },
          );
          t.after(() => browser.close());
          const page = await browser.newPage({
            locale: "zh-CN",
            viewport: { width: 1440, height: 900 },
          });
          const errors = [],
            external = [];
          page.on("pageerror", (e) => errors.push(e.message));
          await page.route("**/*", (route) => {
            const target = new URL(route.request().url());
            if (
              target.protocol.startsWith("http") &&
              target.origin !== url.origin
            ) {
              external.push(target.hostname);
              return route.abort();
            }
            return route.continue();
          });
          await page.addInitScript(() => {
            delete window.showDirectoryPicker;
          });
          await page.goto(url.href);
          await page.waitForSelector("body[data-ready=true]");
          assert.equal(new URL(page.url()).hash, "");
          const field = page.locator("#editor");
          assert.equal(
            await page.locator("html").getAttribute("lang"),
            "zh-CN",
          );
          assert.equal(
            await page.locator("#lang-menu .dropdown-item").count(),
            2,
          );
          await field.fill("中文输入");
          await field.selectText();
          await page.click("[data-click=formatBold]");
          assert.equal(await field.inputValue(), "**中文输入**");
          await page.click("#theme-toggle");
          assert.equal(
            await page.locator("body").getAttribute("data-theme"),
            "dark",
          );
          await page.click("#lang-trigger");
          await page.click("#lang-menu .dropdown-item:last-child");
          assert.equal(await field.inputValue(), "**中文输入**");
          assert.equal(await page.locator("html").getAttribute("lang"), "en");
          await page.click("#help-action");
          await page.locator("#help-body").waitFor();
          assert.match(
            await page.locator("#help-body").innerText(),
            /Markdown editor/,
          );
          await page.click("[data-click=closeHelp]");
          await field.fill("# Air test\n\n$1+2$\n\n|a|b|\n|---|---|\n|1|2|");
          await page.waitForSelector("#preview table");
          await page.waitForSelector("#preview .katex");
          const lang = await page.evaluate(() =>
            document.fonts.ready.then(() => document.documentElement.lang),
          );
          assert.equal(lang, "en");
          if (host === "node") {
            for (const type of ["HTML", "Word"]) {
              await page.click("[data-click=toggleExportMenu]");
              const pending = page.waitForEvent("download");
              await page.click("[data-click=export" + type + "]");
              const download = await pending;
              const contents = readFileSync(await download.path(), "utf8");
              assert.ok(contents.includes("Air test"));
              if (type === "HTML") {
                assert.ok(!contents.includes("cdn.jsdelivr.net"));
                const offline = await browser.newPage({ offline: true });
                await offline.setContent(contents);
                await offline.locator(".katex").first().waitFor();
                await offline.close();
              }
            }
          }
          await page.click("#folder-toggle");
          await page
            .getByText("Folder selected.", { exact: false })
            .first()
            .waitFor();
          await field.evaluate((field, value) => {
            field.value = value;
            field.dispatchEvent(new Event("input", { bubbles: true }));
          }, data);
          const created = page.waitForResponse((r) =>
            r.url().endsWith("/v1/create"),
          );
          await field.press("Control+s");
          assert.equal((await created).status(), 200);
          await page
            .getByText("Markdown copy created and verified", { exact: true })
            .waitFor({ timeout: 20000 });
          assert.deepEqual(errors, []);
          assert.deepEqual(external, []);
          await page.goto("about:blank");
        } else {
          const opened = await post("open");
          assert.equal(opened.status, 200);
          const issued = await opened.text();
          assert.notEqual(issued, credential);
          assert.equal((await post("open")).status, 403);
          assert.equal((await post("select")).status, 403);
          credential = issued;
          assert.equal((await post("select", "/tmp")).status, 400);
          assert.equal((await post("select")).status, 200);
          data = "# 你好 🌱\r\n" + "abc中".repeat(524288);
          const result = await post("create", data);
          assert.equal(result.status, 200);
          assert.ok((await result.text()) === data);
          assert.equal((await post("create", "again")).status, 409);
        }
        const files = readdirSync(cwd).filter((f) => f !== file);
        assert.equal(files.length, 1);
        assert.match(files[0], /^验证-\d+.md$/);
        assert.ok(readFileSync(join(cwd, files[0]), "utf8") === data);
        if (!ui) assert.equal((await post("close")).status, 200);
        assert.equal((await exit)[0], 0);
        if (host === "automator") {
          const until = Date.now() + 5000;
          while (Date.now() < until) {
            try {
              await get("/ready");
            } catch {
              break;
            }
            await new Promise((r) => setTimeout(r, 100));
          }
        }
        const listener = createServer().listen(Number(url.port), "127.0.0.1");
        await once(listener, "listening");
        listener.close();
      },
    );
