import { readFile, copyFile } from "node:fs/promises";
import path from "node:path";
if (!process.argv[2])
  throw new Error("Provide the beacon_of_hope checkout directory.");
const target = path.resolve(process.argv[2]);
if (
  JSON.parse(await readFile(path.join(target, "package.json"), "utf8")).name !==
  "beacon-of-hope-api"
)
  throw new Error("The target is not the Beacon backend.");
await copyFile(
  new URL("../admin.html", import.meta.url),
  path.join(target, "public/admin.html"),
);
console.log("Copied the built Studio to the backend public/admin.html.");
