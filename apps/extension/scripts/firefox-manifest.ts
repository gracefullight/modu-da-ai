// Turn dist/ (the store build) into the Firefox build.
// Firefox runs MV3 background code as an event page ("scripts"), not a service worker, and
// needs a fixed add-on ID plus a data-collection declaration for addons.mozilla.org.
import { readFile, writeFile } from "node:fs/promises";

const file = new URL("../../../dist/manifest.json", import.meta.url);
const manifest = JSON.parse(await readFile(file, "utf8"));
manifest.background = { scripts: [manifest.background.service_worker] };
manifest.browser_specific_settings = {
  gecko: {
    id: "modu-da-ai@gracefullight.dev",
    // 140 is the first release with the built-in data-collection consent prompt.
    strict_min_version: "140.0",
    // Questions typed by the user are sent to the three AI services; nothing goes to the developer.
    data_collection_permissions: { required: ["personalCommunications"] },
  },
};
await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`);
console.log("dist/ is now the Firefox build:", manifest.browser_specific_settings.gecko.id);
