import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkArchitecture,
  inspect,
  checkRuntime,
} from "../scripts/architecture.mjs";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import ts from "typescript";
const root = resolve(import.meta.dirname, "..");
const options = {
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  baseUrl: root,
  paths: { "@/*": ["src/*"] },
};
const audit = (path, source) => inspect(root, path, source, options);
test("production graph passes, including all standalone entry points", () =>
  checkArchitecture(root));
const fixture = {
  shared: "src/shared/protocol.ts",
  port: "src/port/file-port.ts",
  core: "src/core/application.ts",
  adapter: "src/adapter/node-http.ts",
  host: "src/host/node.ts",
  scripts: "scripts/build.mjs",
};
const forbidden = {
  shared: ["port", "core", "adapter", "host", "scripts"],
  port: ["core", "adapter", "host", "scripts"],
  core: ["adapter", "host", "scripts"],
  adapter: ["core", "host", "scripts"],
  host: ["host", "scripts"],
  scripts: ["host"],
};
for (const [from, targets] of Object.entries(forbidden))
  for (const to of targets) {
    test("block " + from + " -> " + to + ", including type edges", () => {
      const dest = to === "host" ? "src/host/browser.ts" : fixture[to];
      for (const code of [
        'import "' + dest + '"',
        'export * from "' + dest + '"',
        'import type {T} from "' + dest + '"',
        'type X=import("' + dest + '").T',
        'import("' + dest + '")',
        'require("' + dest + '")',
        'import m=require("' + dest + '")',
      ]) {
        assert.throws(() => audit(fixture[from], code), /Forbidden dependency/);
      }
    });
  }
test("paths aliases, package imports, platform globals, computed imports", () => {
  for (const bad of [
    'export * from "@/adapter/node-http.ts"',
    'import("node:fs")',
    "import(foo)",
    'require("esbuild")',
    'globalThis["document"]',
    "globalThis.process",
    'new ActiveXObject("x")',
    "window.location",
    'fetch("/")',
  ])
    assert.throws(() => audit(fixture.core, bad));
  assert.throws(
    () => audit("src/host/browser.ts", 'import "@/adapter/cocoa-http.ts"'),
    /Wrong adapter/,
  );
  assert.throws(
    () => audit("src/host/node.ts", 'import "@/adapter/browser-http.ts"'),
    /Wrong adapter/,
  );
  assert.doesNotThrow(() =>
    audit(fixture.core, 'import type {FilePort} from "@/port/file-port.ts"'),
  );
});
test("reject cross-target modules in linked inputs", () => {
  for (const [entry, other] of [
    ["node", "browser"],
    ["wsh", "node"],
    ["osascript", "activex"],
    ["browser", "node"],
    ["automator", "browser"],
    ["worker", "cocoa"],
  ])
    assert.throws(
      () =>
        checkRuntime(entry, {
          inputs: { ["src/adapter/" + other + "-http.ts"]: {} },
        }),
      /Wrong runtime/,
    );
});
test("nested directories must fail before packaging", (t) => {
  const base = mkdtempSync(resolve(tmpdir(), "layers-"));
  t.after(() => rmSync(base, { force: true, recursive: true }));
  writeFileSync(resolve(base, "tsconfig.json"), "{}");
  for (const d of ["src/core", "scripts", "assets"])
    mkdirSync(resolve(base, d), { recursive: true });
  for (const d of ["src/core/extra", "assets/fonts"]) {
    const path = resolve(base, d);
    mkdirSync(path);
    assert.throws(() => checkArchitecture(base), /Invalid directory/);
    rmSync(path, { recursive: true });
  }
});
import { verifyMigration } from "../scripts/migration.mjs";
test("all 173 baseline assertions have an ordered source and destination", () =>
  verifyMigration());
