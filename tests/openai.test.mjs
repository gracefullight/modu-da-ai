import { createServer as tcp } from "node:net";
import { PassThrough } from "node:stream";
import { afterEach, expect, test } from "vitest";
import { frame, nativeBridge, reader, server, unpackedId } from "#api/host.ts";
import { compose, delta, key, plan, RequestError, remember, serviceOf } from "#src/openai.ts";

const user = (content) => ({ role: "user", content });
const none = () => undefined;

test("model ids and Korean names pick a service", () => {
  expect([serviceOf("eumcube"), serviceOf("adotall"), serviceOf("톡톡박사")]).toEqual([0, 1, 2]);
  expect(serviceOf("gpt-4o")).toBeUndefined();
  expect(() => plan({ model: "gpt-4o", messages: [user("hi")] }, none)).toThrow(RequestError);
});

test("a first question is sent as is; history and instructions are written out", () => {
  expect(plan({ model: "eumcube", messages: [user("안녕")] }, none)).toMatchObject({
    service: 0,
    prompt: "안녕",
    prev: {},
  });
  const p = plan(
    {
      model: "adotall",
      messages: [
        { role: "developer", content: "짧게 답해" },
        user([{ type: "text", text: "수도는?" }]),
        { role: "assistant", content: "서울" },
        user("인구는?"),
      ],
    },
    none,
  );
  expect(p.prompt).toBe(
    "[지시]\n짧게 답해\n\n[이전 대화]\n사용자: 수도는?\n\nAI: 서울\n\n[질문]\n인구는?",
  );
  expect(compose([], "q")).toBe("q");
});

test("a follow-up to a remembered answer continues the same thread with only the question", () => {
  const first = plan({ model: "toktokbaksa", messages: [user("수도는?")] }, none);
  const store = new Map(
    remember(first, { answer: "서울", url: "https://ai4all.kakao.com/chat/abc" }, ["서울 "]).map(
      (e) => [e.key, e.value],
    ),
  );
  const next = plan(
    {
      model: "toktokbaksa",
      messages: [user("수도는?"), { role: "assistant", content: "서울" }, user("인구는?")],
    },
    (k) => store.get(k),
  );
  expect(next).toMatchObject({
    prompt: "인구는?",
    prev: { url: "https://ai4all.kakao.com/chat/abc" },
  });
  expect(key(2, [{ role: "user", text: " a " }])).toBe(key(2, [{ role: "user", text: "a" }]));
});

test("bad requests are rejected", () => {
  for (const body of [
    { model: "eumcube", messages: [] },
    { model: "eumcube", messages: [{ role: "assistant", content: "x" }] },
    { model: "eumcube", messages: [{ role: "tool", content: "x" }] },
    { model: "eumcube", messages: [user([{ type: "image_url", image_url: { url: "x" } }])] },
    { model: "eumcube", messages: [user("x")], n: 2 },
  ])
    expect(() => plan(body, none)).toThrow(RequestError);
});

test("streaming deltas only append", () => {
  expect(delta("안녕", "안녕하세요")).toBe("하세요");
  expect(delta("안녕", "반가워요")).toBe("");
});

test("native messaging frames round-trip, split across reads", () => {
  const got = [];
  const read = reader((m) => got.push(m));
  const bytes = Buffer.concat([frame({ a: "한글" }), frame({ b: 2 })]);
  read(bytes.subarray(0, 3));
  read(bytes.subarray(3, 11));
  read(bytes.subarray(11));
  expect(got).toEqual([{ a: "한글" }, { b: 2 }]);
});

test("unpacked extension ID matches Chrome's scheme", () => {
  expect(unpackedId("/Users/gracefullight/workspace/modu-da-ai/dist")).toBe(
    "jemdnekkjghbkagfelglhlkappkimnfg",
  );
});

// ── HTTP server against a fake extension ────────────────────────────────────────────
const KEY = "sk-modu-test";
let http;
afterEach(() => http?.close());

