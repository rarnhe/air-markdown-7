import { MAX_REQUEST_BYTES } from "../shared/protocol.ts";
// Darwin socket setup adapted from rarnhe/faci-not-fancy b7726d2.
import type { HttpHandler, HttpRequest } from "../port/http-port.ts";
declare const ObjC: any, $: any;
function receive(client: number, buffer: any): HttpRequest {
  const data = $.NSMutableData.data;
  let end = -1,
    size = 0,
    method = "",
    path = "",
    host = "",
    origin = "";
  const until = Date.now() + 15000;
  while (Date.now() < until) {
    const count = Number($.read(client, buffer, 65536));
    if (count <= 0) break;
    data.appendBytesLength(buffer, count);
    const length = Number(data.length);
    if (end < 0) {
      const prefix = ObjC.unwrap(
        $.NSString.alloc.initWithDataEncoding(
          data.subdataWithRange($.NSMakeRange(0, Math.min(length, 16384))),
          5,
        ),
      ) as string;
      const split = prefix.indexOf("\r\n\r\n");
      if (split < 0) {
        if (length >= 16384) throw Error();
        continue;
      }
      end = split + 4;
      const lines = prefix.slice(0, split).split("\r\n");
      const first = lines.shift()!.split(" ");
      method = first[0];
      path = first[1];
      const seen = new Set<string>();
      for (const line of lines) {
        const i = line.indexOf(":");
        if (i < 1) throw Error();
        const key = line.slice(0, i).toLowerCase(),
          value = line.slice(i + 1).trim();
        if (seen.has(key) || key === "transfer-encoding") throw Error();
        seen.add(key);
        if (key === "host") host = value;
        if (key === "origin") origin = value;
        if (key === "content-length") {
          if (!/^\d+$/.test(value) || Number(value) > MAX_REQUEST_BYTES)
            throw Error();
          size = Number(value);
        }
      }
    }
    if (length === end + size) {
      const body = ObjC.unwrap(
        $.NSString.alloc.initWithDataEncoding(
          data.subdataWithRange($.NSMakeRange(end, size)),
          4,
        ),
      );
      if (typeof body !== "string") throw Error();
      return { method, path, host, origin, body };
    }
    if (length > end + size) throw Error();
  }
  throw Error();
}
export function listen(
  ready: (port: number) => { handle: HttpHandler; expired: () => boolean },
) {
  const port = 0;
  ObjC.import("Foundation");
  const bind = (name: string, ret: string, args: string[]) =>
    ObjC.bindFunction(name, [ret, args]);
  bind("socket", "int", ["int", "int", "int"]);
  bind("bind", "int", ["int", "void*", "int"]);
  bind("listen", "int", ["int", "int"]);
  bind("accept", "int", ["int", "void*", "void*"]);
  bind("poll", "int", ["void*", "int", "int"]);
  bind("getsockname", "int", ["int", "void*", "void*"]);
  bind("setsockopt", "int", ["int", "int", "int", "void*", "int"]);
  bind("malloc", "void*", ["long"]);
  bind("free", "void", ["void*"]);
  bind("read", "long", ["int", "void*", "long"]);
  bind("close", "int", ["int"]);
  const memory = (values: number[]) => {
    const p = $.malloc(values.length);
    for (let i = 0; i < values.length; i++) p[i] = values[i];
    return p;
  };
  const fd = Number($.socket(2, 1, 0));
  if (fd < 0) throw Error("socket() failed");
  const addr = memory([
      16,
      2,
      port >>> 8,
      port & 255,
      127,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ]),
    len = memory([16, 0, 0, 0]),
    one = memory([1, 0, 0, 0]),
    timeout = memory([5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const buffer = $.malloc(65536);
  // Darwin struct pollfd: int fd, short events, short revents (8 bytes).
  const pollfd = memory([
    fd & 255,
    (fd >>> 8) & 255,
    (fd >>> 16) & 255,
    (fd >>> 24) & 255,
    1,
    0,
    0,
    0,
  ]);
  try {
    $.setsockopt(fd, 0xffff, 4, one, 4); // SO_REUSEADDR
    if (
      Number($.bind(fd, addr, 16)) !== 0 ||
      Number($.listen(fd, 32)) !== 0 ||
      Number($.getsockname(fd, addr, len)) !== 0
    )
      throw Error("Cannot listen on 127.0.0.1:" + port);
    const app = ready((Number(addr[2]) & 255) * 256 + (Number(addr[3]) & 255));
    while (!app.expired()) {
      const available = Number($.poll(pollfd, 1, 200));
      if (available === 0) continue;
      if (available < 0) throw Error("poll() failed");
      const client = Number($.accept(fd, null, null));
      if (client < 0) throw Error("accept() failed");
      try {
        $.setsockopt(client, 0xffff, 0x1022, one, 4); // SO_NOSIGPIPE
        $.setsockopt(client, 0xffff, 0x1006, timeout, 16); // SO_RCVTIMEO
        $.setsockopt(client, 0xffff, 0x1005, timeout, 16); // SO_SNDTIMEO

        const res = app.handle(receive(client, buffer));
        const data = res.binary
          ? $.NSData.alloc.initWithBase64EncodedStringOptions(res.data, 0)
          : $(res.data).dataUsingEncoding(4);
        const header = $(
          "HTTP/1.1 " +
            res.status +
            " Response\r\nContent-Type: " +
            res.mime +
            "\r\nContent-Length: " +
            data.length +
            "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
        ).dataUsingEncoding(4);
        const handle =
          $.NSFileHandle.alloc.initWithFileDescriptorCloseOnDealloc(
            client,
            false,
          );
        handle.writeData(header);
        handle.writeData(data);
      } catch (e) {
        console.log("HTTP connection closed: " + String(e));
      } finally {
        $.close(client);
      }
    }
  } finally {
    $.free(pollfd);
    $.free(buffer);
    $.free(addr);
    $.free(len);
    $.free(one);
    $.free(timeout);
    $.close(fd);
  }
}
