import type { StoragePort } from "../port/http.ts";
declare const Application: any, $: any, ObjC: any;
export function cocoaStorage(probe: boolean): StoragePort {
  const fm = $.NSFileManager.defaultManager;
  const app = Application.currentApplication();
  app.includeStandardAdditions = true;
  return {
    pick: () =>
      probe ? ObjC.unwrap(fm.currentDirectoryPath) : String(app.chooseFolder()),
    createAndRead(dir, name, text) {
      const path = ObjC.unwrap($(dir).stringByAppendingPathComponent(name));
      if (!$(text).dataUsingEncoding(4).writeToFileOptionsError(path, 2, null))
        throw Error();
      return ObjC.unwrap(
        $.NSString.stringWithContentsOfFileEncodingError(path, 4, null),
      );
    },
  };
}
