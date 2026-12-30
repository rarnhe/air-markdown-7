import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import type { ApplicationFactory, HttpApplication } from "../port/http-port.ts";
import { MAX_REQUEST_BYTES, PROTOCOL } from "../shared/protocol.ts";
export function serveNodeHttp(create: ApplicationFactory, probe: boolean) {
  const token = randomUUID();
  let app: HttpApplication;
  const server = createServer(async (req, res) => {
    try {
      let size = 0;
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_REQUEST_BYTES) {
          res.writeHead(413).end();
          return;
        }
        chunks.push(chunk);
      }
      const r = app.handle({
        method: req.method!,
        host: req.headers.host || "",
        origin: req.headers.origin || "",
        path: req.url!,
        body: Buffer.concat(chunks).toString(),
      });
      res.writeHead(r.status, {
        "Content-Type": r.mime,
        "Cache-Control": "no-store",
        Connection: "close",
      });
      res.end(r.binary ? Buffer.from(r.data, "base64") : r.data);
    } catch {
      res.destroy();
    }
  });
  server.maxConnections = 16;
  server.setTimeout(10000);
  server.listen(0, "127.0.0.1", async () => {
    const addr = server.address();
    if (!addr || typeof addr === "string") throw Error();
    const host = "127.0.0.1:" + addr.port;
    app = create(host, token);
    const url = "http://" + host + "/";
    if ((await (await fetch(url + "ready")).text()) !== PROTOCOL)
      throw Error("NOT_READY");
    if (probe) console.log(url + "#" + token);
    else
      spawn(
        process.platform === "darwin"
          ? "open"
          : process.platform === "win32"
            ? "explorer.exe"
            : "xdg-open",
        [url + "#" + token],
        { stdio: "ignore" },
      ).unref();
    const timer = setInterval(() => {
      if (app.expired()) {
        clearInterval(timer);
        server.close();
        server.closeAllConnections();
      }
    }, 200);
  });
}
