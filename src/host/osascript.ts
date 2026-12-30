import { listen } from "../adapter/cocoa-http.ts";
import { cocoaStorage } from "../adapter/cocoa-fs.ts";
import { service } from "../core/server.ts";
import type { Resources } from "../port/http.ts";
declare const ObjC: any, $: any, ASSETS: Resources;
export function run(args: string[]) {
  ObjC.import("Foundation");
  ObjC.import("AppKit");
  const probe = args[0] === "--probe";
  listen((port) => {
    const host = "127.0.0.1:" + port,
      token = ObjC.unwrap($.NSUUID.UUID.UUIDString);
    const url = "http://" + host + "/#" + token;
    const app = service(host, token, ASSETS, cocoaStorage(probe), Date.now);
    if (
      !probe &&
      !$.NSWorkspace.sharedWorkspace.openURL($.NSURL.URLWithString(url))
    )
      throw Error("OPEN");
    $.NSFileHandle.fileHandleWithStandardOutput.writeData(
      $((probe ? url : "READY") + "\n").dataUsingEncoding(4),
    );
    return app;
  });
}
