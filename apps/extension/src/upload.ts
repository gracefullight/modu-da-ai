import type { Upload } from "@/attachments";
import { type BridgeText, messages } from "@/i18n";

const wait = (t: number) => new Promise((r) => setTimeout(r, t));
const chipSelectors: Record<string, string> = {
  "ai.daum.net": ".moai-composer__attachment",
  "all.adot.ai": ".modu-chat-input__thumb-delete",
  "ai4all.kakao.com": ".chat-composer-attachments [data-status]",
};
export function chips(box: Element) {
  return Array.from(box.querySelectorAll(chipSelectors[location.hostname]));
}
export async function upload(
  box: Element,
  files: Upload[],
  valid: () => boolean,
  text: BridgeText = messages.ko.bridge,
) {
  const input = box.querySelector<HTMLInputElement>("input[type=file]:not([capture])");
  if (
    !input ||
    input.disabled ||
    (!input.multiple && files.length > 1) ||
    !valid() ||
    chips(box).length
  )
    throw Error(text.cannotAttach);
  const transfer = new DataTransfer();
  for (const f of files) {
    const bytes = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0));
    transfer.items.add(new File([bytes], f.name, { type: f.type }));
  }
  input.files = transfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  const until = Date.now() + 60000;
  let seen = false;
  let stable = 0;
  while (Date.now() < until) {
    await wait(250);
    if (!box.isConnected || !valid()) throw Error(text.changedWhileAttaching);
    const nodes = chips(box);
    if (nodes.length) seen = true;
    if (
      (seen && !nodes.length) ||
      nodes.some((n) => n.getAttribute("data-status") === "failed") ||
      nodes.length > files.length
    )
      break;
    if (!seen && Date.now() > until - 50000) break;
    const ok =
      nodes.length === files.length &&
      nodes.every(
        (n) => !n.hasAttribute("data-status") || n.getAttribute("data-status") === "ready",
      ) &&
      !box.querySelector(
        '[aria-label="업로드 중"],.modu-chat-input__file-loader,.modu-chat-input__thumb-loader',
      );
    stable = ok ? stable + 1 : 0;
    if (stable >= 3) return nodes;
  }
  throw Error(text.attachUnconfirmed);
}