function free() {
  return new Promise((resolve) => {
    const s = tcp().listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

/** Fake extension: answers each send with two partials and a final reply. */
function fake(script) {
  const sent = [];
  return {
    sent,
    connected: () => true,
    request(message, on) {
      sent.push(message);
      queueMicrotask(() => {
        for (const m of script(message)) if (on({ id: message.id, ...m })) break;
      });
      return () => {};
    },
  };
}

async function start(bridge) {
  const port = await free();
  http = server({ key: KEY, port, bridge, now: () => 1 });
  await new Promise((resolve) => http.listen(port, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${port}`;
  return (path, init = {}) =>
    fetch(base + path, {
      ...init,
      headers: {
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    });
}

const answer = (message) =>
  message.type === "status"
    ? [{ type: "status", reachable: [true, false, true] }]
    : [
        { type: "text", partial: "서" },
        { type: "text", partial: "서울" },
        { type: "done", reply: { answer: "서울입니다", url: "https://all.adot.ai/modu/chat/1" } },
      ];

test("requests need the key and a local Host", async () => {
  const call = await start(fake(answer));
  expect((await call("/v1/models", { headers: { Authorization: "Bearer nope" } })).status).toBe(
    401,
  );
  expect((await call("/v1/models", { headers: { Origin: "https://evil.example" } })).status).toBe(
    403,
  );
  const list = await (await call("/v1/models")).json();
  expect(list.data.map((m) => m.id)).toEqual(["eumcube", "adotall", "toktokbaksa"]);
  const health = await (await call("/health")).json();
  expect(health.services.map((s) => s.logged_in)).toEqual([true, false, true]);
});

test("chat completions, then a follow-up in the same thread", async () => {
  const bridge = fake(answer);
  const call = await start(bridge);
  const post = (messages, extra = {}) =>
    call("/v1/chat/completions", {
      method: "POST",
      body: JSON.stringify({ model: "adotall", messages, ...extra }),
    });
  const r = await post([user("수도는?")]);
  const done = await r.json();
  expect(done.choices[0].message).toEqual({ role: "assistant", content: "서울입니다" });
  expect(r.headers.get("x-modu-thread")).toBe("https://all.adot.ai/modu/chat/1");

  const s = await post(
    [user("수도는?"), { role: "assistant", content: "서울입니다" }, user("인구는?")],
    { stream: true },
  );
  expect(s.headers.get("content-type")).toContain("text/event-stream");
  const events = (await s.text())
    .split("\n\n")
    .filter(Boolean)
    .map((e) => e.replace(/^data: /, ""));
  expect(events.at(-1)).toBe("[DONE]");
  const text = events
    .slice(0, -1)
    .map((e) => JSON.parse(e).choices[0].delta.content ?? "")
    .join("");
  expect(text).toBe("서울입니다");
  expect(bridge.sent[1]).toMatchObject({
    service: 1,
    prompt: "인구는?",
    prev: { url: "https://all.adot.ai/modu/chat/1" },
  });
});

test("service login and bad JSON errors use the OpenAI error shape", async () => {
  const call = await start(fake(() => [{ type: "error", login: true, message: "401" }]));
  const r = await call("/v1/chat/completions", {
    method: "POST",
    body: JSON.stringify({ model: "eumcube", messages: [user("x")] }),
  });
  expect(r.status).toBe(401);
  expect((await r.json()).error.code).toBe("service_login_required");
  const bad = await call("/v1/chat/completions", { method: "POST", body: "{" });
  expect(bad.status).toBe(400);
});

test("native bridge waits for the extension's hello", () => {
  const input = new PassThrough();
  const output = new PassThrough();
  const bridge = nativeBridge(input, output);
  expect(bridge.connected()).toBe(false);
  input.write(frame({ type: "hello", version: "0.4.6" }));
  expect(bridge.connected()).toBe(true);
});
