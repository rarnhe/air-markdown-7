import { createBrowserHttp } from "../adapter/browser-http.ts";
import { HEARTBEAT_MS } from "../shared/protocol.ts";
const token = location.hash.slice(1);
history.replaceState(null, "", "/");
const button = document.querySelector("button")!,
  output = document.querySelector("output")!;
const { post, close } = createBrowserHttp(token);
function fail(error: unknown) {
  output.value = String(error);
}
post("open")
  .then(() => {
    button.disabled = false;
    setInterval(() => post("beat").catch(fail), HEARTBEAT_MS);
    addEventListener("pagehide", close);
    button.onclick = async () => {
      button.disabled = true;
      try {
        const text = document.querySelector("textarea")!.value;
        await post("select");
        const result = await post("create", text);
        output.value = result === text ? "已从磁盘读回，内容一致" : "校验失败";
      } catch (e) {
        button.disabled = false;
        fail(e);
      }
    };
  })
  .catch(fail);
