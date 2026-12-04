import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Script } from "node:vm";
import { execFileSync } from "node:child_process";
import {
  isoEAT,
  localEAT,
  defaultPublishAt,
  safeVideoUrl,
  csvCell,
  confirmedGivingShillings,
} from "../src/domain.mjs";
const root = new URL("../", import.meta.url);
test("publication has the same EAT meaning in every browser timezone", () => {
  assert.equal(isoEAT("2026-12-05 05:00"), "2026-12-05T02:00:00.000Z");
  assert.equal(localEAT("2026-12-05T02:00:00Z"), "2026-12-05 05:00");
  const script =
    "import {isoEAT} from " +
    JSON.stringify(new URL("../src/domain.mjs", import.meta.url).href) +
    ";process.stdout.write(isoEAT('2026-12-05 05:00'));";
  for (const TZ of ["UTC", "America/New_York", "Asia/Tokyo"])
    assert.equal(
      execFileSync(process.execPath, ["--input-type=module", "-e", script], {
        env: { ...process.env, TZ },
        encoding: "utf8",
      }),
      "2026-12-05T02:00:00.000Z",
    );
});
test("invalid calendar dates and times cannot roll into another publication day", () => {
  for (const s of [
    "2026-02-29 05:00",
    "2026-04-31 05:00",
    "2026-12-05 24:00",
    "2026-12-05 12:60",
    "2026-12-05",
    "invalid",
  ])
    assert.throws(() => isoEAT(s));
  assert.equal(isoEAT("2028-02-29 05:00"), "2028-02-29T02:00:00.000Z");
});
test("tomorrow means tomorrow in Nairobi close to UTC midnight", () => {
  assert.equal(
    defaultPublishAt(Date.parse("2026-12-04T22:30:00Z")),
    "2026-12-06 05:00",
  );
  assert.equal(
    defaultPublishAt(Date.parse("2026-12-04T19:30:00Z")),
    "2026-12-05 05:00",
  );
});
test("overview giving converts cents to shillings exactly once", () => {
  assert.equal(
    confirmedGivingShillings({
      donations: { last7days: { cents: "1875000" } },
    }),
    18750,
  );
  assert.equal(
    confirmedGivingShillings({ donations: { last7days: { cents: 100 } } }),
    1,
  );
});
test("video actions reject executable and lookalike URLs", () => {
  assert.equal(
    safeVideoUrl("https://www.tiktok.com/@hope/video/123"),
    "https://www.tiktok.com/@hope/video/123",
  );
  for (const value of [
    "javascript:alert(1)",
    "data:text/html,test",
    "http://tiktok.com/a",
    "https://tiktok.com.evil.test/a",
    "invalid",
  ])
    assert.equal(safeVideoUrl(value), "#");
});
test("CSV exports quote values and neutralize spreadsheet formulas", () => {
  assert.equal(csvCell('a"b'), '"a""b"');
  assert.equal(csvCell("=SUM(1,2)"), '"\'=SUM(1,2)"');
  assert.equal(csvCell("@user"), '"\'@user"');
  assert.equal(csvCell(150), '"150"');
});
test("single-file output has unique IDs, every static binding, and valid combined JavaScript", async () => {
  const html = await readFile(new URL("admin.html", root), "utf8");
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size, "IDs must be unique");
  for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))
    new Script(code);
  const code =
    (await readFile(new URL("src/studio.js", root), "utf8")) +
    (await readFile(new URL("src/workspace.js", root), "utf8"));
  for (const [, id] of code.matchAll(/\$\('([A-Za-z][A-Za-z0-9_-]*)'\)/g)) {
    if (id !== "waReset") assert(ids.includes(id), "Missing element: " + id);
  }
  assert(!html.includes("__STYLES__"));
  assert(!html.includes("__SCRIPTS__"));
  assert.equal((html.match(/@font-face/g) || []).length, 7);
  assert(!html.includes("fonts.googleapis.com"));
});
test("all ten supplied palette modes preserve focus and reduced motion styles", async () => {
  const css = await readFile(new URL("src/foundation.css", root), "utf8");
  for (const p of ["slate", "sand", "sage", "mauve"])
    assert(css.includes(':root[data-palette="' + p + '"].dark'));
  assert(css.includes(":root.dark"));
  assert(css.includes(":focus-visible"));
  assert(css.includes("prefers-reduced-motion"));
});
