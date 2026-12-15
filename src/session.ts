import type { Upload } from "./attachments";
export const services = [
  { name: "이음큐브", home: "https://ai.daum.net/moai?w=ai", color: "#1556bc" },
  { name: "에이닷올", home: "https://all.adot.ai/modu/home", color: "#7040bc" },
  { name: "톡톡박사", home: "https://ai4all.kakao.com/chat", color: "#926000" },
];
export interface Result {
  answer?: string;
  error?: string;
  url?: string;
  pending?: boolean;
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
  const open = await chrome.tabs.query({});
  const states = await Promise.all(open.map((t) => (t.id ? probe(t.id) : undefined)));
  return services.map((s) =>
    states.some((x) => x?.ready && x.url.startsWith(`${new URL(s.home).origin}/`)),
  );
}
function threadId(i: number, url: string) {
  const u = new URL(url);
  return i === 0 ? u.searchParams.get("tid") : u.pathname.split("/").pop();
}
/** Poll one service for the title it generated for this thread. Read-only. */
export async function serviceTitle(room: Room, i: number, url?: string) {
  const normalized = thread(i, url);
  if (!extension || !normalized) return;
  const id = threadId(i, normalized);
  if (!id) return;
  const origin = new URL(services[i].home).origin;
  for (const wait of [800, 1500, 2500, 4000, 6000]) {
    await pause(wait);
    const own = tabs.get(`${room.id}:${i}`);
    const ids = own ? [own] : [];
    if (!own)
      try {
        // Without host permissions tab.url is hidden, so ask each bridge where it is.
        const open = await chrome.tabs.query({});
        for (const t of open)
          if (t.id && t.id !== own && (await probe(t.id))?.url.startsWith(`${origin}/`))
            ids.push(t.id);
      } catch {}
    for (const tab of ids) {
      try {
        const reply = (await chrome.tabs.sendMessage(tab, { type: "title", id })) as {
          title?: string;
        };
        if (reply?.title) return reply.title;
      } catch {}
    }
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
): Promise<Result> {
  if (!extension) return { error: "Chrome 확장 프로그램에서 전송할 수 있어요." };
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
    if (!(await ready(id, i, expected)))
      return {
        error: "입력창을 찾지 못했어요. 원본 탭을 열어 로그인 상태를 확인하세요.",
        url: expected,
      };
    let reply: Result;
    try {
      reply = await chrome.tabs.sendMessage(id, { type: "ask", prompt, fresh: !expected, files });
    } catch {
      await pause(650);
      for (let n = 0; n < 30; n++) {
        if ((await probe(id))?.ready) break;
        await pause(400);
      }
      reply = await chrome.tabs.sendMessage(id, { type: "resume", prompt });
    }
    const url = thread(i, reply?.url) ?? thread(i, (await probe(id))?.url) ?? expected;
    if (reply?.answer)
      return {
        answer: reply.answer,
        url,
        error: url ? undefined : "원본 주소가 없어 다음 질문은 새 대화로 시작합니다.",
      };
    return { error: reply?.error || "답변을 불러오지 못했어요. 원본 탭을 확인하세요.", url };
  } catch {
    return {
      error: "탭 연결이 끊겼어요. 중복 전송을 막기 위해 다시 보내지 않았어요.",
      url: id ? (thread(i, (await probe(id))?.url) ?? expected) : expected,
    };
  }
}
