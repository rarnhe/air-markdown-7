import { test } from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import postcss from "postcss";
import { validate, validateMarkup, manifest } from "../scripts/validate.mjs";
import { resources } from "../scripts/resources.mjs";
import { chooseLanguage, translate } from "../src/adapter/browser-language.ts";
import { foldImages } from "../src/core/media.ts";
import { components } from "../scripts/com.mjs";
test("COM is locally pinned for x64, independent of fetch", () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = () => {
      throw Error("offline");
    };
    const files = components();
    assert.equal(Object.keys(files).length, 3);
    assert.match(
      Buffer.from(files["WshHttpServer.manifest"], "base64").toString(),
      /amd64/,
    );
  } finally {
    globalThis.fetch = original;
  }
});
test("HTML, templates, two dictionaries and offline MIME map", async () => {
  const assets = await resources();
  validate(assets);
  for (const [path, r] of Object.entries(assets))
    if (path.endsWith(".css")) postcss.parse(r.data);
  for (const s of [
    "<style></style>",
    '<button ONCLICK="no()">',
    '<div style="color:red">',
    "<template><script>x()</script></template>",
    '<a href="java&#x09;script:alert()">',
    '<script src="/lost.js"></script>',
  ])
    assert.throws(() => validateMarkup(s, assets, {}));
  const expected = manifest(assets);
  for (const host of ["cscript", "osascript"]) {
    const code = readFileSync("dist/markdown-editor_" + host + ".js", "utf8");
    const embedded = JSON.parse(
      code.slice("var ASSETS=".length, code.indexOf(";\n")),
    );
    assert.deepEqual(manifest(embedded), expected);
  }
});
test("removed language preferences and Chinese variants migrate without modifying arguments", () => {
  for (const choice of ["zh", "zh-Hant", "zh-TW", "zh_CN"])
    assert.equal(chooseLanguage(choice, "en"), "zh-CN");
  assert.equal(chooseLanguage("ja", "zh-CN"), "en");
  assert.equal(chooseLanguage(null, "zh-HK"), "zh-CN");
  assert.equal(
    translate({ name: "{0} / {1}" }, "name", ["$&中文", "{0}"]),
    "$&中文 / {0}",
  );
});
test("folded worker and fallback use stable duplicate markers", () => {
  const uri = "data:image/png;base64," + "a".repeat(180);
  const result = foldImages(uri + "🌿" + uri);
  assert.equal(result.images.size, 1);
  const [[marker, value]] = result.images;
  assert.equal(result.text, marker + "🌿" + marker);
  assert.equal(value, uri);
});
