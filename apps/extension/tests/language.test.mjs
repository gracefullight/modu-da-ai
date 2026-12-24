import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { expect, test } from "vitest";
import { localSites } from "#tests/fixture.mjs";

const ui = {
  ko: {
    name: "한국어",
    heading: "한 번 물으면 세 AI가 답해요",
    title: "모두다아이 · AI 답변 비교",
    question: "질문",
    settings: "설정",
    close: "닫기",
    newChat: "새 대화",
    connections: /^연결 관리/,
  },
  en: {
    name: "English",
    heading: "Ask once, three AIs answer",
    title: "Modu Da AI · Compare AI answers",
    question: "Question",
    settings: "Settings",
    close: "Close",
    newChat: "New chat",
    connections: /^Connections/,
  },
};
const saved = (page) => page.evaluate(() => localStorage.getItem("modu.lang.v1"));
const focused = (page) =>
  page.evaluate(() => ({
    text: document.activeElement?.textContent,
    role: document.activeElement?.getAttribute("role"),
    popup: document.activeElement?.getAttribute("aria-haspopup"),
  }));
// Reads what the page shows for `lang`; the test asserts on it against `shown(lang)`.
async function readLang(page, lang) {
  const t = ui[lang];
  await page.getByRole("heading", { level: 1, name: t.heading }).waitFor();
  return {
    lang: await page.evaluate(() => document.documentElement.lang),
    title: await page.title(),
    textboxes: await page.getByRole("textbox", { name: t.question, exact: true }).count(),
    newChatButtons: await page.getByRole("button", { name: t.newChat, exact: true }).count(),
    connectionsButtons: await page.getByRole("button", { name: t.connections }).count(),
  };
}
const shown = (lang) => ({
  lang,
  title: ui[lang].title,
  textboxes: 1,
  newChatButtons: 1,
  connectionsButtons: 1,
});

