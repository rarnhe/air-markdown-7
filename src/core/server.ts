import type {
  Handler,
  Resources,
  StoragePort,
  ResponseData,
} from "../port/http.ts";
export function service(
  host: string,
  token: string,
  assets: Resources,
  storage: StoragePort,
  now: () => number,
) {
  let claimed = false,
    closed = false,
    deadline = now() + 120000,
    folder = "",
    saved = false;
  const plain = (status: number, data: string): ResponseData => ({
    status,
    mime: "text/plain; charset=utf-8",
    data,
  });
  const handle: Handler = (req) => {
    if (req.host !== host || (req.origin && req.origin !== "http://" + host))
      return plain(403, "DENIED");
    if (req.method === "GET") {
      if (req.path === "/ready") return plain(200, "v1");
      if (Object.prototype.hasOwnProperty.call(assets, req.path))
        return assets[req.path];
      return plain(404, "UNKNOWN");
    }
    if (
      req.method !== "POST" ||
      req.origin !== "http://" + host ||
      closed ||
      now() >= deadline
    )
      return plain(403, "DENIED");
    if (req.body.length > 7 * 1024 * 1024) return plain(413, "LIMIT");
    const split = req.body.indexOf("\n");
    if (split < 0 || req.body.slice(0, split) !== token)
      return plain(403, "DENIED");
    const body = req.body.slice(split + 1);
    if (req.path === "/v1/open" && !claimed) {
      claimed = true;
      deadline = now() + 120000;
      return plain(200, "OK");
    }
    if (!claimed || req.path === "/v1/open") return plain(409, "SESSION");
    try {
      switch (req.path) {
        case "/v1/beat":
          return plain(200, "OK");
        case "/v1/close":
          closed = true;
          return plain(200, "OK");
        case "/v1/select": {
          const dir = storage.pick();
          if (!dir) return plain(409, "CANCEL");
          folder = dir;
          return plain(200, "OK");
        }
        case "/v1/create": {
          if (!folder || saved || !body) return plain(409, "STATE");
          const result = storage.createAndRead(
            folder,
            "验证-" + now() + ".md",
            body,
          );
          saved = true;
          return result === body ? plain(200, result) : plain(500, "VERIFY");
        }
        default:
          return plain(404, "UNKNOWN");
      }
    } catch {
      return plain(409, "IO");
    } finally {
      deadline = now() + (closed ? 1800 : 120000);
    }
  };
  return { handle, expired: () => now() >= deadline };
}
