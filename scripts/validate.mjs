import { parse } from "parse5";
import { runInNewContext } from "node:vm";
import { readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
export function validateMarkup(source, assets, dictionary, help = false) {
  const doc = parse(source);
  function visit(node) {
    const attrs = Object.fromEntries(
      (node.attrs || []).map((a) => [a.name, a.value]),
    );
    for (const [name, value] of Object.entries(attrs)) {
      if (
        /^(on|style$|srcdoc$)/i.test(name) ||
        /^(javascript|vbscript):/i.test(value.replace(/[\x00-\x20]/g, ""))
      )
        throw Error("Inline content: " + name);
      if (name.startsWith("data-i18n") && !Object.hasOwn(dictionary, value))
        throw Error("Missing translation " + value);
      if (
        ["src", "href"].includes(name) &&
        !value.startsWith("#") &&
        !Object.hasOwn(assets, value)
      )
        throw Error("Missing resource " + value);
    }
    if (
      node.tagName === "style" ||
      (node.tagName === "script" &&
        (help ||
          !attrs.src ||
          node.childNodes.length ||
          assets[attrs.src]?.mime !== "text/javascript; charset=utf-8"))
    )
      throw Error("Invalid executable markup");
    for (const child of node.childNodes ?? []) visit(child);
    if (node.content) visit(node.content);
  }
  visit(doc);
}
export function validate(assets) {
  const dict = runInNewContext(
    assets["/i18n.js"].data + ";i18n",
    {},
    { timeout: 1000 },
  );
  assert.deepEqual(Object.keys(dict).sort(), ["en", "zh-CN"]);
  assert.deepEqual(
    Object.keys(dict.en).sort(),
    Object.keys(dict["zh-CN"]).sort(),
  );
  const placeholders = (s) => s.match(/\{\d+\}/g)?.sort() || [];
  for (const key of Object.keys(dict.en))
    assert.deepEqual(
      placeholders(dict.en[key]),
      placeholders(dict["zh-CN"][key]),
      key,
    );
  for (const path of ["/", "/help-zh.html", "/help-en.html"])
    validateMarkup(assets[path].data, assets, dict.en, path !== "/");
  for (const file of readdirSync("assets"))
    assert.ok(assets[file === "index.html" ? "/" : "/" + file], file);
  for (const path of [
    "/worker.js",
    "/browser.js",
    "/export-math.js",
    "/licenses.txt",
  ])
    assert.ok(assets[path], path);
}
export function manifest(assets) {
  return Object.entries(assets).map(([url, r]) => {
    const bytes = Buffer.from(r.data, r.binary ? "base64" : "utf8");
    return {
      url,
      mime: r.mime,
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
  });
}
