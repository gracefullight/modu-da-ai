import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LOCALE_KEY } from "@/site";

// i18n reads <html lang> once at import: this file renders the menu on a Korean page.
document.documentElement.lang = "ko";
const { LangMenu } = await import("@/components/lang-menu");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let container: HTMLDivElement;
let followed: string | null;
// Records where a click would navigate instead of letting happy-dom follow it.
const stopNavigation = (e: Event) => {
  if (!e.defaultPrevented) followed = (e.target as HTMLAnchorElement).getAttribute("href");
  e.preventDefault();
};

const button = () => container.querySelector("button") as HTMLButtonElement;
const menu = () => container.querySelector('[role="menu"]') as HTMLDivElement;
const item = (name: string) =>
  [...container.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]')].find(
    (a) => a.textContent === name,
  ) as HTMLAnchorElement;
const key = (target: Element, k: string) =>
  act(() => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  });
const click = (target: HTMLElement) => act(() => target.click());

beforeEach(() => {
  history.replaceState(null, "", "/api/?tab=1#opencode");
  localStorage.clear();
  sessionStorage.clear();
  followed = null;
  window.addEventListener("click", stopNavigation);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(<LangMenu />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  window.removeEventListener("click", stopNavigation);
});

describe("LangMenu on a Korean page", () => {
  it("shows 한국어 on the button and marks it in the menu", () => {
    expect(button().querySelector("[data-current-label]")?.textContent).toBe("한국어");
    expect(button().textContent).toContain("언어");
    click(button());
    expect(document.activeElement).toBe(item("한국어"));
    expect(item("한국어").getAttribute("aria-current")).toBe("true");
    expect(item("English").hasAttribute("aria-current")).toBe(false);
  });

  it("links English to the same page under /en/ with query and hash", () => {
    click(button());
    expect(item("English").getAttribute("href")).toBe("/en/api/?tab=1#opencode");
    expect(item("English").getAttribute("hreflang")).toBe("en");
    expect(item("한국어").getAttribute("href")).toBe("/api/?tab=1#opencode");
  });

  it("saves English and follows the link", () => {
    click(button());
    key(menu(), "End");
    expect(document.activeElement).toBe(item("English"));
    key(menu(), " ");
    expect(localStorage.getItem(LOCALE_KEY)).toBe("en");
    expect(sessionStorage.getItem(LOCALE_KEY)).toBeNull();
    expect(followed).toBe("/en/api/?tab=1#opencode");
  });

  it("saves 한국어 without reloading when it is already the page language", () => {
    click(button());
    click(item("한국어"));
    expect(localStorage.getItem(LOCALE_KEY)).toBe("ko");
    expect(followed).toBeNull();
    expect(menu().hidden).toBe(true);
    expect(document.activeElement).toBe(button());
  });
});
