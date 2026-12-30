import { createHash } from "node:crypto";
import { writeFileSync, readFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
export async function components() {
  const url =
    "https://raw.githubusercontent.com/rarnhe/faci-not-fancy/b7726d2187712193e3c4a2c8dce4e296d242a0c5/src/adapters/activex-http-source.ts";
  const source = await (await fetch(url)).text();
  if (
    createHash("sha256").update(source).digest("hex") !==
    "4e86d8330392b4741b1726689c215e2307e364deb139dc848625de5bd0eb8c38"
  )
    throw Error("COM source mismatch");
  const cwd = mkdtempSync(join(tmpdir(), "com-"));
  const file = join(cwd, "transport.ts");
  writeFileSync(file, source);
  const { pathToFileURL } = await import("node:url");
  const lib = await import(pathToFileURL(file).href);
  const base = "WshHttpServer";
  writeFileSync(join(cwd, base + ".cs"), lib.WSH_HTTP_CSHARP_SOURCE);
  writeFileSync(join(cwd, base + ".il"), lib.buildWshHttpIlSource("amd64"));
  writeFileSync(
    join(cwd, base + ".manifest"),
    lib.buildWshHttpManifest("amd64"),
  );
  const fw = join(
    process.env.SystemRoot,
    "Microsoft.NET",
    "Framework64",
    "v4.0.30319",
  );
  execFileSync(
    join(fw, "csc.exe"),
    [
      "/noconfig",
      "/target:library",
      "/platform:x64",
      "/r:System.dll",
      "/out:" + base + ".core.dll",
      base + ".cs",
    ],
    { cwd, stdio: "inherit" },
  );
  execFileSync(
    join(fw, "ilasm.exe"),
    ["/dll", "/pe64", "/x64", "/out:" + base + ".dll", base + ".il"],
    { cwd, stdio: "inherit" },
  );
  return Object.fromEntries(
    [".core.dll", ".dll", ".manifest"].map((ext) => [
      base + ext,
      readFileSync(join(cwd, base + ext), "base64"),
    ]),
  );
}
