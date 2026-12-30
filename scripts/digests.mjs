import { createHash } from "node:crypto";
import { readFileSync, readdirSync, appendFileSync } from "node:fs";
const names = ["markdown-editor_automator.js", "markdown-editor_osascript.js"];
if (process.platform === "win32") names.push("markdown-editor_cscript.js");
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
