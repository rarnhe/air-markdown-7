import { service } from "../core/server.ts";
import type { Resources } from "../port/http.ts";
declare const ActiveXObject: any,
  CACHE_ID: string,
  WScript: any,
  ASSETS: Resources,
  COMPONENTS: Record<string, string>;
function com(name: string) {
  return new ActiveXObject(name);
}
const shell = com("WScript.Shell"),
  fs = com("Scripting.FileSystemObject");
const probe =
  WScript.Arguments.length > 0 && WScript.Arguments.Item(0) === "--probe";
function prepare() {
  if (shell.ExpandEnvironmentStrings("%PROCESSOR_ARCHITECTURE%") !== "AMD64")
    throw Error("Use 64-bit cscript (AMD64)");
  const dir = fs.BuildPath(
    shell.ExpandEnvironmentStrings("%LOCALAPPDATA%"),
    "AirMarkdown7-COM-" + CACHE_ID,
  );
  if (!fs.FolderExists(dir)) fs.CreateFolder(dir);
  if (fs.GetFolder(dir).Attributes & 1024) throw Error("CACHE_LINK");
  for (const name in COMPONENTS) {
    const path = fs.BuildPath(dir, name);
    const node = com("Msxml2.DOMDocument.6.0").createElement("payload");
    node.dataType = "bin.base64";
    const stream = com("ADODB.Stream");
    stream.Type = 1;
    stream.Open();
    try {
      if (!fs.FileExists(path)) {
        node.text = COMPONENTS[name];
        stream.Write(node.nodeTypedValue);
        stream.SaveToFile(path, 1);
      }
      stream.LoadFromFile(path);
      stream.Position = 0;
      node.nodeTypedValue = stream.Read();
      if (String(node.text).replace(/\s/g, "") !== COMPONENTS[name])
        throw Error("COMPONENT_INTEGRITY");
    } finally {
      stream.Close();
    }
  }
  const ctx = com("Microsoft.Windows.ActCtx");
  ctx.Manifest = fs.BuildPath(dir, "WshHttpServer.manifest");
  return ctx.CreateObject("WshHttpServer.Server");
}
function createAndRead(dir: string, name: string, text: string) {
  if (fs.GetFolder(dir).Attributes & 1024) throw Error();
  const path = fs.BuildPath(dir, name);
  const stream = com("ADODB.Stream");
  stream.Type = 2;
  stream.Charset = "utf-8";
  stream.Open();
  try {
    stream.WriteText(text);
    stream.Position = 0;
    stream.Type = 1;
    stream.Position = 3;
    const bytes = stream.Read();
    stream.Position = 0;
    stream.SetEOS();
    stream.Write(bytes);
    stream.SaveToFile(path, 1);
    stream.LoadFromFile(path);
    stream.Position = 0;
    stream.Type = 2;
    stream.Charset = "utf-8";
    return String(stream.ReadText());
  } finally {
    stream.Close();
  }
}
function pick() {
  if (probe) return String(shell.CurrentDirectory);
  const folder = com("Shell.Application").BrowseForFolder(0, "Markdown", 1);
  return folder ? String(folder.Self.Path) : "";
}
const server = prepare();
try {
  server.Start("http://127.0.0.1:0/");
  const host = "127.0.0.1:" + server.BoundPort;
  const token = String(com("Scriptlet.TypeLib").Guid).slice(1, 37);
  if (token.length !== 36) throw Error("GUID");
  const app = service(host, token, ASSETS, { pick, createAndRead }, () =>
    new Date().getTime(),
  );
  const url = "http://" + host + "/#" + token;
  if (probe) WScript.Echo(url);
  else shell.Run(url);
  while (server.IsRunning && !app.expired()) {
    const r = server.NextRequest(200);
    if (!r) continue;
    const out = app.handle({
      method: String(r.Method),
      host: String(r.Host),
      origin: String(r.Origin),
      path: String(r.RawUrl),
      body: String(r.Body),
    });
    if (out.binary)
      r.SendBase64(
        out.status,
        out.data,
        out.mime,
        "Cache-Control: no-store\r\n",
      );
    else
      r.SendText(out.status, out.data, out.mime, "Cache-Control: no-store\r\n");
  }
} finally {
  server.Stop();
}
