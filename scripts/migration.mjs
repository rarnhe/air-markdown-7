import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
export function verifyMigration(report) {
  const rows = readFileSync(
    new URL("../tests/baseline.md", import.meta.url),
    "utf8",
  )
    .split(/\r?\n/)
    .filter((l) => /^\| \d+ /.test(l));
  assert.equal(rows.length, 173);
  const files = new Set();
  const old = report
    ?.split(/\r?\n/)
    .filter((l) => l.startsWith("✔ "))
    .map((l) => l.slice(2).replace(/ \([\d.]+ms\)$/, ""));
  if (old) assert.equal(old.length, rows.length);
  rows.forEach((line, index) => {
    const [, number, file, name, plan, target] = line
      .split("|")
      .map((x) => x.trim());
    assert.equal(Number(number), index + 1);
    assert.match(file, /^test_\w+\.mjs$/);
    files.add(file);
    assert.ok(name && plan);
    assert.match(target, /^A(0[1-9]|[12]\d|3[0-2])$/);
    if (old)
      assert.equal(
        name,
        old[index],
        "Historical assertion " + number + " changed",
      );
  });
  assert.equal(files.size, 11);
}
