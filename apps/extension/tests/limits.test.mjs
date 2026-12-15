import { expect, test } from "vitest";
import { acceptFor, limits, validation } from "#src/attachments.ts";

const f = (name, size) => ({ name, size });
const pdf = f("문서.PDF", 1);
test("common file types match the three pickers", () => {
  expect(acceptFor([true, true, true])).toBe(".jpg,.jpeg,.png,.pdf,.docx,.hwp,.hwpx");
  expect(acceptFor([false, false, true])).toContain(".md");
  expect(limits(0, [f("notes.txt", 1)])).toBeTruthy();
  expect(limits(1, [f("x.png", 0)])).toBeTruthy();
});
test("per-site counts and size boundaries", () => {
  expect(limits(0, Array(6).fill(pdf))).toBeTruthy();
  expect(limits(1, Array(4).fill(pdf))).toBeTruthy();
  expect(limits(2, [pdf, pdf])).toBeTruthy();
  expect(limits(2, [f("a.pdf", 5e6)])).toBe("");
  expect(limits(2, [f("a.pdf", 5e6 + 1)])).toBeTruthy();
  expect(limits(2, [f("x.png", 1e7 + 1)])).toBeTruthy();
  expect(limits(1, [f("x.png", 20 * 1048576 + 1)])).toBeTruthy();
  expect(
    validation([f("x.pdf", 24 * 1048576 + 1)], [true, false, false], ["이음큐브"]),
  ).not.toHaveLength(0);
});
