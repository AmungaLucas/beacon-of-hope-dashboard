import { readFile, writeFile } from "node:fs/promises";
const root = new URL("../", import.meta.url),
  read = (name) => readFile(new URL(name, root), "utf8");
const css = (
  await Promise.all(["src/foundation.css", "src/workspace.css"].map(read))
).join("\n");
const helpers = (await read("src/domain.mjs")).replace(/^export /gm, "");
const js =
  helpers +
  "\n;\n" +
  (
    await Promise.all(
      ["src/ui.js", "src/studio.js", "src/workspace.js"].map(read),
    )
  ).join("\n;\n");
if (/<\/style/i.test(css) || /<\/script/i.test(js))
  throw new Error("Unsafe inline delimiter.");
const output = (await read("src/admin.template.html"))
  .replace("__STYLES__", () => css)
  .replace("__SCRIPTS__", () => js);
await writeFile(new URL("admin.html", root), output);
console.log(
  "Built standalone admin.html with bundled fonts, themes and workflows.",
);
