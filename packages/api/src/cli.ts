#!/usr/bin/env bun
// bun run api install [--id=<extension id>] [--port=8787]   register the native host
// bun run api uninstall                                      remove it
// bun run api key                                            print the API key
// Chrome runs this file (through host.sh) with the extension origin as an argument.
import { randomBytes } from "node:crypto";
import { access, chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, platform } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { nativeBridge, server, unpackedId } from "#src/host.ts";

const NAME = "dev.gracefullight.modu_da_ai";
const here = dirname(fileURLToPath(import.meta.url));
// packages/api/src → repository root, where the extension build lands in dist/.
const root = resolve(here, "..", "..", "..");
const home = process.env.MODU_API_HOME ?? join(homedir(), ".config", "modu-da-ai");
const config = join(home, "api.json");
const launcher = join(home, "host.sh");

interface Config {
  key: string;
  port: number;
}

async function load(): Promise<Config | undefined> {
  try {
    return JSON.parse(await readFile(config, "utf8"));
  } catch {
    return undefined;
  }
}

// Chromium-based browsers read native host manifests from their own profile root.
const browsers = {
  darwin: [
    "Google/Chrome",
    "Google/Chrome Beta",
    "Google/Chrome Canary",
    "Chromium",
    "Microsoft Edge",
    "BraveSoftware/Brave-Browser",
    "Vivaldi",
    "Arc/User Data",
    "Aside",
  ],
  linux: [
    "google-chrome",
    "google-chrome-beta",
    "chromium",
    "microsoft-edge",
    "BraveSoftware/Brave-Browser",
    "vivaldi",
  ],
};

/** Every installed browser's host folder (the browser's data folder must already exist). */
async function hostDirs() {
  const h = homedir();
  const os = platform();
  if (os !== "darwin" && os !== "linux") throw Error("Only macOS and Linux are supported for now.");
  const base = os === "darwin" ? join(h, "Library", "Application Support") : join(h, ".config");
  const found: string[] = [];
  for (const b of browsers[os]) {
    try {
      await access(join(base, b));
      found.push(join(base, b, "NativeMessagingHosts"));
    } catch {}
  }
  return found;
}

function arg(name: string) {
  return process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
}

async function install() {
  const old = await load();
  const port = Number(arg("port") ?? old?.port ?? 8787);
  const cfg: Config = { key: old?.key ?? `sk-modu-${randomBytes(24).toString("hex")}`, port };
  const id = arg("id") ?? unpackedId(join(root, "dist"));
  await mkdir(home, { recursive: true, mode: 0o700 });
  await writeFile(config, `${JSON.stringify(cfg, null, 2)}\n`, { mode: 0o600 });
  await chmod(config, 0o600);
  // Chrome starts hosts with a minimal PATH, so point at this bun binary directly.
  await writeFile(
    launcher,
    `#!/bin/sh\nexec "${process.execPath}" "${join(here, "cli.ts")}" "$@"\n`,
    { mode: 0o755 },
  );
  await chmod(launcher, 0o755);
  const manifest = {
    name: NAME,
    description: "모두다아이 OpenAI-compatible local API",
    path: launcher,
    type: "stdio",
    allowed_origins: [`chrome-extension://${id}/`],
  };
  const dirs = await hostDirs();
  for (const dir of dirs) {
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, `${NAME}.json`), `${JSON.stringify(manifest, null, 2)}\n`);
  }
  console.log(`설치했어요. 확장 ID ${id}에서만 연결할 수 있어요.`);
  console.log(`등록한 폴더:\n${dirs.join("\n")}`);
  console.log(`주소: http://127.0.0.1:${port}/v1`);
  console.log(`API 키: ${config} 의 key (bun run api key 로 출력)`);
  console.log("API 빌드(bun run build:api)를 불러온 확장을 새로고침하면 연결돼요.");
}

async function uninstall() {
  for (const dir of await hostDirs()) await rm(join(dir, `${NAME}.json`), { force: true });
  console.log("네이티브 호스트 등록을 지웠어요. 키 파일은 남겨 뒀어요:", config);
}

async function native() {
  // stdout is the native messaging channel: send logs to stderr only.
  console.log = console.error;
  const cfg = await load();
  if (!cfg) {
    console.error(`No config at ${config}. Run: bun run api install`);
    process.exit(1);
  }
  const bridge = nativeBridge(process.stdin, process.stdout);
  const http = server({ key: cfg.key, port: cfg.port, bridge });
  http.on("error", (e) => {
    console.error("modu-da-ai api:", e.message);
    process.exit(1);
  });
  http.listen(cfg.port, "127.0.0.1", () =>
    console.error(`modu-da-ai api on http://127.0.0.1:${cfg.port}/v1`),
  );
  // Chrome closes stdin when the extension disconnects or the browser quits.
  process.stdin.on("end", () => process.exit(0));
}

const command = process.argv[2] ?? "";
if (process.argv.some((a) => a.startsWith("chrome-extension://"))) await native();
else if (command === "install") await install();
else if (command === "uninstall") await uninstall();
else if (command === "key")
  console.log((await load())?.key ?? "설치 전이에요: bun run api install");
else console.log("사용법: bun run api install [--id=확장ID] [--port=8787] | uninstall | key");
