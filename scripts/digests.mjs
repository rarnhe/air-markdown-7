import { createHash } from "node:crypto";
import { readFileSync, readdirSync, appendFileSync } from "node:fs";
const names = ["markdown-editor_automator.js", "markdown-editor_osascript.js"];
names.push("markdown-editor_cscript.js");
const actual = readdirSync("dist").sort();
if (actual.join() !== names.sort().join())
  throw Error("Unexpected dist inventory");
const lines = names.map(
  (name) =>
    createHash("sha256")
      .update(readFileSync("dist/" + name))
      .digest("hex") +
    "  dist/" +
    name,
);
appendFileSync("result.txt", "\n" + lines.join("\n") + "\n");
import { writeFileSync } from "node:fs";
import { manifest } from "./validate.mjs";
const script = readFileSync("dist/markdown-editor_cscript.js", "utf8");
const assets = JSON.parse(
  script.slice("var ASSETS=".length, script.indexOf(";\n")),
);
writeFileSync("resources.json", JSON.stringify(manifest(assets), null, 2));
