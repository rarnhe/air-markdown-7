export async function resource(path: string) {
  const r = await fetch(path);
  if (!r.ok) throw Error("Missing resource " + path);
  return r.text();
}
export async function exportDocument(
  type: "html" | "word",
  title: string,
  body: string,
  language: string,
) {
  const [template, css] = await Promise.all([
    resource("/export-" + type + ".html"),
    resource(type === "html" ? "/export.css" : "/export-word.css"),
  ]);
  let math = "";
  if (type === "html") {
    const [fonts, katex, render, init] = await Promise.all(
      [
        "/export-math.css",
        "/katex.js",
        "/auto-render.js",
        "/export-math.js",
      ].map(resource),
    );
    math =
      "<style>" +
      fonts +
      "</style>" +
      [katex, render, init]
        .map(
          (s) =>
            "<script>" + s.replace(/<\/script/gi, "<\\/script") + "</script>",
        )
        .join("");
  }
  const values: Record<string, string> = { title, body, language, css, math };
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]);
}
