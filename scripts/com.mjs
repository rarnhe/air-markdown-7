import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// Extracted from the verified cscript artifact of Actions 52702320436.
// Compare the canonical JSON so Git line-ending conversion is harmless.
export function components() {
  const values = JSON.parse(
    readFileSync(new URL("./com-amd64.json", import.meta.url), "utf8"),
  );
  if (
    createHash("sha256").update(JSON.stringify(values)).digest("hex") !==
    "8824ae8bdcd159bf20d04e3b8a699067e8295b61d4cc42e60abc65d6a43b688b"
  )
    throw Error("COM integrity check failed: restore scripts/com-amd64.json");
  for (const name of ["WshHttpServer.dll", "WshHttpServer.core.dll"]) {
    const pe = Buffer.from(values[name], "base64");
    const offset = pe.readUInt32LE(60);
    if (
      pe.toString("ascii", 0, 2) !== "MZ" ||
      pe.readUInt32LE(offset) !== 0x4550 ||
      pe.readUInt16LE(offset + 4) !== 0x8664
    )
      throw Error("Wrong COM architecture: " + name);
  }
  return values;
}
