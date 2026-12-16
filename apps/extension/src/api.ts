// Direct calls to each service's own web API, using the browser's existing login.
// No tab is opened and no cookie is read: the extension's host permissions let fetch()
// carry the user's session, and declarativeNetRequest sets the Origin/Referer each site expects.

export const DAUM = "https://ai.daum.net";
export const ADOT = "https://all.adot.ai";
export const KAKAO = "https://ai4all.kakao.com";
export const CHATKIT = "https://chatkit.kakao.com";

import type { Previous, Reply } from "@modu-da-ai/protocol";

export type { Previous, Reply };

type OnText = (partial: string) => void;

export class LoginError extends Error {}

/** Install header rules so requests from this extension look like they come from each site. */
export async function prepare() {
  if (typeof chrome === "undefined" || !chrome.declarativeNetRequest) return;
  // 이음큐브 rejects a bare-origin Referer ({"code":"referer"}); each site gets its own page path.
  const sites = [
    [new URL(DAUM).hostname, DAUM, `${DAUM}/moai?w=ai`],
    [new URL(ADOT).hostname, ADOT, `${ADOT}/modu/home`],
    [new URL(KAKAO).hostname, KAKAO, `${KAKAO}/chat`],
    [new URL(CHATKIT).hostname, KAKAO, `${KAKAO}/chat`],
  ];
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: sites.map((_, k) => k + 1),
    addRules: sites.map(([host, origin, referer], k) => ({
      id: k + 1,
      priority: 1,
      action: {
        type: "modifyHeaders" as chrome.declarativeNetRequest.RuleActionType,
        requestHeaders: [
          {
            header: "origin",
            operation: "set" as chrome.declarativeNetRequest.HeaderOperation,
            value: origin,
          },
          {
            header: "referer",
            operation: "set" as chrome.declarativeNetRequest.HeaderOperation,
            value: referer,
          },
        ],
      },
      condition: {
        requestDomains: [host],
        // The extension's own origin host: the ID in Chrome, a per-install UUID in Firefox.
        initiatorDomains: [new URL(chrome.runtime.getURL("")).hostname],
        resourceTypes: ["xmlhttprequest" as chrome.declarativeNetRequest.ResourceType],
      },
    })),
  });
}

async function call(url: string, init: RequestInit = {}) {
  const r = await fetch(url, { credentials: "include", ...init });
  if (r.status === 401 || r.status === 403) throw new LoginError(String(r.status));
  if (!r.ok) throw Error(`HTTP ${r.status}`);
  return r;
}

/** Server-sent events, tolerant of `data:` with or without a space and of missing `event:`. */
async function* events(r: Response) {
  if (!r.body) return;
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    buf += value ?? "";
    const chunks = buf.split(/\r?\n\r?\n/);
    buf = done ? "" : (chunks.pop() ?? "");
    for (const chunk of done ? chunks.concat(buf ? [buf] : []) : chunks) {
      let event = "";
      const data: string[] = [];
      for (const line of chunk.split(/\r?\n/)) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
      }
      if (!data.length) continue;
      try {
        // biome-ignore lint/suspicious/noExplicitAny: third-party event payloads.
        const json: any = JSON.parse(data.join("\n"));
        yield { event: event || json?.type || "", json };
      } catch {}
    }
    if (done) return;
  }
}

function uuidv7() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  let t = BigInt(Date.now());
  for (let i = 5; i >= 0; i--) {
    b[i] = Number(t & 0xffn);
    t >>= 8n;
  }
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// ── 이음큐브 (ai.daum.net) ──────────────────────────────────────────────
const daumHeaders = { "X-Requested-With": "XMLHttpRequest" };

/**
 * 이음큐브 also answers signed-out guests: its API succeeds, but the chat is not kept in any
 * account. The page is rendered with the login flag (`SF.iam.login`), so read it from there.
 */
export function daumSignedIn(html: string) {
  return /\biam\s*:\s*\{[^}]*?\blogin\s*:\s*true\b/.test(html);
}

let daumSeen = 0;
async function daumLogin() {
  if (Date.now() - daumSeen < 60_000) return true;
  const r = await fetch(`${DAUM}/moai?w=ai`, { credentials: "include" });
  const ok = r.ok && daumSignedIn(await r.text());
  daumSeen = ok ? Date.now() : 0;
  return ok;
}

type Sources = Record<string, { url?: string }>;
const CITE = /\[(?:cite-|\^)([\w.:-]+)\]/g;

