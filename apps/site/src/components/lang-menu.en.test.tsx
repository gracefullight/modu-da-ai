import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KOREAN_CHOICE, LOCALE_KEY } from "@/site";

// i18n reads <html lang> once at import: this file renders the menu on an English page.
document.documentElement.lang = "en";
const { LangMenu } = await import("@/components/lang-menu");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let container: HTMLDivElement;
// happy-dom would follow the link; the menu's own click handler has already run by then.
const stopNavigation = (e: Event) => e.preventDefault();

function render() {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(<LangMenu />));
}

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
  history.replaceState(null, "", "/en/api/?tab=1#opencode");
  localStorage.clear();
  sessionStorage.clear();
  window.addEventListener("click", stopNavigation);
  render();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  window.removeEventListener("click", stopNavigation);
  vi.unstubAllGlobals();
});

describe("LangMenu on an English page", () => {
  it("shows the current language on a closed menu button", () => {
    expect(button().querySelector("[data-current-label]")?.textContent).toBe("English");
    expect(button().textContent).toContain("Language");
    expect(button().getAttribute("aria-haspopup")).toBe("menu");
    expect(button().getAttribute("aria-expanded")).toBe("false");
    expect(button().getAttribute("aria-controls")).toBe(menu().id);
    expect(menu().hidden).toBe(true);
  });

  it("opens on click with the current language focused and marked", () => {
    click(button());
    expect(button().getAttribute("aria-expanded")).toBe("true");
    expect(menu().hidden).toBe(false);
    expect(document.activeElement).toBe(item("English"));
    expect(item("English").getAttribute("aria-current")).toBe("true");
    expect(item("한국어").hasAttribute("aria-current")).toBe(false);
  });

  it("links both languages to the same page with query and hash", () => {
    click(button());
    expect(item("한국어").getAttribute("href")).toBe("/api/?tab=1#opencode");
    expect(item("English").getAttribute("href")).toBe("/en/api/?tab=1#opencode");
    expect(item("한국어").getAttribute("hreflang")).toBe("ko");
    expect(item("한국어").getAttribute("lang")).toBe("ko");
  });

  it("refreshes the links when the section changed before opening", () => {
    history.replaceState(null, "", "/en/api/?tab=1#qwen");
    click(button());
    expect(item("한국어").getAttribute("href")).toBe("/api/?tab=1#qwen");
  });

  it("moves with the arrow, Home and End keys and wraps around", () => {
    key(button(), "ArrowDown");
    expect(document.activeElement).toBe(item("English"));
    key(menu(), "ArrowDown");
    expect(document.activeElement).toBe(item("한국어"));
    key(menu(), "ArrowUp");
    expect(document.activeElement).toBe(item("English"));
    key(menu(), "Home");
    expect(document.activeElement).toBe(item("한국어"));
    key(menu(), "End");
    expect(document.activeElement).toBe(item("English"));
  });

  it("opens on ArrowUp with the last language focused", () => {
    key(button(), "ArrowUp");
    expect(menu().hidden).toBe(false);
    expect(document.activeElement).toBe(item("English"));
  });

  it("closes on Escape and returns focus to the button", () => {
    click(button());
    key(menu(), "Escape");
    expect(menu().hidden).toBe(true);
    expect(button().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button());
  });

  it("closes on Tab, a second button click, and an outside click", () => {
    click(button());
    key(menu(), "Tab");
    expect(menu().hidden).toBe(true);

    click(button());
    click(button());
    expect(menu().hidden).toBe(true);

    click(button());
    act(() => {
      document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    });
    expect(menu().hidden).toBe(true);
  });

  it("stays open for a pointer press inside the menu", () => {
    click(button());
    act(() => {
      item("한국어").dispatchEvent(new Event("pointerdown", { bubbles: true }));
    });
    expect(menu().hidden).toBe(false);
  });

  it("saves 한국어 and links to the clean Korean page", () => {
    click(button());
    key(menu(), "ArrowDown");
    key(menu(), " ");
    expect(localStorage.getItem(LOCALE_KEY)).toBe("ko");
    expect(item("한국어").getAttribute("href")).toBe("/api/?tab=1#opencode");
  });

  it("flags 한국어 when storage is blocked, keeping query and hash", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
    vi.stubGlobal("sessionStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
    click(button());
    click(item("한국어"));
    expect(item("한국어").getAttribute("href")).toBe(`/api/?tab=1&${KOREAN_CHOICE}#opencode`);
  });

  it("flags 한국어 when storage silently drops the value", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    });
    click(button());
    click(item("한국어"));
    expect(item("한국어").getAttribute("href")).toBe(`/api/?tab=1&${KOREAN_CHOICE}#opencode`);
  });
});
