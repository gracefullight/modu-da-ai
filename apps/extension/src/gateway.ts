// Local OpenAI-compatible API (opt-in build only, see packages/api/README.md).
// The native host (packages/api) serves HTTP on 127.0.0.1 and forwards each request here;
// the extension calls the services with the browser's own login, exactly like the UI does.
// Cookies and tokens never leave the browser: only prompts and answers cross the port.

import type { FromExtension, ToExtension } from "@modu-da-ai/protocol";
import { LoginError, prepare, reachable, send } from "@/api";

export const HOST = "dev.gracefullight.modu_da_ai";
let port: chrome.runtime.Port | undefined;
let retry = 0;

function post(message: FromExtension) {
  try {
    port?.postMessage(message);
  } catch {}
}

async function handle(message: ToExtension) {
  if (message.type === "status") {
    await prepare();
    const ok = await Promise.all([0, 1, 2].map((i) => reachable(i)));
    post({ id: message.id, type: "status", reachable: ok });
    return;
  }
  // Answers can be long; send the newest partial at most every 80ms.
  let latest = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    timer = undefined;
    post({ id: message.id, type: "text", partial: latest });
  };
  try {
    await prepare();
    const reply = await send(message.service, message.prompt, message.prev, (partial) => {
      latest = partial;
      timer ??= setTimeout(flush, 80);
    });
    clearTimeout(timer);
    post({ id: message.id, type: "done", reply });
  } catch (e) {
    clearTimeout(timer);
    post({
      id: message.id,
      type: "error",
      login: e instanceof LoginError,
      message: e instanceof Error ? e.message : String(e),
    });
  }
}

/** Connect to the native host. An open native port also keeps the service worker alive. */
export function connect() {
  if (port) return;
  try {
    port = chrome.runtime.connectNative(HOST);
  } catch {
    return;
  }
  port.onMessage.addListener((m: ToExtension) => {
    retry = 0;
    void handle(m);
  });
  port.onDisconnect.addListener(() => {
    const why = chrome.runtime.lastError?.message ?? "";
    port = undefined;
    // Host not installed or this extension not allowed: wait for the next service worker start.
    if (/not found|forbidden/i.test(why) || retry >= 6) return;
    setTimeout(connect, 2000 * 2 ** retry++);
  });
  post({ type: "hello", version: chrome.runtime.getManifest().version });
}
