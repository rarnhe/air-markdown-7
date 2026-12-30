import type { BrowserResources } from "../port/http-port.ts";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { build, type Metafile } from "esbuild";
const root = resolve(import.meta.dirname, "../..");
const read = (path: string) =>
  readFileSync(resolve(root, path), "utf8").replace(/\r\n?/g, "\n");
const dist = "node_modules/katex/dist/";
export async function resources(
  audit?: (entry: string, meta: Metafile) => void,
): Promise<BrowserResources> {
  const result: BrowserResources = {};
  function add(path: string, mime: string, data: string, binary = false) {
    if (Object.hasOwn(result, path)) throw Error("Duplicate URL " + path);
    if (!data) throw Error("Empty asset " + path);
    result[path] = {
      status: 200,
      mime: binary ? mime : mime + "; charset=utf-8",
      data,
      binary,
    };
  }
  const js = "text/javascript";
  for (const file of [
    "index",
    "help-zh",
    "help-en",
    "export-html",
    "export-word",
  ])
    add(
      file === "index" ? "/" : "/" + file + ".html",
      "text/html",
      read("assets/" + file + ".html"),
    );
  for (const file of [
    "theme",
    "base",
    "layout",
    "editor",
    "preview",
    "dialog",
    "print",
    "export",
    "export-word",
  ])
    add("/" + file + ".css", "text/css", read("assets/" + file + ".css"));
  for (const file of ["favicon", "folder"])
    add("/" + file + ".svg", "image/svg+xml", read("assets/" + file + ".svg"));
  add("/i18n.js", js, read("assets/i18n.js"));
  const vendors: Record<string, string> = {
    marked: "marked/lib/marked.umd.js",
    "dom-image": "dom-to-image-more/dist/dom-to-image-more.min.js",
    katex: "katex/dist/katex.min.js",
    "auto-render": "katex/dist/contrib/auto-render.min.js",
    mermaid: "mermaid/dist/mermaid.min.js",
  };
  for (const [name, path] of Object.entries(vendors))
    add("/" + name + ".js", js, read("node_modules/" + path));
  add(
    "/licenses.txt",
    "text/plain",
    ["marked", "mermaid", "katex", "dom-to-image-more"]
      .map(
        (name) =>
          name +
          "\n" +
          read(
            "node_modules/" +
              name +
              "/LICENSE" +
              (name === "marked" ? ".md" : ""),
          ),
      )
      .join("\n\n"),
  );
  const css = read(dist + "katex.min.css");
  add("/katex.css", "text/css", css);
  const inline = css.replace(/url\(([^)]+)\)/g, (_, value: string) => {
    const path = value.replace(/['"]/g, "");
    if (!/^fonts\/[\w-]+\.(ttf|woff2?)$/.test(path))
      throw Error("Invalid font URL " + path);
    const bytes = readFileSync(resolve(root, dist, path)).toString("base64");
    const mime = "font/" + path.split(".").pop();
    if (!result["/" + path]) add("/" + path, mime, bytes, true);
    return "url(data:" + mime + ";base64," + bytes + ")";
  });
  add("/export-math.css", "text/css", inline);
  for (const entry of ["browser", "worker", "export"]) {
    const bundle = await build({
      absWorkingDir: root,
      entryPoints: ["src/host/" + entry + ".ts"],
      bundle: true,
      metafile: true,
      write: false,
      charset: "ascii",
      target: "es2022",
    });
    audit?.(entry, bundle.metafile);
    add(
      entry === "export" ? "/export-math.js" : "/" + entry + ".js",
      js,
      bundle.outputFiles[0].text,
    );
  }
  return result;
}
