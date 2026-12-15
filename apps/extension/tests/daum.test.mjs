import { expect, test } from "vitest";
import { daumCites, daumSignedIn } from "#src/api.ts";

// The flag block as 이음큐브 renders it (user fields trimmed).
const page = (login) => `var SF = {
phase: "prod",
iam: {
clean: false, 
geo: false, 
login: ${login},
age_over_14: "A", 
loginUrl: "https:\\/\\/logins.daum.net\\/accounts\\/loginform.do",
}
};`;

test("이음큐브 guest pages are not a login", () => {
  expect(daumSignedIn(page(true))).toBe(true);
  expect(daumSignedIn(page(false))).toBe(false);
  expect(daumSignedIn("<html>점검 중</html>")).toBe(false);
});

test("이음큐브 citation markers become source links or disappear", () => {
  const sources = { 1: { url: "https://news.example/a" }, 9: { url: "https://news.example/b c" } };
  expect(daumCites("하락했습니다. [cite-1][cite-9]\n\n## 다음", sources)).toBe(
    "하락했습니다. [\\[1\\]](<https://news.example/a>)[\\[9\\]](<https://news.example/b%20c>)\n\n## 다음",
  );
  expect(daumCites("멈췄습니다.[^1] 그리고[^2]", sources)).toBe(
    "멈췄습니다. [\\[1\\]](<https://news.example/a>) 그리고",
  );
  expect(daumCites("배열 a[1]은 그대로")).toBe("배열 a[1]은 그대로");
});
