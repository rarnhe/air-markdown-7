import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createNodeFilePort } from "../src/adapter/node-fs.ts";
import { createCoreApplication } from "../src/core/application.ts";
import {
  requestBody,
  CLOSE_GRACE_MS,
  SESSION_TIMEOUT_MS,
  MAX_REQUEST_BYTES,
} from "../src/shared/protocol.ts";
function fixture(overrides = {}) {
  let now = 0;
  const clock = () => now,
    advance = (ms) => {
      now += ms;
    };
  const calls = [];
  const app = createCoreApplication(
    "127.0.0.1:5678",
    "launch",
    {},
    {
      pick() {
        calls.push("pick");
        return "chosen";
      },
      createAndRead(dir, name, text) {
        calls.push({ dir, name, text });
        return text;
      },
      ...overrides,
    },
    clock,
    () => "page",
  );
  const request = (action, body = "", key = "page", params = {}) =>
    app.handle({
      host: "127.0.0.1:5678",
      origin: "http://127.0.0.1:5678",
      method: "POST",
      path: "/v1/" + action,
      body: requestBody(key, body),
      ...params,
    });
  const open = () => request("open", "", "launch");
  return { request, open, advance, calls, expired: app.expired };
}
test("one-time launch key cannot authorize file I/O or be replayed", () => {
  const { request, open, calls } = fixture();
  assert.equal(request("select", "", "launch").status, 403);
  assert.equal(open().data, "page");
  assert.equal(open().status, 403);
  assert.equal(request("select", "", "launch").status, 403);
  for (const opts of [
    { method: "GET" },
    { origin: "" },
    { host: "127.0.0.1" },
    { body: "page" },
    { path: "/v2/select" },
    { path: "/v1/select?path=x" },
    { path: "/__proto__", method: "GET" },
  ])
    assert.ok(request("select", "", "page", opts).status >= 400);
  assert.equal(request("select", "C:\\").status, 400);
  assert.equal(request("create", "a".repeat(MAX_REQUEST_BYTES)).status, 413);
  assert.deepEqual(calls, []);
});
test("invalid requests cannot extend a lease and close cannot be undone", () => {
  const f = fixture();
  f.open();
  f.advance(SESSION_TIMEOUT_MS - 1);
  assert.equal(f.request("beat").status, 200);
  f.advance(SESSION_TIMEOUT_MS - 1);
  assert.equal(f.request("bad").status, 404);
  f.advance(1);
  assert.equal(f.expired(), true);
  const g = fixture();
  g.open();
  g.request("close");
  assert.equal(g.request("beat").status, 403);
  g.advance(CLOSE_GRACE_MS - 1);
  assert.equal(g.expired(), false);
  g.advance(1);
  assert.ok(g.expired());
});
test("modal selector and in-flight writes extend deadline after completion", () => {
  const f = fixture({
    pick() {
      f.advance(300000);
      assert.ok(!f.expired());
      return "safe";
    },
    createAndRead(d, n, text) {
      f.advance(300000);
      assert.ok(!f.expired());
      assert.equal(f.request("close").status, 403);
      return text;
    },
  });
  f.open();
  assert.equal(f.request("select").status, 200);
  assert.equal(f.request("create", "文🌿").data, "文🌿");
  assert.ok(!f.expired());
});
test("cancel and denied switch preserve previous target without leaking paths", () => {
  let i = 0;
  const f = fixture({
    pick() {
      if (++i === 1) return "safe";
      if (i === 2) return "";
      throw Error("/home/private");
    },
  });
  f.open();
  f.request("select");
  assert.equal(f.request("select").data, "CANCEL");
  assert.equal(f.request("select").data, "IO");
  assert.equal(f.request("create", "🌿\r\n# 测试").status, 200);
  assert.deepEqual(f.calls, [
    { dir: "safe", name: "验证-0.md", text: "🌿\r\n# 测试" },
  ]);
});
for (const fault of ["mismatch", "throw"])
  test("no duplicate after uncertain write: " + fault, () => {
    let writes = 0;
    const f = fixture({
      createAndRead() {
        writes++;
        if (fault === "throw") throw Error("/private");
        return "truncated";
      },
    });
    f.open();
    f.request("select");
    assert.equal(
      f.request("create", "full").data,
      fault === "throw" ? "IO" : "VERIFY",
    );
    assert.equal(f.request("create", "full").status, 409);
    assert.equal(writes, 1);
  });
test("real Node FilePort preserves UTF-8 and refuses replacement", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "合同-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const fs = createNodeFilePort(true),
    name = "案例🌿.markdown",
    value = "\uFEFF中文\r\n日本語\n🌿";
  assert.equal(fs.createAndRead(dir, name, value), value);
  assert.throws(() => fs.createAndRead(dir, name, "overwrite"), {
    code: "EEXIST",
  });
  assert.deepEqual(readdirSync(dir), [name]);
  assert.deepEqual(readFileSync(join(dir, name)), Buffer.from(value));
});
