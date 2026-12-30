import { ROUTE, requestBody, type Action } from "../shared/protocol.ts";
export function createBrowserHttp(bootstrap: string) {
  let credential = bootstrap;
  async function post(action: Action, data = "") {
    const r = await fetch(ROUTE + action, {
      method: "POST",
      body: requestBody(credential, data),
    });
    const value = await r.text();
    if (!r.ok) throw Error(value);
    if (action === "open") credential = value;
    return value;
  }
  return {
    post,
    close: () => navigator.sendBeacon(ROUTE + "close", requestBody(credential)),
  };
}
