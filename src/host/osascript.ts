import { listen } from "../adapter/cocoa-http.ts";
import { createCocoaFilePort } from "../adapter/cocoa-fs.ts";
import { createCoreApplication } from "../core/application.ts";
import type { BrowserResources } from "../port/http-port.ts";
declare const ObjC: any, $: any, ASSETS: BrowserResources;
export function run(args: string[]) {
  ObjC.import("Foundation");
  ObjC.import("AppKit");
  const probe = args[0] === "--probe";
  listen((port) => {
    const host = "127.0.0.1:" + port,
      token = ObjC.unwrap($.NSUUID.UUID.UUIDString);
    const url = "http://" + host + "/#" + token;
    const app = createCoreApplication(
      host,
      token,
      ASSETS,
      createCocoaFilePort(probe),
      Date.now,
      () => ObjC.unwrap($.NSUUID.UUID.UUIDString),
    );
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
