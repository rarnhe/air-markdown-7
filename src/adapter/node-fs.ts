import type { FilePort } from "../port/file-port.ts";
import type { DialogPort } from "../port/dialog-port.ts";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { lstatSync, writeFileSync, readFileSync } from "node:fs";

export function createNodeFilePort(probe: boolean): FilePort & DialogPort {
  return {
    pick() {
      if (probe) return process.cwd();
      if (process.platform === "darwin")
        return execFileSync(
          "osascript",
          ["-e", "POSIX path of (choose folder)"],
          { encoding: "utf8" },
        ).trimEnd();
      if (process.platform === "win32")
        return execFileSync(
          "cscript.exe",
          [
            "//Nologo",
            "//U",
            join(import.meta.dirname, "../../scripts/select-folder.js"),
          ],
          { encoding: "utf16le" },
        ).replace(/^\uFEFF/, "");
      return execFileSync("zenity", ["--file-selection", "--directory"], {
        encoding: "utf8",
      }).replace(/\n$/, "");
    },
    createAndRead(dir, name, text) {
      if (!lstatSync(dir).isDirectory()) throw Error();
      const path = join(dir, name);
      writeFileSync(path, text, { flag: "wx", mode: 0o600 });
      return readFileSync(path, "utf8");
    },
  };
}
