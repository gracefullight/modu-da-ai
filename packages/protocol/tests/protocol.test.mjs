import { expect, test } from "vitest";
import { compose, delta, key, plan, RequestError, remember, serviceOf } from "#src/index.ts";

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
