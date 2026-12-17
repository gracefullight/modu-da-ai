import type { Upload } from "@/attachments";
import { isLang, messages as strings } from "@/i18n";
import { chips, upload } from "@/upload";

// Isolated world. Only interact with the site's rendered chat controls.
(() => {
  const sites = {
    "ai.daum.net": {
      landing: "/moai",
      editor: "textarea.moai-composer__input",
      composer: "form.moai-composer",
      send: 'button[type="submit"],button.moai-composer__send,button[aria-label*="전송"],button[aria-label*="보내기"]',
      user: ".aio-chat-msg--user dds-chat-bubble",
      reply: ".aio-chat-msg--ai",
    },
    "all.adot.ai": {
      landing: "/modu/home",
      editor: "textarea.modu-chat-input__field",
      composer: ".modu-chat-input",
      send: 'button.modu-chat-input__send[aria-label="전송 버튼"]',
      user: "main .modu-user-bubble__text",
      reply: "main .modu-message-list__flow",
    },
    "ai4all.kakao.com": {
      landing: "/chat",
      editor: "textarea.chat-composer-input",
      composer: ".chat-composer",
      send: 'button.chat-composer-send,button[data-log="composerSendButton"],button[aria-label^="Send"],button[aria-label*="전송"]',
      user: "[data-user-message-text]",
      reply: ".chat_block[data-message-id]",
    },
  };
  // Each service names a thread on its own shortly after the first answer. Read-only lookups.
  const json = async (url: string, init?: RequestInit) => {
    const r = await fetch(url, { credentials: "include", ...init });
    if (!r.ok) throw Error(String(r.status));
    return r.json();
  };
  const titles: Record<keyof typeof sites, (id: string) => Promise<unknown>> = {
    "ai.daum.net": async (id) =>
      (
        await json(`/ai/moai/threads/${encodeURIComponent(id)}?profile=AURORA_CHAT`, {
          headers: { "X-Requested-With": "XMLHttpRequest" },
        })
      )?.data?.title,
    "all.adot.ai": async (id) =>
      (await json(`/api/v1/conversations/${encodeURIComponent(id)}`))?.title,
    "ai4all.kakao.com": async (id) => {
      const token = (await json("/api/v1/users/me"))?.accessToken;
      if (typeof token !== "string") return;
      return (
        await json(`https://chatkit.kakao.com/api/v1/threads/${encodeURIComponent(id)}`, {
          credentials: "omit",
          headers: { Authorization: token },
        })
      )?.title;
    },
  };
  const site = sites[location.hostname as keyof typeof sites];
  const world = globalThis as typeof globalThis & { moduDaAiBridge?: boolean };
  if (!site || world.moduDaAiBridge) return;
  world.moduDaAiBridge = true;
  let busy = false;
  // Errors go back to the extension page in its UI language, sent with each request.
  let text = strings.ko.bridge;
  const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  const normalize = (s: string) => s.replace(/\r\n?/g, "\n").trim();
  const visible = (el: HTMLElement) =>
    el.getClientRects().length > 0 &&
    el.offsetWidth > 0 &&
    el.offsetHeight > 0 &&
    el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  function editor() {
    return Array.from(document.querySelectorAll<HTMLTextAreaElement>(site.editor)).find(
      (el) => visible(el) && !el.disabled && !el.readOnly && el.ariaReadOnly !== "true",
    );
  }
  function hasAttachments(el: HTMLTextAreaElement) {
    const box = el.closest(site.composer);
    return (
      !box ||
      chips(box).length > 0 ||
      box.matches('[data-has-attachments="true"]') ||
      !!box.querySelector('[aria-label*="첨부 삭제"],[aria-label*="파일 삭제"]') ||
      Array.from(box.querySelectorAll<HTMLInputElement>("input[type=file]")).some(
        (file) => file.files?.length,
      )
    );
  }
  function messages() {
    // Kakao slots the ordinary textarea into the chatkit, but owns messages in its shadow root.
    const root =
      site === sites["ai4all.kakao.com"]
        ? document.querySelector("ai-chatkit")?.shadowRoot
        : document;
    return {
      users: Array.from(root?.querySelectorAll<HTMLElement>(site.user) ?? []),
      replies: Array.from(root?.querySelectorAll<HTMLElement>(site.reply) ?? []),
    };
  }
  // biome-ignore lint/performance/useDomNodeTextContent: Preserve rendered paragraph breaks and exclude hidden labels.
  const rendered = (el?: HTMLElement | null) => el?.innerText ?? "";
  function completed(reply: HTMLElement) {
    if (reply.ariaBusy === "true") return "";
    if (site === sites["ai.daum.net"]) {
      if (!reply.querySelector(".aio-chat-msg__footer")) return "";
      return Array.from(reply.querySelectorAll("aurora-ui"), (host) =>
        rendered(host.shadowRoot?.querySelector<HTMLElement>(".aurora-ui")),
      )
        .filter(Boolean)
        .join("\n\n")
        .trim();
    }
    if (site === sites["all.adot.ai"]) {
      // A completed flow has its own timestamp, not the preceding user's timestamp.
      if (!reply.nextElementSibling?.matches(".modu-message-list__time")) return "";
      return Array.from(reply.querySelectorAll<HTMLElement>(".modu-md"), rendered)
        .join("\n\n")
        .trim();
    }
    if (!reply.querySelector('[data-response-action="copy"]')) return "";
    return Array.from(reply.querySelectorAll<HTMLElement>(".response_block"), rendered)
      .join("\n\n")
      .trim();
  }
  async function readAnswer(prompt: string, previousUsers: number) {
    const deadline = Date.now() + 120000;
    let last = "",
      since = 0;
    while (Date.now() < deadline) {
      const { users, replies } = messages();
      const user = users.at(-1),
        reply = replies.at(-1);
      const matched =
        users.length > previousUsers &&
        user &&
        reply &&
        normalize(user.textContent ?? "") === normalize(prompt) &&
        user.compareDocumentPosition(reply) & Node.DOCUMENT_POSITION_FOLLOWING;
      const answer = matched ? completed(reply) : "";
      if (answer !== last) {
        last = answer;
        since = Date.now();
      } else if (answer && Date.now() - since >= 1500) return answer;
      await delay(350);
    }
    throw new Error(text.timeout);
  }
  async function ask(prompt: string, fresh: boolean, files: Upload[] = []) {
    const start = location.href;
    const url = new URL(start);
    if (
      fresh &&
      (url.pathname.replace(/\/$/, "") !== site.landing ||
        url.searchParams.has("tid") ||
        url.searchParams.has("q"))
    )
      throw new Error(text.notFresh);
    const deadline = Date.now() + 15000;
    let el = editor();
    while (!el && Date.now() < deadline) {
      await delay(250);
      el = editor();
    }
    if (!el) throw new Error(text.noEditor);
    if (el.maxLength >= 0 && prompt.length > el.maxLength)
      throw new Error(text.tooLong(el.maxLength));
    const before = messages();
    if (fresh && (before.users.length || before.replies.length)) throw new Error(text.existing);
    if (el.value || hasAttachments(el)) throw new Error(text.draft);
    const box = el.closest(site.composer);
    if (!box) throw Error(text.checkEditor);
    const attached = files.length
      ? await upload(
          box,
          files,
          () =>
            location.href === start &&
            box.querySelector<HTMLTextAreaElement>(site.editor)?.value === "" &&
            messages().users.length === before.users.length,
          text,
        )
      : [];
    el = editor();
    if (!el || el.closest(site.composer) !== box) throw Error(text.afterAttach);
    el.focus();
    if (el.value || editor() !== el || location.href !== start) throw new Error(text.editorChanged);
    // Native setter lets controlled textareas observe the subsequent input event.
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(el, prompt);
    el.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        composed: true,
        data: prompt,
        inputType: "insertText",
      }),
    );
    const until = Date.now() + 4000;
    do {
      await delay(100);
      if (
        location.href !== start ||
        editor() !== el ||
        el.value !== prompt ||
        (attached.length
          ? chips(box).length !== attached.length ||
            attached.some(
              (n) =>
                !box.contains(n) ||
                (n.hasAttribute("data-status") && n.getAttribute("data-status") !== "ready"),
            )
          : hasAttachments(el)) ||
        messages().users.length !== before.users.length
      )
        throw new Error(text.pageChanged);
      const button = el.closest(site.composer)?.querySelector<HTMLButtonElement>(site.send);
      if (button && visible(button) && !button.disabled && button.ariaDisabled !== "true") {
        button.click();
        return readAnswer(prompt, before.users.length);
      }
    } while (Date.now() < until);
    throw new Error(text.noSend);
  }
  chrome.runtime.onMessage.addListener((request, _sender, respond) => {
    if (request?.type === "status") {
      const el = editor();
      respond({ ready: !busy && !!el && !el.value && !hasAttachments(el), url: location.href });
      return false;
    }
    if (request?.type === "title") {
      const read = titles[location.hostname as keyof typeof sites];
      if (typeof request.id !== "string" || !/^[\da-f-]{16,64}$/i.test(request.id)) {
        respond({});
        return false;
      }
      read(request.id)
        .then((title) => respond({ title: typeof title === "string" ? title.trim() : undefined }))
        .catch(() => respond({}));
      return true;
    }
    if (request?.type !== "ask" && request?.type !== "resume") return false;
    if (!busy) text = strings[isLang(request.lang) ? request.lang : "ko"].bridge;
    if (
      busy ||
      typeof request.prompt !== "string" ||
      !request.prompt.trim() ||
      (request.type === "ask" && typeof request.fresh !== "boolean")
    ) {
      respond({
        error: busy ? text.busy : text.checkQuestion,
        url: location.href,
      });
      return false;
    }
    busy = true;
    const prompt = request.prompt.replace(/\r\n?/g, "\n");
    const result =
      request.type === "resume" ? readAnswer(prompt, 0) : ask(prompt, request.fresh, request.files);
    result
      .then(
        (answer) => respond({ answer, url: location.href }),
        (error) =>
          respond({
            error: String(error instanceof Error ? error.message : error),
            url: location.href,
          }),
      )
      .finally(() => {
        busy = false;
      });
    return true;
  });
})();
