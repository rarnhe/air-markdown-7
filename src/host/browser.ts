import { createBrowserHttp } from "../adapter/browser-http.ts";
import { mountEditor } from "../adapter/browser-editor.js";
import { resource } from "../adapter/browser-export.ts";
import { createReader } from "../adapter/browser-media.ts";
import { foldImages } from "../core/media.ts";
import { HEARTBEAT_MS } from "../shared/protocol.ts";

type Command = (event: Event, element: HTMLElement) => void;
function bind(commands: Record<string, Command>) {
  for (const kind of ["click", "change", "keydown"]) {
    for (const element of document.querySelectorAll<HTMLElement>(
      "[data-" + kind + "]",
    )) {
      const name = element.dataset[kind]!;
      if (!Object.hasOwn(commands, name))
        throw Error("Missing editor command " + name);
      element.addEventListener(kind, (event) => commands[name](event, element));
    }
  }
}
const { post, close } = createBrowserHttp(location.hash.slice(1));
history.replaceState(null, "", "/");
async function start() {
  await post("open");
  const timer = setInterval(
    () => post("beat").catch(() => clearInterval(timer)),
    HEARTBEAT_MS,
  );
  addEventListener(
    "pagehide",
    () => {
      clearInterval(timer);
      close();
    },
    { once: true },
  );
  const [zh, en] = await Promise.all([
    resource("/help-zh.html"),
    resource("/help-en.html"),
  ]);
  mountEditor(bind, post, { "zh-CN": zh, en }, createReader(foldImages));
  document.body.dataset.ready = "true";
}
start().catch((error) => {
  console.error(error);
  const message = document.createElement("p");
  message.setAttribute("role", "alert");
  message.textContent = /^zh/i.test(navigator.language)
    ? "编辑器启动失败，请重新运行本机脚本。"
    : "Editor startup failed. Restart the local script.";
  document.body.prepend(message);
});
