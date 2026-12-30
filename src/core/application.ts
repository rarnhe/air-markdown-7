import type {
  HttpHandler,
  BrowserResources,
  HttpResponse,
} from "../port/http-port.ts";
import type { FilePort } from "../port/file-port.ts";
import type { DialogPort } from "../port/dialog-port.ts";
import type { ClockPort } from "../port/clock-port.ts";
import { createPageLifecycle } from "./lifecycle.ts";
import { PROTOCOL, ROUTE, MAX_REQUEST_BYTES } from "../shared/protocol.ts";

function plain(status: number, data: string): HttpResponse {
  return { status, mime: "text/plain; charset=utf-8", data };
}
export function createCoreApplication(
  host: string,
  bootstrap: string,
  assets: BrowserResources,
  storage: FilePort & DialogPort,
  now: ClockPort,
  issue: () => string,
) {
  const life = createPageLifecycle(now);
  let credential = "",
    folder = "",
    attempted = false;
  const handle: HttpHandler = (req) => {
    const denied = plain(403, "DENIED");
    if (req.host !== host || (req.origin && req.origin !== "http://" + host))
      return denied;
    if (req.method === "GET") {
      if (req.path === "/ready") return plain(200, PROTOCOL);
      return Object.prototype.hasOwnProperty.call(assets, req.path)
        ? assets[req.path]
        : plain(404, "UNKNOWN");
    }
    if (
      req.method !== "POST" ||
      req.origin !== "http://" + host ||
      !life.active()
    )
      return denied;
    if (Math.max(req.body.length, req.byteLength || 0) > MAX_REQUEST_BYTES)
      return plain(413, "LIMIT");
    const split = req.body.indexOf("\n");
    if (split <= 0) return denied;
    const key = req.body.slice(0, split),
      body = req.body.slice(split + 1);
    if (req.path === ROUTE + "open") {
      if (credential || key !== bootstrap) return denied;
      if (body) return plain(400, "FORMAT");
      const next = issue();
      if (!next || next === bootstrap || /[\r\n]/.test(next))
        return plain(500, "SESSION");
      credential = next;
      life.renew();
      return plain(200, credential);
    }
    if (!credential || credential !== key) return denied;
    if (req.path !== ROUTE + "create" && body) return plain(400, "FORMAT");
    try {
      switch (req.path) {
        case ROUTE + "beat":
          life.renew();
          return plain(200, "OK");
        case ROUTE + "close":
          life.close();
          return plain(200, "OK");
        case ROUTE + "select": {
          const dir = life.protect(() => storage.pick());
          if (!dir) return plain(409, "CANCEL");
          folder = dir;
          return plain(200, "OK");
        }
        case ROUTE + "create": {
          if (!folder || attempted || !body) return plain(409, "STATE");
          // A read-back failure may happen after the file was committed.
          attempted = true;
          const result = life.protect(() =>
            storage.createAndRead(folder, "验证-" + now() + ".md", body),
          );
          return result === body ? plain(200, result) : plain(500, "VERIFY");
        }
        default:
          return plain(404, "UNKNOWN");
      }
    } catch {
      return plain(409, "IO");
    }
  };
  return { handle, expired: life.expired };
}
