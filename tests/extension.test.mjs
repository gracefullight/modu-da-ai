import { shell } from "./shell.mjs";

const useShell = process.env.SHELL_TEST === "1";

import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { chromium } from "playwright-core";

function mock(host) {
  const daum = host === "ai.daum.net",
    adot = host === "all.adot.ai";
  const id = "1234567890abcdef1234567890abcdef";
  const route = daum ? `/moai?w=ai&tid=${id}` : adot ? `/modu/chat/${id}` : `/chat/${id}`;
  const [box, input, send] = daum
    ? ["moai-composer", "moai-composer__input", "moai-composer__send"]
    : adot
      ? ["modu-chat-input", "modu-chat-input__field", "modu-chat-input__send"]
      : ["chat-composer", "chat-composer-input", "chat-composer-send"];
  return `<html lang="ko"><meta charset="utf-8"><body><main></main><ai-chatkit></ai-chatkit><form class="${box}"><textarea class="${input}"></textarea><button type="button" aria-label="전송 버튼" class="${send}">전송</button></form><script>
 const root=${daum || adot ? "document.querySelector('main')" : "document.querySelector('ai-chatkit').attachShadow({mode:'open'})"};const el=document.querySelector('textarea');document.querySelector('button').onclick=()=>{const prompt=el.value;el.value='';history.pushState(null,'','${route}');const div=document.createElement('div');root.append(div);div.innerHTML='${daum ? '<div class="aio-chat-msg--user"><dds-chat-bubble></dds-chat-bubble></div><div class="aio-chat-msg--ai"><aurora-ui></aurora-ui><div class="aio-chat-msg__footer"></div></div>' : adot ? '<div class="modu-user-bubble__text"></div><div class="modu-message-list__flow"><div class="modu-md"></div></div><div class="modu-message-list__time"></div>' : '<div data-user-message-text></div><div class="chat_block" data-message-id="1"><div class="response_block"></div><button data-response-action="copy"></button></div>'}';div.querySelector('dds-chat-bubble,.modu-user-bubble__text,[data-user-message-text]').textContent=prompt;const host=div.querySelector('aurora-ui');if(host)host.attachShadow({mode:'open'}).innerHTML='<div class="aurora-ui"></div>';(host?.shadowRoot.querySelector('div')||div.querySelector('.modu-md,.response_block')).textContent='테스트 답변 '+prompt;};</script></body></html>`;
}
test((useShell ? "shell transport" : "unpacked MV3") +
  ": UI, parallel turns, closed tab recovery and persistence", {
  timeout: 65000,
}, async () => {
  const dir = path.resolve("dist");
  const browser = useShell ? await chromium.launch() : null;
  const ctx = browser
    ? await browser.newContext()
    : await chromium.launchPersistentContext("", {
        channel: "chromium",
        headless: true,
        args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
      });
  try {
    const worker = useShell
      ? null
      : (ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker")));
    const origin = worker
      ? `chrome-extension://${new URL(worker.url()).host}`
      : "https://extension.test";
    const visits = [];
    await ctx.route(/^https?:/, (route) => {
      const url = new URL(route.request().url());
      if (!["ai.daum.net", "all.adot.ai", "ai4all.kakao.com"].includes(url.hostname))
        return route.abort();
      visits.push(url);
      return route.fulfill({ contentType: "text/html", body: mock(url.hostname) });
    });
    if (useShell) await shell(ctx, dir);
    const p = await ctx.newPage();
    p.setDefaultTimeout(24000);
    p.on("pageerror", (e) => console.error(e.message));
    await p.goto(`${origin}/index.html`);
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.getByRole("heading", { level: 1 }).waitFor();
    await p.evaluate(() => document.fonts.ready);
    if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, "home.png") });
    await p.getByTitle("메뉴 접기").click();
    await p.setViewportSize({ width: 390, height: 844 });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390));
    if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, "mobile.png") });
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.getByTitle("메뉴 펼치기").click();
    const send = async (q, n) => {
      await p.getByRole("textbox", { name: "질문" }).fill(q);
      await p.getByTitle(`${n}곳에 전송`).click();
      await p
        .getByText(`테스트 답변 ${q}`, { exact: true })
        .nth(n - 1)
        .waitFor()
        .catch(async (e) => {
          console.log(
            "cards",
            await p.locator("article").allTextContents(),
            "mock requests",
            visits.map((u) => u.hostname),
          );
          for (const t of pages())
            console.log(
              new URL(t.url()).pathname,
              await t.evaluate(() => [
                document.visibilityState,
                document.querySelector("textarea")?.value,
                document.querySelectorAll("main div").length,
              ]),
            );
          throw e;
        });
    };
    await send("첫 질문", 3);
    assert.equal(pages().length, 3);
    function pages() {
      return ctx.pages().filter((x) => x.url().startsWith("https:") && x !== p);
    }
    await pages()
      .find((x) => x.url().includes("daum.net"))
      .close();
    await p.getByRole("button", { name: "에이닷올", exact: true }).click();
    await send("후속 질문", 2);
    assert.ok(visits.some((u) => u.searchParams.has("tid")));
    assert.equal(await p.locator("article").count(), 5);
    await p.reload();
    await p.getByRole("navigation").getByText("첫 질문").click();
    assert.equal(await p.locator("article").count(), 5);
    await p.getByTitle("고정 전환").click();
    p.once("dialog", (d) => d.accept());
    await p.getByTitle("삭제", { exact: true }).click();
    await p.getByRole("heading", { level: 1 }).waitFor();
  } finally {
    await ctx.close();
    await browser?.close();
  }
});
