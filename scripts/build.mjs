import { createHash } from "node:crypto";
import { build } from "esbuild";
import ts from "typescript";
import { parse } from "acorn";
import { mkdirSync, writeFileSync } from "node:fs";
import { resources } from "./resources.mjs";
import { components } from "./com.mjs";
import { checkArchitecture, checkRuntime } from "./architecture.mjs";
checkArchitecture();
const assets = await resources(checkRuntime);
const dev = await build({
  entryPoints: ["src/host/node.ts"],
  platform: "node",
  format: "esm",
  bundle: true,
  external: ["esbuild"],
  metafile: true,
  write: false,
});
checkRuntime("node", dev.metafile);
mkdirSync("dist", { recursive: true });
const ascii = (obj) =>
  JSON.stringify(obj).replace(
    /[^\x20-\x7e]/g,
    (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
  );
async function compile(name, defines) {
  const result = await build({
    entryPoints: ["src/host/" + name + ".ts"],
    write: false,
    bundle: true,
    metafile: true,
    charset: "ascii",
    format: "iife",
    globalName: "editor",
    target: "es2015",
    define: defines,
  });
  checkRuntime(name, result.metafile);
  return result.outputFiles[0].text;
}
function save(name, code) {
  writeFileSync("dist/markdown-editor_" + name + ".js", code);
}
const mac =
  (await compile("osascript", { ASSETS: ascii(assets) })) +
  "\nfunction run(args){return editor.run(args)}";
save("osascript", mac);
save(
  "automator",
  (await compile("automator", { SERVICE: ascii(mac) })) +
    "\nfunction run(input,parameters){return editor.run(input,parameters)}",
);
const windows = process.platform === "win32";
const binaries = windows ? await components() : {};
const code = await compile("wsh", {
  ASSETS: ascii(assets),
  COMPONENTS: ascii(binaries),
  CACHE_ID: ascii(
    createHash("sha256")
      .update(JSON.stringify(binaries))
      .digest("hex")
      .slice(0, 20),
  ),
});
const legacy = ts.transpileModule(code, {
  compilerOptions: { target: ts.ScriptTarget.ES5, removeComments: true },
}).outputText;
parse(legacy, { ecmaVersion: 3 });
if (/[^\x00-\x7f]|Object\.(?:defineProperty|create)|\bPromise\b/.test(legacy))
  throw Error("WSH incompatible");
if (windows) save("cscript", legacy);
else console.log("cscript packaging requires Windows x64");
