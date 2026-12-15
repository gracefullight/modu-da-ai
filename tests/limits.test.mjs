import assert from "node:assert/strict";
import { test } from "node:test";
import { acceptFor, limits, validation } from "../src/attachments.ts";

const f = (name, size) => ({ name, size });
const pdf = f("문서.PDF", 1);
test("common file types match the three pickers", () => {
  assert.equal(acceptFor([true, true, true]), ".jpg,.jpeg,.png,.pdf,.docx,.hwp,.hwpx");
  assert.ok(acceptFor([false, false, true]).includes(".md"));
  assert.ok(limits(0, [f("notes.txt", 1)]));
  assert.ok(limits(1, [f("x.png", 0)]));
});
test("per-site counts and size boundaries", () => {
  assert.ok(limits(0, Array(6).fill(pdf)));
  assert.ok(limits(1, Array(4).fill(pdf)));
  assert.ok(limits(2, [pdf, pdf]));
  assert.equal(limits(2, [f("a.pdf", 5e6)]), "");
  assert.ok(limits(2, [f("a.pdf", 5e6 + 1)]));
  assert.ok(limits(2, [f("x.png", 1e7 + 1)]));
  assert.ok(limits(1, [f("x.png", 20 * 1048576 + 1)]));
  assert.ok(validation([f("x.pdf", 24 * 1048576 + 1)], [true, false, false], ["이음큐브"]).length);
});
