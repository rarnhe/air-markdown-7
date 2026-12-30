import { listen } from "../adapters/cocoa-http.ts";
import { createCocoaFilePort } from "../adapters/cocoa-fs.ts";
import { directoryApp } from "../ports/http-port.ts";
import type { BrowserResources } from "../ports/http-port.ts";
declare const ObjC: any, $: any, ASSETS: BrowserResources;
export function run(args: string[]) {
  ObjC.import("Foundation");
  ObjC.import("AppKit");
  const probe = args[0] === "--probe";
  listen((port) => {
    const host = "127.0.0.1:" + port,
      token = ObjC.unwrap($.NSUUID.UUID.UUIDString);
    const url = "http://" + host + "/#" + token;
    const app = directoryApp(
      host,
      token,
      ASSETS,
      createCocoaFilePort(),ObjC.unwrap($.NSFileManager.defaultManager.currentDirectoryPath)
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