/**
 * 이음큐브 marks citations as `[cite-1]` in the final text and `[^1]` in streamed parts; its page
 * turns them into source chips. Link each to its source, or drop it when the source is unknown.
 */
export function daumCites(text: string, sources: Sources = {}) {
  return text.replace(/(?:[ \t]*\[(?:cite-|\^)[\w.:-]+\])+/g, (run) => {
    const links = [...run.matchAll(CITE)]
      .map(([, id]) => {
        const url = sources[id]?.url;
        return url && /^https?:\/\//.test(url)
          ? `[\\[${id}\\]](<${url.replace(/[<>\s]/g, encodeURIComponent)}>)`
          : "";
      })
      .join("");
    return links ? ` ${links}` : "";
  });
}

/** Source lists ride along in the page document the stream patches (`sources: { "1": … }`). */
function gather(node: unknown, into: Sources, depth = 0) {
  if (!node || typeof node !== "object" || depth > 8) return;
  for (const [k, v] of Object.entries(node)) {
    if (k === "sources" && v && typeof v === "object" && !Array.isArray(v)) Object.assign(into, v);
    else gather(v, into, depth + 1);
  }
}

async function daum(prompt: string, prev: Previous, onText?: OnText): Promise<Reply> {
  if (!(await daumLogin())) throw new LoginError("signed out");
  const tid = prev.url ? new URL(prev.url).searchParams.get("tid") : null;
  const r = await call(`${DAUM}/ai/moai/stream?profile=AURORA_CHAT`, {
    method: "POST",
    headers: { ...daumHeaders, "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({
      q: prompt,
      turn: tid ? (prev.turn ?? 1) + 1 : 1,
      ...(tid ? { thread_id: tid } : {}),
      delivery: "delta",
      keep_running: true,
      client_message_id: crypto.randomUUID(),
    }),
  });
  let id = tid ?? undefined;
  let answer = "";
  let turn: number | undefined;
  // Partial text arrives as UI patches of Text components; keep them in order.
  const texts = new Map<string, string>();
  const sources: Sources = {};
  for await (const { event, json } of events(r)) {
    if (event === "thread" || event === "followup") id = json.thread_id ?? id;
    if (json?.aurora) gather(json.aurora, sources);
    if (event === "snapshot" && onText) {
      for (const p of json.aurora?.patches ?? []) {
        if (p.op === "upsert_component" && p.component?.component === "Text")
          texts.set(p.component.id, p.component.text ?? "");
        if (p.op === "remove_component") texts.delete(p.id);
      }
      const partial = [...texts.values()].filter(Boolean).join("\n\n");
      if (partial) onText(daumCites(partial, sources));
    }
    if (event === "thread.item.done" && json.item?.type === "assistant_message") {
      id = json.item.thread_id ?? id;
      turn = json.item.turn_seq;
      answer = (json.item.content ?? [])
        .filter((c: { type: string }) => c.type === "output_text")
        .map((c: { text: string }) => c.text)
        .join("");
    }
  }
  return {
    answer: daumCites(answer, sources),
    turn,
    url: id ? `${DAUM}/moai?w=ai&tid=${id}` : undefined,
  };
}

// ── 에이닷올 (all.adot.ai) ─────────────────────────────────────────────
const AGENT = "b2c_core_agent";
async function adot(prompt: string, prev: Previous, onText?: OnText): Promise<Reply> {
  let id = prev.url?.match(/\/modu\/chat\/([\da-f-]+)/i)?.[1];
  if (!id) {
    const c = await call(`${ADOT}/api/v1/conversations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id: AGENT }),
    });
    id = (await c.json()).id as string;
  }
  const url = `${ADOT}/modu/chat/${id}`;
  const r = await call(`${ADOT}/api/v1/events?agent_id=${AGENT}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({
      dialog_id: uuidv7(),
      metadata: { conversation_id: id, agent_id: AGENT },
      context: { client: { channel: "web" }, member: { is_guest: false } },
      message: { role: "user", content: [{ type: "text", text: prompt }] },
    }),
  });
  let answer = "";
  let final = "";
  for await (const { event, json } of events(r)) {
    // Progress lines ("살펴보고 있어요") arrive as block.message; the reply itself is block.delta.
    if (event === "block.delta") {
      for (const c of json.delta?.content ?? []) if (c.type === "text") answer += c.text;
      onText?.(answer);
    }
    if (event === "history")
      for (const m of json.history?.messages ?? [])
        for (const c of m.content ?? []) {
          const text = c.json?.payload?.message?.content;
          if (typeof text === "string") final = text;
        }
  }
  return { answer: final || answer, url };
}

