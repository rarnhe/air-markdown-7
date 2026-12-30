import type { BrowserResources } from "../port/http-port.ts";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "../..");
import { build } from "esbuild";
import { readFileSync } from "node:fs";
export async function resources(
  audit?: (target: string, meta: import("esbuild").Metafile) => void,
): Promise<BrowserResources> {
  const bundle = await build({
    absWorkingDir: root,
    entryPoints: [resolve(root, "src/host/browser.ts")],
    bundle: true,
    metafile: true,
    write: false,
    charset: "ascii",
  });
  audit?.("browser", bundle.metafile);
  const asset = (mime: string, data: string) => ({
    status: 200,
    mime: mime + "; charset=utf-8",
    data: data.replaceAll("\r\n", "\n"),
  });
  return {
    "/": asset(
      "text/html",
      readFileSync(resolve(root, "assets/index.html"), "utf8"),
    ),
    "/base.css": asset(
      "text/css",
      readFileSync(resolve(root, "assets/base.css"), "utf8"),
    ),
    "/browser.js": asset("text/javascript", bundle.outputFiles[0].text),
    "/fixture.bin": {
      status: 200,
      mime: "application/octet-stream",
      binary: true,
      data: "AP+AQQ==",
    },
  };
}
