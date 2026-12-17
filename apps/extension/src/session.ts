import { LoginError, prepare, reachable, send, title } from "@/api";
import type { Upload } from "@/attachments";
import { type ErrorCode, type Lang, messages } from "@/i18n";
export const services = [
  { name: "이음큐브", home: "https://ai.daum.net/moai?w=ai", color: "#1556bc" },
  { name: "에이닷올", home: "https://all.adot.ai/modu/home", color: "#7040bc" },
  { name: "톡톡박사", home: "https://ai4all.kakao.com/chat", color: "#926000" },
];
export interface Result {
  answer?: string;
  error?: string;
  /** Known failure, shown in the current UI language. `error` keeps the text for older readers. */
  code?: ErrorCode;
  url?: string;
  pending?: boolean;
  /** 이음큐브 turn number, so the next follow-up continues the same thread. */
  turn?: number;
  started?: number;
  ended?: number;
}
export interface Turn {
  filenames?: string[];
  id: string;
  prompt: string;
  results: Record<number, Result>;
  started?: number;
  settled?: number;
}
export interface Room {
  id: string;
  title: string;
  /** The user renamed the room; never replace the title automatically. */
  named?: boolean;
  /** Index of the service whose generated title the room uses. */
  auto?: number;
  /** Every title a service generated for this room, by service index. Offered when renaming. */
  titles?: Record<number, string>;
  updated: number;
  turns: Turn[];
  pin?: boolean;
}
export const extension = typeof chrome !== "undefined" && !!chrome.runtime?.id;
export function thread(i: number, raw?: string) {
  if (!raw) return;
  try {
    const u = new URL(raw);
    if (u.origin !== new URL(services[i].home).origin) return;
    if (i === 0) {
      const id = u.searchParams.get("tid");
      if (u.pathname === "/moai" && id && /^[\da-f-]{16,64}$/i.test(id))
        return `${services[0].home}&tid=${id}`;
    } else if (
      (i === 1 ? /^\/modu\/chat\/[\da-f-]{16,64}$/i : /^\/chat\/[\da-f-]{16,64}$/i).test(u.pathname)
    )
      return u.origin + u.pathname;
  } catch {
    return;
  }
}
export function previous(room: Room, i: number) {
  for (const t of [...room.turns].reverse()) {
    const r = t.results[i];
    if (r?.url) return thread(i, r.url);
  }
}
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const tabs = new Map<string, number>();
async function probe(id: number) {
  try {
    return (await chrome.tabs.sendMessage(id, { type: "status" })) as {
      ready: boolean;
      url: string;
    };
  } catch {
    return undefined;
  }
}
export async function status() {
  if (!extension) return services.map(() => false);
  await prepare();
  return Promise.all(services.map((_, i) => reachable(i)));
}
/** Poll one service for the title it generated for this thread. Read-only. */
export async function serviceTitle(_room: Room, i: number, url?: string) {
  const normalized = thread(i, url);
  if (!extension || !normalized) return;
  for (const wait of [600, 1200, 2500, 4000, 6000]) {
    await pause(wait);
    try {
      const name = (await title(i, normalized))?.trim();
      if (name) return name;
    } catch {}
  }
}
export async function openSite(i: number, url?: string) {
  const dest = thread(i, url) ?? services[i].home;
  if (extension) await chrome.tabs.create({ url: dest });
  else window.open(dest, "_blank", "noopener,noreferrer");
}
async function ready(id: number, i: number, expected?: string) {
  for (let n = 0; n < 42; n++) {
    const s = await probe(id);
    if (
      s?.ready &&
      s.url.startsWith(`${new URL(services[i].home).origin}/`) &&
      (expected ? thread(i, s.url) === expected : !thread(i, s.url))
    )
      return true;
    await pause(400);
  }
  return false;
}
export async function ask(
  room: Room,
  i: number,
  prompt: string,
  files: Upload[] = [],
  onText?: (partial: string) => void,
  lang: Lang = "ko",
): Promise<Result> {
  const fail = (code: ErrorCode, url?: string): Result => ({
    code,
    error: messages[lang].errors[code].replace("{service}", messages[lang].services[i]),
    url,
  });
  if (!extension) return fail("extensionOnly");
  if (files.length) return viaTab(room, i, prompt, files, lang, fail);
  const url = previous(room, i);
  const turn = [...room.turns].reverse().find((t) => t.results[i]?.turn)?.results[i].turn;
  try {
    await prepare();
    const reply = await send(i, prompt, { url, turn }, onText);
    const next = thread(i, reply.url) ?? url;
    if (reply.answer) return { answer: reply.answer, url: next, turn: reply.turn };
    return fail("empty", next);
  } catch (e) {
    return fail(e instanceof LoginError ? "login" : "dropped", url);
  }
}
/** File uploads still go through the site's own composer in a background tab. */
async function viaTab(
  room: Room,
  i: number,
  prompt: string,
  files: Upload[],
  lang: Lang,
  fail: (code: ErrorCode, url?: string) => Result,
): Promise<Result> {
  const expected = previous(room, i);
  const key = `${room.id}:${i}`;
  let id = tabs.get(key);
  try {
    if (!id || !expected || thread(i, (await probe(id))?.url) !== expected) {
      const tab = await chrome.tabs.create({ active: false, url: expected ?? services[i].home });
      id = tab.id;
      if (!id) throw Error();
      tabs.set(key, id);
    }
    if (!(await ready(id, i, expected))) return fail("noEditor", expected);
    let reply: Result;
    try {
      reply = await chrome.tabs.sendMessage(id, {
        type: "ask",
        prompt,
        fresh: !expected,
        files,
        lang,
      });
    } catch {
      await pause(650);
      for (let n = 0; n < 30; n++) {
        if ((await probe(id))?.ready) break;
        await pause(400);
      }
      reply = await chrome.tabs.sendMessage(id, { type: "resume", prompt, lang });
    }
    const url = thread(i, reply?.url) ?? thread(i, (await probe(id))?.url) ?? expected;
    if (reply?.answer)
      return url ? { answer: reply.answer, url } : { ...fail("noThread"), answer: reply.answer };
    return reply?.error ? { error: reply.error, url } : fail("noReply", url);
  } catch {
    return fail("tabLost", id ? (thread(i, (await probe(id))?.url) ?? expected) : expected);
  }
}
