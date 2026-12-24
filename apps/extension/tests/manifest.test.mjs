import { readFile } from "node:fs/promises";
import { expect, test } from "vitest";

// The source manifest and the packaged build that CI zips for the stores (`bun run build` → dist/).
const roots = {
  source: new URL("../public/", import.meta.url),
  dist: new URL("../../../dist/", import.meta.url),
};
const json = async (root, file) => JSON.parse(await readFile(new URL(file, root), "utf8"));
const placeholders = (manifest) => [
  ...new Set([...JSON.stringify(manifest).matchAll(/__MSG_(\w+)__/g)].map((m) => m[1])),
];

test("AMO uses the repository license in en-US", async () => {
  // AMO validates custom licenses against its own default locale, independent of the manifest.
  const { version } = await json(roots.source, "../amo-metadata.json");
  const license = await readFile(new URL("../../../LICENSE", import.meta.url), "utf8");
  expect(version).not.toHaveProperty("license");
  expect(version.custom_license.name["en-US"]).toBe(license.split("\n")[0]);
  expect(version.custom_license.text["en-US"]).toBe(license);
});

for (const [name, root] of Object.entries(roots)) {
  test(`${name}: manifest strings resolve in _locales/ko and _locales/en`, async () => {
    const manifest = await json(root, "manifest.json");
    const ko = await json(root, "_locales/ko/messages.json");
    const en = await json(root, "_locales/en/messages.json");
    expect(manifest.default_locale).toBe("ko");
    for (const field of [manifest.name, manifest.short_name, manifest.description])
      expect(field).toMatch(/^__MSG_\w+__$/);
    expect(manifest.action.default_title).toMatch(/^__MSG_\w+__$/);
    const used = placeholders(manifest);
    expect(used.sort()).toEqual(["actionTitle", "extDescription", "extName", "extShortName"]);
    expect(Object.keys(en).sort()).toEqual(Object.keys(ko).sort());
    for (const key of used) {
      expect(ko[key]?.message?.trim()).toBeTruthy();
      expect(en[key]?.message?.trim()).toBeTruthy();
    }
    // Chrome Web Store limits.
    for (const m of [ko, en]) {
      expect(m.extName.message.length).toBeLessThanOrEqual(75);
      expect(m.extShortName.message.length).toBeLessThanOrEqual(12);
      expect(m.extDescription.message.length).toBeLessThanOrEqual(132);
    }
    expect(ko.extName.message).toBe("모두다아이(모두다AI) · 모두의 AI 답변 비교");
    expect(ko.extShortName.message).toBe("모두다아이");
    expect(en.extShortName.message).toBe("Modu Da AI");
    expect(en.extName.message).toContain("Modu Da AI");
    for (const brand of ["EeumCube", "A.ll", "Dr. TalkTalk", "AI for All"])
      expect(en.extDescription.message).toContain(brand);
    expect(JSON.stringify(en)).not.toMatch(/[가-힣]/);
  });
}

test("dist: packaged locales match the source files", async () => {
  for (const lang of ["ko", "en"])
    expect(await json(roots.dist, `_locales/${lang}/messages.json`)).toEqual(
      await json(roots.source, `_locales/${lang}/messages.json`),
    );
  expect((await json(roots.dist, "manifest.json")).version).toBe(
    (await json(roots.source, "manifest.json")).version,
  );
});
