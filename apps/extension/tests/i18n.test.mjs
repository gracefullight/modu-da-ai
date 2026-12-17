import { afterEach, expect, test } from "vitest";
import { limits, validation } from "#src/attachments.ts";
import { errorText, LANGS, messages, resolveLang, uiLanguage } from "#src/i18n.ts";

const { ko, en } = messages;
const hangul = /[ㄱ-ㆎ가-힣]/;

// Same keys and the same kind of value (text, function and its arity, list length) per language.
function shape(v) {
  if (typeof v === "function") return `fn/${v.length}`;
  if (Array.isArray(v)) return v.map(shape);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, shape(v[k])]),
    );
  return typeof v;
}
// Every visible string, calling each message function with sample arguments.
function texts(v, path = "") {
  if (typeof v === "string") return [[path, v]];
  if (typeof v === "function") return [[path, v(...Array(v.length).fill(3))]];
  return Object.entries(v).flatMap(([k, x]) => texts(x, `${path}.${k}`));
}

const realChrome = globalThis.chrome;
afterEach(() => {
  globalThis.chrome = realChrome;
});

test("Korean and English dictionaries have the same keys and shapes", () => {
  expect(shape(en)).toEqual(shape(ko));
  expect(Object.keys(messages)).toEqual(LANGS.map(([l]) => l));
  expect(LANGS.map(([, name]) => name)).toEqual(["한국어", "English"]);
});

test("every string is filled in, and English has no Korean left in it", () => {
  const all = [...texts(ko), ...texts(en)];
  expect(all.length).toBeGreaterThan(200);
  expect(all.filter(([, s]) => typeof s !== "string" || !s.trim())).toEqual([]);
  expect(texts(en).filter(([, s]) => hangul.test(s))).toEqual([]);
  expect(texts(ko).filter(([, s]) => hangul.test(s)).length).toBeGreaterThan(150);
});

test("brand names match the intro site", () => {
  expect(ko.services).toEqual(["이음큐브", "에이닷올", "톡톡박사"]);
  expect(en.services).toEqual(["EeumCube", "A.ll", "Dr. TalkTalk"]);
  expect(en.appName).toBe("Modu Da AI");
  expect(ko.appName).toBe("모두다아이");
});

test("Korean copy stays as it was before English was added", () => {
  expect(ko.heroTitle).toBe("한 번 물으면 세 AI가 답해요");
  expect(ko.sendTo(3)).toBe("3곳에 전송");
  expect(ko.allAnswered(2)).toBe("2곳 모두 답변");
  expect(ko.seconds(1.24)).toBe("1.2초");
  expect(en.sendTo(1)).toBe("Send to 1 AI");
  expect(en.sendTo(3)).toBe("Send to 3 AIs");
  expect(en.duration(75)).toBe("1m 15.0s");
});

test("saved error codes render in the current language; older text stays as saved", () => {
  expect(errorText(en, 2, { code: "login" })).toBe(
    "You're not signed in to Dr. TalkTalk. Sign in on the site, then send again.",
  );
  expect(errorText(ko, 2, { code: "login" })).toContain("톡톡박사에 로그인돼 있지 않아요");
  expect(errorText(en, 0, { error: "예전 오류" })).toBe("예전 오류");
  expect(errorText(en, 0, {})).toBeUndefined();
});

test("Chrome's UI language picks the default; a saved choice wins", () => {
  expect(resolveLang(null, "ko")).toBe("ko");
  expect(resolveLang(null, "ko-KR")).toBe("ko");
  expect(resolveLang(undefined, "ko_KR")).toBe("ko");
  expect(resolveLang(null, "en-US")).toBe("en");
  expect(resolveLang(null, "ja")).toBe("en");
  expect(resolveLang(null, "kok")).toBe("en");
  expect(resolveLang(null, "")).toBe("en");
  expect(resolveLang("en", "ko-KR")).toBe("en");
  expect(resolveLang("ko", "en-US")).toBe("ko");
  expect(resolveLang("fr", "ko-KR")).toBe("ko");
});

test("UI language comes from chrome.i18n, with a fallback when it is missing", () => {
  globalThis.chrome = { i18n: { getUILanguage: () => "ko-KR" } };
  expect(uiLanguage()).toBe("ko-KR");
  expect(resolveLang(null)).toBe("ko");
  expect(resolveLang("en")).toBe("en");
  globalThis.chrome = { i18n: { getUILanguage: () => "en-GB" } };
  expect(resolveLang(null)).toBe("en");
  globalThis.chrome = { runtime: {} };
  expect(uiLanguage()).toBe(globalThis.navigator?.language ?? "");
  globalThis.chrome = undefined;
  expect(uiLanguage()).toBe(globalThis.navigator?.language ?? "");
  globalThis.chrome = {
    i18n: {
      getUILanguage: () => {
        throw Error("no i18n");
      },
    },
  };
  expect(uiLanguage()).toBe("");
});

test("attachment checks speak the UI language", () => {
  const f = (name, size) => ({ name, size });
  expect(limits(2, [f("a.pdf", 1), f("b.pdf", 1)], en)).toBe("One file at a time.");
  expect(limits(2, [f("a.pdf", 1), f("b.pdf", 1)])).toBe("한 번에 1개만 첨부할 수 있어요.");
  expect(validation([f("notes.txt", 1)], [true, false, false], en.services, en)).toEqual([
    "EeumCube: notes.txt: file type not supported.",
  ]);
});
