// OpenAI Chat Completions ↔ '모두의 AI' threads. Pure functions shared by the extension
// (apps/extension) and the local API host (packages/api): no Node, no chrome.*.

/** One service answer, as returned by the extension's send(). */
export interface Reply {
  answer?: string;
  error?: string;
  url?: string;
  /** 이음큐브 turn number of this answer, used for the next follow-up. */
  turn?: number;
}
/** Where a follow-up continues: the service thread URL and, for 이음큐브, its turn. */
export interface Previous {
  url?: string;
  turn?: number;
}

export const models = [
  { id: "eumcube", service: 0, name: "이음큐브", owner: "kt" },
  { id: "adotall", service: 1, name: "에이닷올", owner: "skt" },
  { id: "toktokbaksa", service: 2, name: "톡톡박사", owner: "kakao" },
] as const;

/** Service index for a model id; also accepts the Korean service name. */
export function serviceOf(model: unknown) {
  if (typeof model !== "string") return;
  const m = model.trim().toLowerCase();
  return models.find((x) => x.id === m || x.name === model.trim())?.service;
}

export interface Line {
  role: "system" | "user" | "assistant";
  text: string;
}

export class RequestError extends Error {
  constructor(
    message: string,
    readonly param?: string,
  ) {
    super(message);
  }
}

function textOf(content: unknown, at: number) {
  if (typeof content === "string") return content;
  if (content == null) return "";
  if (!Array.isArray(content))
    throw new RequestError("content must be a string or an array", `messages[${at}].content`);
  return content
    .map((part) => {
      if (part?.type === "text" && typeof part.text === "string") return part.text;
      throw new RequestError("only text content parts are supported", `messages[${at}].content`);
    })
    .join("\n");
}

/** Normalize OpenAI messages; developer messages count as system instructions. */
export function lines(messages: unknown): Line[] {
  if (!Array.isArray(messages) || !messages.length)
    throw new RequestError("messages must be a non-empty array", "messages");
  const out = messages.map((m, at): Line => {
    const role = m?.role === "developer" ? "system" : m?.role;
    if (role !== "system" && role !== "user" && role !== "assistant")
      throw new RequestError(`unsupported role: ${String(m?.role)}`, `messages[${at}].role`);
    return { role, text: textOf(m.content, at).trim() };
  });
  const last = out.at(-1);
  if (last?.role !== "user" || !last.text)
    throw new RequestError("the last message must be a non-empty user message", "messages");
  return out;
}

/** Stable key for a conversation prefix; the host hashes it. */
export function key(model: number, history: Line[]) {
  return JSON.stringify([model, history.map((l) => [l.role, l.text.trim()])]);
}

/**
 * One prompt for a service that has not seen this conversation: instructions and earlier
 * turns are written out, followed by the question.
 */
export function compose(history: Line[], question: string) {
  if (!history.length) return question;
  const system = history.filter((l) => l.role === "system" && l.text).map((l) => l.text);
  const turns = history
    .filter((l) => l.role !== "system" && l.text)
    .map((l) => `${l.role === "user" ? "사용자" : "AI"}: ${l.text}`);
  const parts: string[] = [];
  if (system.length) parts.push(`[지시]\n${system.join("\n\n")}`);
  if (turns.length) parts.push(`[이전 대화]\n${turns.join("\n\n")}`);
  if (!parts.length) return question;
  parts.push(`[질문]\n${question}`);
  return parts.join("\n\n");
}

/** Text to append to what was already streamed; empty when the service rewrote earlier text. */
export function delta(sent: string, partial: string) {
  return partial.startsWith(sent) ? partial.slice(sent.length) : "";
}

export interface Plan {
  service: number;
  prompt: string;
  prev: Previous;
  /** Conversation so far, ending with the user question; store the reply under it. */
  history: Line[];
}

/** Decide what to send: continue a known thread with the last question, or start a new one. */
export function plan(body: unknown, find: (key: string) => Previous | undefined): Plan {
  if (typeof body !== "object" || body === null) throw new RequestError("body must be JSON");
  const { model, messages, n } = body as Record<string, unknown>;
  const service = serviceOf(model);
  if (service === undefined)
    throw new RequestError(
      `unknown model; use one of ${models.map((m) => m.id).join(", ")}`,
      "model",
    );
  if (n !== undefined && n !== 1) throw new RequestError("only n=1 is supported", "n");
  const history = lines(messages);
  const earlier = history.slice(0, -1);
  const question = history[history.length - 1].text;
  const prev = earlier.length ? find(key(service, earlier)) : undefined;
  return prev
    ? { service, prompt: question, prev, history }
    : { service, prompt: compose(earlier, question), prev: {}, history };
}

/** Thread to remember after a reply, keyed by the conversation including that reply. */
export function remember(p: Plan, reply: Reply, answers: string[]) {
  if (!reply.url) return [];
  const value: Previous = { url: reply.url, turn: reply.turn };
  return [...new Set(answers.map((a) => a.trim()).filter(Boolean))].map((answer) => ({
    key: key(p.service, [...p.history, { role: "assistant", text: answer }]),
    value,
  }));
}

export function modelId(service: number) {
  return models[service].id;
}

export function completion(id: string, service: number, created: number, answer: string) {
  return {
    id,
    object: "chat.completion",
    created,
    model: modelId(service),
    choices: [
      {
        index: 0,
        message: { role: "assistant", content: answer },
        finish_reason: "stop",
        logprobs: null,
      },
    ],
    usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
  };
}

export function chunk(
  id: string,
  service: number,
  created: number,
  delta: { role?: "assistant"; content?: string },
  finish: "stop" | null = null,
) {
  return {
    id,
    object: "chat.completion.chunk",
    created,
    model: modelId(service),
    choices: [{ index: 0, delta, finish_reason: finish, logprobs: null }],
  };
}

export function failure(message: string, type: string, code?: string, param?: string) {
  return { error: { message, type, param: param ?? null, code: code ?? null } };
}

/** Messages between the extension (apps/extension/src/gateway.ts) and the local host (packages/api). */
export type ToExtension =
  | { id: string; type: "send"; service: number; prompt: string; prev: Previous }
  | { id: string; type: "status" };
export type FromExtension =
  | { type: "hello"; version: string }
  | { id: string; type: "text"; partial: string }
  | { id: string; type: "done"; reply: Reply }
  | { id: string; type: "error"; login: boolean; message: string }
  | { id: string; type: "status"; reachable: boolean[] };
