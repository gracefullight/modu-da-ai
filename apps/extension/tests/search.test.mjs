import { expect, test } from "vitest";
import { index, search, terms } from "#src/search.ts";

const room = (id, title, turns = [], extra = {}) => ({
  id,
  title,
  updated: Number(id),
  turns: turns.map(([prompt, answers = []], n) => ({
    id: `${id}-${n}`,
    prompt,
    results: Object.fromEntries(answers.map((answer, i) => [i, { answer }])),
  })),
  ...extra,
});

const rooms = [
  room("1", "여행 계획", [["제주 2박 3일 일정 짜 줘", ["첫째 날은 성산일출봉에 가세요."]]]),
  room("2", "서울 인구 통계", [["서울 인구는?", ["서울 인구는 약 940만 명입니다."]]]),
  room("3", "코드 검토", [["이 함수 고쳐 줘", ["useEffect 의존성 배열에 id를 넣으세요."]]], {
    pin: true,
  }),
  room("4", "잡담", [["오늘 뭐 먹지", ["서울에서는 냉면이 유명해요."]]]),
];
const docs = index(rooms);
const ids = (q) => search(docs, q).map((h) => h.room.id);

test("empty query keeps pinned first, then most recent", () => {
  expect(ids("")).toEqual(["3", "4", "2", "1"]);
  expect(terms("  Seoul  seoul 인구 ")).toEqual(["seoul", "인구"]);
});

test("answers are searched and shown as a snippet", () => {
  expect(ids("성산일출봉")).toEqual(["1"]);
  const [hit] = search(docs, "의존성");
  expect(hit.room.id).toBe("3");
  expect(hit.snippet.field).toBe("answer");
  expect(hit.snippet.parts.map((p) => p.text).join("")).toContain("useEffect 의존성 배열");
  expect(hit.snippet.parts.filter((p) => p.hit).map((p) => p.text)).toEqual(["의존성"]);
});

test("every search word is marked in the snippet", () => {
  const [hit] = search(docs, "배열 의존성");
  expect(hit.snippet.parts.filter((p) => p.hit).map((p) => p.text)).toEqual(["의존성", "배열"]);
});

test("every word must match, in any order", () => {
  expect(ids("인구 서울")).toEqual(["2"]);
  expect(ids("서울 냉면")).toEqual(["4"]);
  expect(ids("서울 제주")).toEqual([]);
});

test("spacing differences still match", () => {
  expect(ids("서울인구")).toEqual(["2"]);
  expect(ids("성산 일출봉")).toEqual(["1"]);
});

test("a title match ranks above an answer match", () => {
  expect(ids("서울")).toEqual(["2", "4"]);
  expect(search(docs, "서울")[0].snippet).toBeUndefined();
  expect(ids("USEEFFECT")).toEqual(["3"]);
});
