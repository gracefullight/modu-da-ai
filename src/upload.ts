import type { Upload } from "@/attachments";

const wait = (t: number) => new Promise((r) => setTimeout(r, t));
const chipSelectors: Record<string, string> = {
  "ai.daum.net": ".moai-composer__attachment",
  "all.adot.ai": ".modu-chat-input__thumb-delete",
  "ai4all.kakao.com": ".chat-composer-attachments [data-status]",
};
export function chips(box: Element) {
  return Array.from(box.querySelectorAll(chipSelectors[location.hostname]));
}
export async function upload(box: Element, files: Upload[], valid: () => boolean) {
  const input = box.querySelector<HTMLInputElement>("input[type=file]:not([capture])");
  if (
    !input ||
    input.disabled ||
    (!input.multiple && files.length > 1) ||
    !valid() ||
    chips(box).length
  )
    throw Error("첨부할 수 없는 화면이에요. 원본 탭을 확인하세요.");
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
    if (!box.isConnected || !valid()) throw Error("첨부 중 화면이 바뀌어 전송하지 않았어요.");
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
  throw Error(
    "첨부를 확인하지 못해 질문을 보내지 않았어요. 원본 탭에서 파일과 업로드 한도를 확인하세요.",
  );
}
