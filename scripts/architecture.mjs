import ts from "typescript";
import { readdirSync, readFileSync, realpathSync } from "node:fs";
import { resolve, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

const allowed = {
  shared: [],
  port: ["shared"],
  core: ["shared", "port"],
  adapter: ["port", "shared"],
  host: ["adapter", "core", "port", "shared"],
  scripts: ["adapter", "core", "port", "shared"],
};
const normalize = (p) => p.split(sep).join("/");
function layer(path) {
  const [base, dir] = path.split("/");
  if (base === "scripts") return "scripts";
  if (base !== "src" || !Object.hasOwn(allowed, dir) || dir === "scripts")
    throw Error("Unknown source: " + path);
  return dir;
}
export function checkEdge(from, to) {
  const a = layer(from),
    b = layer(to);
  if ((a === b && a !== "host") || allowed[a].includes(b)) return;
  throw Error("Forbidden dependency: " + from + " -> " + to);
}
function scope(path) {
  const file = path.split("/").at(-1);
  if (!path.startsWith("src/host/") && !path.startsWith("src/adapter/"))
    return undefined;
  if (path.startsWith("src/adapter/")) {
    const platform = file.split("-")[0];
    if (!["activex", "cocoa", "node", "browser", "worker"].includes(platform))
      throw Error("Unclassified adapter: " + path);
    return platform;
  }
  return {
    wsh: "activex",
    osascript: "cocoa",
    automator: "cocoa",
    node: "node",
    browser: "browser",
    worker: "worker",
    export: "browser",
  }[file.split(".")[0]];
}
const globals = {
  browser: [
    "document",
    "window",
    "navigator",
    "HTMLElement",
    "localStorage",
    "sessionStorage",
    "indexedDB",
    "location",
    "history",
  ],
  node: ["process", "Buffer", "__dirname", "__filename"],
  cocoa: ["ObjC", "$", "Application"],
  activex: ["WScript", "ActiveXObject", "VBArray"],
};
function checkGlobal(path, name) {
  if (path.startsWith("scripts/")) return;
  const target = scope(path);
  for (const [platform, names] of Object.entries(globals))
    if (names.includes(name) && platform !== target)
      throw Error("Wrong platform global: " + path + " " + name);
  if (
    ["shared", "port", "core"].includes(layer(path)) &&
    [
      "fetch",
      "setInterval",
      "setTimeout",
      "XMLHttpRequest",
      "Worker",
      "console",
    ].includes(name)
  )
    throw Error("Impure module: " + path + " " + name);
}
export function inspect(root, path, source, options) {
  const filename = resolve(root, path);
  const ast = ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.Latest,
    true,
  );
  function dependency(spec) {
    if (!spec || !ts.isStringLiteralLike(spec))
      throw Error("Nonliteral dependency: " + path);
    const name = spec.text;
    if (
      path.startsWith("scripts/") &&
      ["typescript", "esbuild", "acorn", "parse5", "playwright-core"].includes(
        name,
      )
    )
      return;
    if (
      (scope(path) === "node" || path.startsWith("scripts/")) &&
      name.startsWith("node:")
    )
      return;
    if (path === "src/adapter/node-resources.ts" && name === "esbuild") return;
    const found = ts.resolveModuleName(
      name,
      filename,
      options,
      ts.sys,
    ).resolvedModule;
    if (!found || found.isExternalLibraryImport)
      throw Error("Unapproved dependency: " + path + " " + name);
    const dest = normalize(
      relative(root, realpathSync(found.resolvedFileName)),
    );
    checkEdge(path, dest);
    if (
      dest.startsWith("src/adapter/") &&
      layer(path) !== "scripts" &&
      scope(path) !== scope(dest)
    )
      throw Error("Wrong adapter: " + path + " -> " + dest);
  }
  function visit(n) {
    if (
      ts.isImportDeclaration(n) ||
      (ts.isExportDeclaration(n) && n.moduleSpecifier)
    )
      dependency(n.moduleSpecifier);
    if (ts.isImportTypeNode(n)) dependency(n.argument.literal);
    if (ts.isExternalModuleReference(n)) dependency(n.expression);
    if (
      ts.isCallExpression(n) &&
      (n.expression.kind === ts.SyntaxKind.ImportKeyword ||
        n.expression.getText(ast) === "require")
    )
      dependency(n.arguments[0]);
    if (
      ts.isIdentifier(n) &&
      !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)
    )
      checkGlobal(path, n.text);
    if (
      ts.isPropertyAccessExpression(n) &&
      n.expression.getText(ast) === "globalThis"
    )
      checkGlobal(path, n.name.text);
    if (
      ts.isElementAccessExpression(n) &&
      n.expression.getText(ast) === "globalThis"
    ) {
      if (!ts.isStringLiteralLike(n.argumentExpression))
        throw Error("Dynamic global: " + path);
      checkGlobal(path, n.argumentExpression.text);
    }
    ts.forEachChild(n, visit);
  }
  for (const ref of ast.referencedFiles)
    dependency(ts.factory.createStringLiteral(ref.fileName));
  visit(ast);
}
export function checkRuntime(entry, meta) {
  const expected = scope("src/host/" + entry + ".ts");
  if (!expected) throw Error("Unknown entry: " + entry);
  for (const input of Object.keys(meta.inputs)) {
    const file = normalize(input);
    if (file.startsWith("<define:")) continue;
    const kind = layer(file);
    if (
      kind === "scripts" ||
      (kind === "host" && file !== "src/host/" + entry + ".ts") ||
      (kind === "adapter" && scope(file) !== expected)
    )
      throw Error("Wrong runtime graph: " + entry + " -> " + file);
  }
}
export function checkArchitecture(root = resolve(import.meta.dirname, "..")) {
  const config = ts.readConfigFile(
    resolve(root, "tsconfig.json"),
    ts.sys.readFile,
  );
  const { options } = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    root,
  );
  for (const d of ["src", "scripts", "assets"]) {
    for (const item of readdirSync(resolve(root, d), {
      recursive: true,
      withFileTypes: true,
    })) {
      const full = resolve(item.parentPath, item.name),
        path = normalize(relative(root, full));
      if (
        item.isSymbolicLink() ||
        (item.isDirectory() && (d === "assets" || path.split("/").length > 2))
      )
        throw Error("Invalid directory: " + path);
      if (item.isDirectory()) {
        if (d === "src") layer(path);
        continue;
      }
      if (d === "assets") continue;
      if (
        d === "src" &&
        !path.endsWith(".ts") &&
        path !== "src/adapter/browser-editor.js"
      )
        throw Error("Unexpected source: " + path);
      if (/\.[cm]?[jt]s$/.test(path))
        inspect(root, path, readFileSync(full, "utf8"), options);
    }
  }
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
)
  checkArchitecture();
