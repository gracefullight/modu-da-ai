// Turn dist/ into the API build: native messaging permission and a distinct name.
import { readFile, writeFile } from "node:fs/promises";

const file = new URL("../../../dist/manifest.json", import.meta.url);
const manifest = JSON.parse(await readFile(file, "utf8"));
manifest.name = `${manifest.short_name ?? manifest.name} API`;
manifest.permissions = [...new Set([...(manifest.permissions ?? []), "nativeMessaging"])];
await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`);
console.log("dist/ is now the API build:", manifest.name, manifest.permissions.join(", "));