// ── 톡톡박사 (ai4all.kakao.com → chatkit.kakao.com) ──────────────────────
let kakaoToken: { value: string; at: number } | undefined;
async function token(fresh = false) {
  if (!fresh && kakaoToken && Date.now() - kakaoToken.at < 10 * 60_000) return kakaoToken.value;
  const me = await (await call(`${KAKAO}/api/v1/users/me`)).json();
  if (typeof me?.accessToken !== "string") throw new LoginError("no token");
  kakaoToken = { value: me.accessToken, at: Date.now() };
  return kakaoToken.value;
}
async function chatkit(path: string, init: RequestInit = {}) {
  const go = async (fresh: boolean) =>
    fetch(`${CHATKIT}${path}`, {
      ...init,
      credentials: "omit",
      headers: { ...init.headers, Authorization: await token(fresh) },
    });
  let r = await go(false);
  if (r.status === 401 || r.status === 403) r = await go(true);
  if (r.status === 401 || r.status === 403) throw new LoginError(String(r.status));
  if (!r.ok) throw Error(`HTTP ${r.status}`);
  return r;
}
async function kakao(prompt: string, prev: Previous, onText?: OnText): Promise<Reply> {
  let id = prev.url?.match(/\/chat\/([\da-f-]+)/i)?.[1];
  if (!id) id = (await (await chatkit("/api/v1/threads", { method: "POST" })).json()).id as string;
  const url = `${KAKAO}/chat/${id}`;
  const r = await chatkit(`/api/v1/threads/${id}/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({ input: { prompt, metadata: { inputMode: "TEXT" } } }),
  });
  // Content parts can be "thinking" (model reasoning) or "text" (the reply). Show only text.
  const kinds = new Map<number, string>();
  const parts = new Map<number, string>();
  let answer = "";
  for await (const { json } of events(r)) {
    const u = json.update;
    if (json.type === "thread.item.updated" && u) {
      // The first tokens can arrive with the part itself or before it is announced:
      // keep every part's text and show only the parts known to be text.
      if (u.type === "assistant_message.content_part.added") {
        kinds.set(u.contentIndex, u.content?.type);
        if (typeof u.content?.text === "string" && !parts.has(u.contentIndex))
          parts.set(u.contentIndex, u.content.text);
      }
      if (u.type === "assistant_message.content_part.text_delta")
        parts.set(u.contentIndex, (parts.get(u.contentIndex) ?? "") + u.delta);
      if (u.type.startsWith("assistant_message.content_part.")) {
        const shown = [...parts]
          .filter(([k]) => kinds.get(k) === "text")
          .sort(([a], [b]) => a - b)
          .map(([, t]) => t)
          .join("");
        if (shown) onText?.(shown);
      }
    }
    if (json.type === "thread.item.done" && json.item?.type === "assistant_message")
      answer = (json.item.contents ?? [])
        .filter((c: { type: string }) => c.type === "text")
        .map((c: { text: string }) => c.text)
        .join("");
  }
  const text = [...parts].filter(([k]) => kinds.get(k) === "text").map(([, t]) => t);
  return { answer: answer || text.join(""), url };
}

const transports = [daum, adot, kakao];
export async function send(i: number, prompt: string, prev: Previous, onText?: OnText) {
  return transports[i](prompt, prev, onText);
}

/** Read the title the service generated for a thread. */
export async function title(i: number, url: string): Promise<string | undefined> {
  if (i === 0) {
    const id = new URL(url).searchParams.get("tid");
    if (!id) return;
    const r = await call(`${DAUM}/ai/moai/threads/${id}?profile=AURORA_CHAT`, {
      headers: daumHeaders,
    });
    return (await r.json())?.data?.title ?? undefined;
  }
  const id = url.split("/").pop();
  if (!id) return;
  if (i === 1)
    return (await (await call(`${ADOT}/api/v1/conversations/${id}`)).json())?.title ?? undefined;
  return (await (await chatkit(`/api/v1/threads/${id}`)).json())?.title ?? undefined;
}

/** Can this browser's login reach the service API? */
export async function reachable(i: number) {
  try {
    if (i === 0) {
      daumSeen = 0;
      return await daumLogin();
    }
    if (i === 1)
      return (
        await fetch(`${ADOT}/api/v1/conversations?agent_id=${AGENT}`, { credentials: "include" })
      ).ok;
    return !!(await token(true));
  } catch {
    return false;
  }
}
