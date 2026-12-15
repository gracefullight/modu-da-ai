import { expect, test } from "vitest";
import { daumSignedIn } from "#src/api.ts";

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
