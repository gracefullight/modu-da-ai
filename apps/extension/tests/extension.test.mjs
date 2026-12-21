import { fileURLToPath } from "node:url";
import { localSites } from "#tests/fixture.mjs";
import { shell } from "#tests/shell.mjs";

const useShell = process.env.SHELL_TEST === "1";

import path from "node:path";
import { chromium } from "playwright-core";
import { expect, test } from "vitest";

function mock(host, url = "/", body) {
  const daum = host === "ai.daum.net",
    adot = host === "all.adot.ai";
  const id = "1234567890abcdef1234567890abcdef";
  // Direct API transport: the same endpoints and event shapes the real services use.
  const reply = (q) => `테스트 답변 ${q}`;
  if (daum && url.startsWith("/ai/moai/stream"))
    return {
      sse: [
        { event: "thread", data: { thread_id: body.thread_id ?? id } },
        {
          event: "thread.item.done",
          data: {
            item: {
              type: "assistant_message",
              thread_id: body.thread_id ?? id,
              turn_seq: body.turn,
              content: [{ type: "output_text", text: reply(body.q) }],
            },
          },
        },
      ],
    };
  if (daum && url.startsWith("/ai/moai/threads?")) return { json: { success: true } };
  if (adot && url === "/api/v1/conversations") return { json: { id } };
  if (adot && url.startsWith("/api/v1/conversations?")) return { json: { items: [] } };
  if (adot && url.startsWith("/api/v1/events"))
    return {
      sse: [
        { event: "block.message", data: { message: { content: [{ type: "json" }] } } },
        {
          event: "block.delta",
          data: {
            delta: { content: [{ type: "text", text: reply(body.message.content[0].text) }] },
          },
        },
        { event: "done", data: {} },
      ],
    };
  if (host === "ai4all.kakao.com" && url === "/api/v1/users/me")
    return { json: { accessToken: "t" } };
  if (host === "chatkit.kakao.com") {
    if (url === "/api/v1/threads") return { json: { id } };
    if (url.endsWith("/run"))
      return {
        sse: [
          {
            data: {
              type: "thread.item.done",
              item: {
                type: "assistant_message",
                contents: [
                  { type: "thinking", text: "생각" },
                  { type: "text", text: reply(body.input.prompt) },
                ],
              },
            },
          },
        ],
      };
    return { json: {} };
  }
  if (daum && url.startsWith(`/ai/moai/threads/${id}`))
    return { delay: 2500, json: { data: { title: "이음큐브가 지은 제목" } } };
  if (adot && url.startsWith(`/api/v1/conversations/${id}`))
    return { json: { title: "에이닷올이 지은 제목" } };
  const route = daum ? `/moai?w=ai&tid=${id}` : adot ? `/modu/chat/${id}` : `/chat/${id}`;
  const [box, input, send] = daum
    ? ["moai-composer", "moai-composer__input", "moai-composer__send"]
    : adot
      ? ["modu-chat-input", "modu-chat-input__field", "modu-chat-input__send"]
      : ["chat-composer", "chat-composer-input", "chat-composer-send"];
  return `<html lang="ko"><meta charset="utf-8">${daum ? "<script>var SF = { iam: { clean: false, login: true } };</script>" : ""}<body><main></main><ai-chatkit></ai-chatkit><form class="${box}"><input type="file" hidden ${daum || adot ? "multiple" : ""}><textarea class="${input}"></textarea><button type="button" aria-label="전송 버튼" class="${send}">전송</button></form><script>
 const file=document.querySelector('input');file.onchange=async()=>{const f=file.files[0];document.body.dataset.file=await f.text();const chip=document.createElement('div');chip.className='${daum ? "moai-composer__attachment" : adot ? "modu-chat-input__thumb-delete" : "chat-composer-attachments"}';if(chip.className==='chat-composer-attachments'){chip.innerHTML='<span data-status="uploading"></span>';setTimeout(()=>chip.firstChild.dataset.status=f.name==='failed.pdf'?'failed':'ready',400)}file.parentNode.append(chip)};
 const root=${daum || adot ? "document.querySelector('main')" : "document.querySelector('ai-chatkit').attachShadow({mode:'open'})"};const el=document.querySelector('textarea');document.querySelector('button').onclick=()=>{const prompt=el.value;el.value='';file.value='';document.querySelector('.moai-composer__attachment,.modu-chat-input__thumb-delete,.chat-composer-attachments')?.remove();history.pushState(null,'','${route}');const div=document.createElement('div');root.append(div);div.innerHTML='${daum ? '<div class="aio-chat-msg--user"><dds-chat-bubble></dds-chat-bubble></div><div class="aio-chat-msg--ai"><aurora-ui></aurora-ui><div class="aio-chat-msg__footer"></div></div>' : adot ? '<div class="modu-user-bubble__text"></div><div class="modu-message-list__flow"><div class="modu-md"></div></div><div class="modu-message-list__time"></div>' : '<div data-user-message-text></div><div class="chat_block" data-message-id="1"><div class="response_block"></div><button data-response-action="copy"></button></div>'}';div.querySelector('dds-chat-bubble,.modu-user-bubble__text,[data-user-message-text]').textContent=prompt;const host=div.querySelector('aurora-ui');if(host)host.attachShadow({mode:'open'}).innerHTML='<div class="aurora-ui"></div>';(host?.shadowRoot.querySelector('div')||div.querySelector('.modu-md,.response_block')).textContent='테스트 답변 '+prompt;};</script></body></html>`;
}
test(`${useShell ? "shell transport" : "unpacked MV3"}: UI, parallel turns, closed tab recovery and persistence`, {
  timeout: 65000,
}, async () => {
  const { dir, visits, posts, close } = await localSites(
    fileURLToPath(new URL("../../../dist", import.meta.url)),
    mock,
  );
  // Mock sites live on loopback; allow the test page to reach them like an extension with host access would.
  const lna =
    "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights";
  const browser = useShell ? await chromium.launch({ args: [lna] }) : null;
  const ctx = browser
    ? await browser.newContext()
    : await chromium.launchPersistentContext("", {
        channel: "chromium",
        headless: true,
        args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`, lna],
      });
  try {
    const worker = useShell
      ? null
      : (ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker")));
    const origin = worker
      ? `chrome-extension://${new URL(worker.url()).host}`
      : "https://extension.test";
    if (useShell) await shell(ctx, dir);
    const p = await ctx.newPage();
    p.setDefaultTimeout(24000);
    const pageErrors = [];
    p.on("pageerror", (e) => pageErrors.push(e.message));
    await p.goto(`${origin}/index.html`);
    // CI's Chrome runs in English; this flow checks the Korean UI (language.test.mjs covers English).
    await p.evaluate(() => localStorage.setItem("modu.lang.v1", "ko"));
    await p.reload();
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.getByRole("heading", { level: 1 }).waitFor();
    await p.evaluate(() => document.fonts.ready);
    if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, "home.png") });
    await p.getByTitle("메뉴 접기").click();
    await p.setViewportSize({ width: 390, height: 844 });
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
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
          // The thrown error carries the page state, so a failure explains itself without console output.
          const lines = [
            `cards ${JSON.stringify(await p.locator("article").allTextContents())}`,
            `mock requests ${JSON.stringify(visits.map((u) => u.hostname))}`,
            `page errors ${JSON.stringify(pageErrors)}`,
          ];
          for (const t of pages())
            lines.push(
              `${new URL(t.url()).pathname} ${JSON.stringify(
                await t.evaluate(() => [
                  document.visibilityState,
                  document.querySelector("textarea")?.value,
                  document.querySelectorAll("main div").length,
                ]),
              )}`,
            );
          throw new Error(`${e.message}\n${lines.join("\n")}`, { cause: e });
        });
    };
    const editor = p.getByRole("textbox", { name: "질문" });
    const attach = p.locator("input[type=file]");
    await p.evaluate(() => {
      window.SpeechRecognition = class {
        start() {
          this.onresult({ results: [{ isFinal: true, 0: { transcript: "회의록을 요약해 줘" } }] });
        }
        stop() {
          this.onend();
        }
        abort() {
          this.onend();
        }
      };
    });
    await p.getByTitle("음성 입력", { exact: true }).click();
    await p.getByText("동의하고 시작").click();
    await p.getByLabel("음성 입력 취소").click();
    expect(await editor.inputValue()).toBe("");
    await p.getByTitle("음성 입력", { exact: true }).click();
    await p.getByTitle("음성 입력 종료").click();
    expect(await editor.inputValue()).toBe("회의록을 요약해 줘");
    expect(pages()).toHaveLength(0);
    await attach.setInputFiles({
      name: "메모.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("abc"),
    });
    await p.getByText(/이음큐브: 메모.txt/).waitFor();
    expect(await p.getByTitle("3곳에 전송").isDisabled()).toBe(true);
    await p.getByLabel("메모.txt 삭제").click();
    await attach.setInputFiles({
      name: "회의록.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("sample-file-content"),
    });
    await p.getByText("회의록.pdf", { exact: true }).waitFor();
    if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, "media.png") });
    await send("첫 질문", 3);
    // The fastest service-generated title replaces the first question as the room name.
    await p.getByRole("navigation").getByText("에이닷올이 지은 제목").waitFor();
    for (const t of pages())
      expect(await t.evaluate(() => document.body.dataset.file)).toBe("sample-file-content");
    expect(
      await p.evaluate(() => JSON.stringify(localStorage).includes(btoa("sample-file-content"))),
    ).toBe(false);
    expect(pages()).toHaveLength(3);
    function pages() {
      return ctx.pages().filter((x) => x.url().startsWith("http://site") && x !== p);
    }
    await pages()
      .find((x) => x.url().includes("site0.localhost"))
      .close();
    await p.getByRole("button", { name: "에이닷올", exact: true }).click();
    await send("후속 질문", 2);
    // Settings: credits, issue reporting and the oh-my-agent card link out to GitHub.
    await p.getByRole("button", { name: "설정" }).click();
    const prefs = p.getByRole("dialog", { name: "설정" });
    expect(await prefs.getByRole("link", { name: /만든 사람/ }).getAttribute("href")).toBe(
      "https://github.com/gracefullight",
    );
    expect(await prefs.getByRole("link", { name: /문제 제보/ }).getAttribute("href")).toMatch(
      /modu-da-ai\/issues\/new$/,
    );
    expect(await prefs.getByRole("link", { name: /oh-my-agent/ }).getAttribute("href")).toMatch(
      /first-fluke\/oh-my-agent$/,
    );
    expect(await prefs.getByRole("link", { name: /후원하기/ }).getAttribute("href")).toBe(
      "https://github.com/sponsors/gracefullight",
    );
    // "Delete all" asks first; dismissing keeps every conversation.
    p.once("dialog", (d) => d.dismiss());
    await prefs.getByRole("button", { name: "모두 삭제" }).click();
    expect(await p.getByRole("navigation").getByRole("button").count()).toBeGreaterThan(0);
    await prefs.getByRole("button", { name: "닫기" }).click();
    // Text questions go straight to the APIs: the closed 이음큐브 tab is not reopened.
    expect(pages()).toHaveLength(2);
    expect(
      posts.some(
        (x) => x.url.startsWith("/ai/moai/stream") && x.body.thread_id && x.body.q === "후속 질문",
      ),
    ).toBeTruthy();
    expect(
      posts.some((x) => x.host === "chatkit.kakao.com" && x.url.endsWith(`/run`)),
    ).toBeTruthy();
    // 이음큐브 names its thread later; it is kept as a rename suggestion, not applied.
    await p.waitForFunction(() =>
      localStorage["samsori.rooms.v1"].includes("이음큐브가 지은 제목"),
    );
    expect(await p.getByRole("navigation").getByText("에이닷올이 지은 제목").count()).toBe(1);
    expect(await p.locator("article").count()).toBe(5);
    // Split view: one pane per service, settled summary, resize, hide, maximize, tabs.
    await p
      .getByRole("status")
      .getByText(/2곳 모두 답변/)
      .waitFor();
    const panes = p.getByRole("region", { name: /답변$/ });
    expect(await panes.count()).toBe(3);
    await p.getByText("에이닷올에는 보내지 않았어요").waitFor();
    if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, "split.png") });
    if (process.env.SHOTS) {
      await p.getByRole("button", { name: "다크 모드" }).click();
      await p.screenshot({ path: path.join(process.env.SHOTS, "split-dark.png") });
      await p.getByRole("button", { name: "라이트 모드" }).click();
    }
    const bar = p.getByRole("separator").first();
    expect(await bar.getAttribute("aria-valuenow")).toBe("50");
    await bar.focus();
    await p.keyboard.press("Shift+ArrowRight");
    expect(Number(await bar.getAttribute("aria-valuenow"))).toBeGreaterThan(50);
    const box = await bar.boundingBox();
    await p.mouse.move(box.x + 4, box.y + 200);
    await p.mouse.down();
    await p.mouse.move(box.x - 150, box.y + 200, { steps: 4 });
    await p.mouse.up();
    expect(Number(await bar.getAttribute("aria-valuenow"))).toBeLessThan(50);
    await p.keyboard.press("Enter");
    expect(await bar.getAttribute("aria-valuenow")).toBe("50");
    await p.getByRole("button", { name: "톡톡박사 숨기기" }).click();
    expect(await panes.count()).toBe(2);
    await p.getByRole("button", { name: "톡톡박사 보이기" }).click();
    await p.getByRole("button", { name: "에이닷올 크게 보기" }).click();
    expect(await panes.count()).toBe(1);
    await p.keyboard.press("Escape");
    expect(await panes.count()).toBe(3);
    await p.getByRole("button", { name: "탭으로 하나씩" }).click();
    expect(await p.getByRole("tab").count()).toBe(3);
    await p.getByRole("tab", { name: /이음큐브/ }).click();
    await p.keyboard.press("ArrowRight");
    expect(await p.getByRole("tab", { selected: true }).textContent()).toBe("에이닷올");
    expect(await p.getByRole("tabpanel").count()).toBe(1);
    await p.getByRole("button", { name: "좌우로 나란히" }).click();
    await p.getByTitle("메뉴 접기").click();
    await p.setViewportSize({ width: 600, height: 844 });
    await p.getByRole("tablist").waitFor();
    expect(await p.getByRole("tab").count()).toBe(3);
    if (process.env.SHOTS)
      await p.screenshot({ path: path.join(process.env.SHOTS, "split-mobile.png") });
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.getByRole("tab").first().waitFor({ state: "detached" });
    await p.getByTitle("메뉴 펼치기").click();
    expect(await panes.count()).toBe(3);
    await p.reload();
    await p.getByRole("navigation").getByText("에이닷올이 지은 제목").click();
    expect(await p.getByRole("navigation").getByText("이음큐브가 지은 제목").count()).toBe(0);
    // Renaming offers the other services' titles; picking one fills the field, saving names the room.
    await p.getByTitle("이름 변경").click();
    const nameField = p.getByRole("textbox", { name: "대화 이름" });
    expect(await nameField.inputValue()).toBe("에이닷올이 지은 제목");
    if (process.env.SHOTS) await p.waitForTimeout(400);
    if (process.env.SHOTS)
      await p.screenshot({
        path: path.join(process.env.SHOTS, "rename.png"),
        clip: { x: 260, y: 0, width: 760, height: 260 },
      });
    await p.getByRole("button", { name: "이음큐브 제안: 이음큐브가 지은 제목" }).click();
    expect(await nameField.inputValue()).toBe("이음큐브가 지은 제목");
    await p.keyboard.press("Escape");
    expect(await nameField.count()).toBe(0);
    await p.getByTitle("이름 변경").click();
    await nameField.fill("내가 정한 이름");
    await nameField.press("Enter");
    await p.getByRole("navigation").getByText("내가 정한 이름").waitFor();
    expect(
      await p.evaluate(() => localStorage["samsori.rooms.v1"].includes('"named":true')),
    ).toBeTruthy();
    expect(await p.locator("article").count()).toBe(5);
    await p.getByTitle("대화 고정").click();
    await p.getByRole("button", { name: "이음큐브", exact: true }).click();
    await p.getByRole("button", { name: "에이닷올", exact: true }).click();
    await attach.setInputFiles({
      name: "failed.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("invalid"),
    });
    await editor.fill("실패하면 보내지 말기");
    await p.getByTitle("1곳에 전송").click();
    await p.getByText(/첨부를 확인하지 못해 질문을 보내지 않았어요/).waitFor();
    expect(await p.getByText("테스트 답변 실패하면 보내지 말기").count()).toBe(0);
    p.once("dialog", (d) => d.accept());
    await p.getByTitle("대화 삭제", { exact: true }).click();
    await p.getByRole("heading", { level: 1 }).waitFor();
  } finally {
    await ctx.close();
    await browser?.close();
    await close();
  }
});
