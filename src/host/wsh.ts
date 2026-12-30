import { createActiveXFilePort } from "../adapter/activex-fs.ts";
import { serveRegFreeHttp } from "../adapter/activex-http.ts";
import { createCoreApplication } from "../core/application.ts";
import type { BrowserResources } from "../port/http-port.ts";
declare const ActiveXObject: any,
  CACHE_ID: string,
  WScript: any,
  ASSETS: BrowserResources,
  COMPONENTS: Record<string, string>;
const probe =
  WScript.Arguments.length > 0 && WScript.Arguments.Item(0) === "--probe";
const files = createActiveXFilePort(probe);
serveRegFreeHttp(
  (host, token) =>
    createCoreApplication(
      host,
      token,
      ASSETS,
      files,
      () => new Date().getTime(),
      () => String(new ActiveXObject("Scriptlet.TypeLib").Guid).slice(1, 37),
    ),
  probe,
  CACHE_ID,
  COMPONENTS,
);