test("language: Chrome UI default, menu switcher, keyboard, persistence and sync across pages", {
  timeout: 65000,
}, async () => {
  const { dir, close } = await localSites(
    fileURLToPath(new URL("../../../dist", import.meta.url)),
    () => "<html></html>",
  );
  const lna =
    "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights";
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`, lna],
  });
  const pageErrors = [];
  try {
    const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
    const index = `chrome-extension://${new URL(worker.url()).host}/index.html`;
    const p = await ctx.newPage();
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => pageErrors.push(e.message));
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(index);

    // Nothing saved yet: the UI follows Chrome's UI language and stores nothing.
    const chromeLang = await p.evaluate(() => chrome.i18n.getUILanguage());
    const first = /^ko(?:[-_]|$)/i.test(chromeLang) ? "ko" : "en";
    const other = first === "ko" ? "en" : "ko";
    expect(await readLang(p, first)).toEqual(shown(first));
    expect(await saved(p)).toBeNull();

    // The language menu is available only in Settings.
    const openSettings = (page, lang) =>
      page.getByRole("button", { name: ui[lang].settings, exact: true }).click();
    const button = p.getByRole("button", { name: /^(언어|Language): / });
    expect(await button.count()).toBe(0);
    await openSettings(p, first);
    expect(await button.count()).toBe(1);
    expect(await button.getAttribute("aria-haspopup")).toBe("menu");
    expect(await button.getAttribute("aria-expanded")).toBe("false");
    expect(await button.textContent()).toContain(ui[first].name);
    expect(await p.getByRole("switch", { name: /언어|Language/ }).count()).toBe(0);

    // Enter opens it with focus on the current language; Escape closes without a change.
    const menu = p.getByRole("menu");
    await button.focus();
    await p.keyboard.press("Enter");
    await menu.waitFor();
    expect(await button.getAttribute("aria-expanded")).toBe("true");
    expect(await menu.getByRole("menuitemradio").allTextContents()).toEqual(["한국어", "English"]);
    const checked = menu.getByRole("menuitemradio", { checked: true });
    expect(await checked.textContent()).toBe(ui[first].name);
    expect(await checked.locator("svg").count()).toBe(1);
    expect(await menu.getByRole("menuitemradio", { checked: false }).locator("svg").count()).toBe(
      0,
    );
    expect(await focused(p)).toMatchObject({ text: ui[first].name, role: "menuitemradio" });
    await p.keyboard.press("ArrowDown");
    expect((await focused(p)).text).toBe(ui[other].name);
    await p.keyboard.press("ArrowUp");
    expect((await focused(p)).text).toBe(ui[first].name);
    await p.keyboard.press("Escape");
    await menu.waitFor({ state: "detached" });
    expect((await focused(p)).popup).toBe("menu");
    expect(await button.getAttribute("aria-expanded")).toBe("false");
    expect(await button.textContent()).toContain(ui[first].name);
    expect(await saved(p)).toBeNull();

    // ArrowDown also opens it; Home/End jump; Enter picks, saves and returns focus to the button.
    await p.keyboard.press("ArrowDown");
    await menu.waitFor();
    await p.keyboard.press(other === "en" ? "End" : "Home");
    expect((await focused(p)).text).toBe(ui[other].name);
    await p.keyboard.press("Enter");
    await menu.waitFor({ state: "detached" });
    expect(await saved(p)).toBe(other);
    expect((await focused(p)).popup).toBe("menu");
    expect(await button.textContent()).toContain(ui[other].name);

    await p.getByRole("button", { name: ui[other].close, exact: true }).click();
    expect(await readLang(p, other)).toEqual(shown(other));

    // The saved choice survives a reload and overrides Chrome's language.
    await p.reload();
    expect(await readLang(p, other)).toEqual(shown(other));

    // Clicking outside the menu closes it.
    await openSettings(p, other);
    await button.click();
    await menu.getByRole("menuitemradio", { name: "English" }).click();
    const settings = p.getByRole("dialog", { name: "Settings" });
    await button.click();
    await menu.waitFor();
    await settings.getByRole("heading", { name: "Display" }).click();
    await menu.waitFor({ state: "detached" });

    // Escape closes the menu but keeps the dialog open.
    const inDialog = settings.getByRole("button", { name: "Language: English" });
    await inDialog.click();
    await settings.getByRole("menu").waitFor();
    await p.keyboard.press("Escape");
    await settings.getByRole("menu").waitFor({ state: "detached" });
    expect(await settings.isVisible()).toBe(true);
    await inDialog.click();
    await settings.getByRole("menuitemradio", { name: "한국어" }).click();
    await p
      .getByRole("dialog", { name: ui.ko.settings })
      .getByRole("heading", { name: "화면" })
      .waitFor();
    await p
      .getByRole("dialog", { name: ui.ko.settings })
      .getByRole("button", { name: ui.ko.close })
      .click();
    expect(await readLang(p, "ko")).toEqual(shown("ko"));
    expect(await saved(p)).toBe("ko");

    // Another open extension page follows the change through the storage event.
    const q = await ctx.newPage();
    await q.setViewportSize({ width: 1440, height: 900 });
    await q.goto(index);
    expect(await readLang(q, "ko")).toEqual(shown("ko"));
    await openSettings(q, "ko");
    await q.getByRole("button", { name: /^언어: / }).click();
    await q.getByRole("menuitemradio", { name: "English" }).click();
    await q.getByRole("button", { name: ui.en.close, exact: true }).click();
    expect(await readLang(q, "en")).toEqual(shown("en"));
    await p.waitForFunction(() => document.documentElement.lang === "en", undefined, {
      polling: 100,
    });
    expect(await readLang(p, "en")).toEqual(shown("en"));
    expect(await saved(p)).toBe("en");
  } catch (e) {
    // Page errors explain a failed wait or assertion without console output.
    throw new Error(`${e.message}\npage errors ${JSON.stringify(pageErrors)}`, { cause: e });
  } finally {
    await ctx.close();
    await close();
  }
});
