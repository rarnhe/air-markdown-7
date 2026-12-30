const token = location.hash.slice(1);
history.replaceState(null, "", "/");
const button = document.querySelector("button")!,
  output = document.querySelector("output")!;
async function post(action: string, data = "") {
  const r = await fetch("/v1/" + action, {
    method: "POST",
    body: token + "\n" + data,
  });
  const value = await r.text();
  if (!r.ok) throw Error(value);
  return value;
}
function fail(error: unknown) {
  output.value = String(error);
}
post("open")
  .then(() => {
    button.disabled = false;
    setInterval(() => post("beat").catch(fail), 15000);
    addEventListener("pagehide", () =>
      navigator.sendBeacon("/v1/close", token + "\n"),
    );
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
