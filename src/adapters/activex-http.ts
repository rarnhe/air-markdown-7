import type { ApplicationFactory } from "../ports/http-port.ts";
declare const ActiveXObject: any, WScript: any;
export function serveRegFreeHttp(
  create: ApplicationFactory,
  probe: boolean,
  CACHE_ID: string,
  COMPONENTS: Record<string, string>,
) {
  function com(name: string) {
    return new ActiveXObject(name);
  }
  const shell = com("WScript.Shell"),
    fs = com("Scripting.FileSystemObject");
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
  const server = prepare();
  try {
    server.Start("http://127.0.0.1:0/");
    const port = Number(server.BoundPort);
    if (!server.IsRunning || !(port >= 1 && port <= 65535 && port % 1 === 0))
      throw Error("HTTP_LISTEN_FAILED");
    const host = "127.0.0.1:" + port;
    const token = String(com("Scriptlet.TypeLib").Guid).slice(1, 37);
    if (token.length !== 36) throw Error("GUID");
    const app = create(host, token);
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
        byteLength: Number(r.BodyLength),
      });
      if (out.binary)
        r.SendBase64(
          out.status,
          out.data,
          out.mime,
          "Cache-Control: no-store\r\n",
        );
      else
        r.SendText(
          out.status,
          out.data,
          out.mime,
          "Cache-Control: no-store\r\n",
        );
    }
  } finally {
    server.Stop();
  }
}
