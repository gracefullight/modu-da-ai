import { CaretDown, Check, Globe } from "@phosphor-icons/react";
import { type KeyboardEvent, type MouseEvent, useEffect, useId, useRef, useState } from "react";
import { chooseLocale, locale as current, localeHref, t } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Locale } from "@/site";

const options: [Locale, string][] = [
  ["ko", "한국어"],
  ["en", "English"],
];
const currentIndex = options.findIndex(([l]) => l === current);
const hrefsNow = () => ({ ko: localeHref("ko"), en: localeHref("en") });

/**
 * Language menu: a button showing the current language opens 한국어 / English links. They are plain
 * links (hreflang, lang), so they also work in a new tab and without storage; the target keeps
 * the sub-path, query string and section.
 */
export function LangMenu({
  className,
  menuClassName = "top-full right-0 mt-1.5",
}: {
  className?: string;
  /** Where the menu opens relative to the button. */
  menuClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [focusAt, setFocusAt] = useState(currentIndex);
  // Refreshed on open: the section hash changes as the reader scrolls.
  const [hrefs, setHrefs] = useState(hrefsNow);
  const id = useId();
  const buttonId = `${id}-button`;
  const menuId = `${id}-menu`;
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) items.current[focusAt]?.focus();
  }, [open, focusAt]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    // Focus moving to another control (Tab, screen reader jumps) also closes it. A focusout with
    // no target (Safari does not focus clicked buttons) is left to the pointerdown check.
    const away = (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (next && !root.current?.contains(next)) setOpen(false);
    };
    const el = root.current;
    document.addEventListener("pointerdown", outside);
    el?.addEventListener("focusout", away);
    return () => {
      document.removeEventListener("pointerdown", outside);
      el?.removeEventListener("focusout", away);
    };
  }, [open]);

  function show(at: number) {
    setHrefs(hrefsNow());
    setFocusAt(at);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function onButtonKey(e: KeyboardEvent<HTMLButtonElement>) {
    // Enter and Space arrive as a click.
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      show(e.key === "ArrowDown" ? currentIndex : options.length - 1);
    }
  }

  function onMenuKey(e: KeyboardEvent<HTMLDivElement>) {
    const n = options.length;
    const at = items.current.indexOf(document.activeElement as HTMLAnchorElement);
    const move = (to: number) => {
      e.preventDefault();
      items.current[(to + n) % n]?.focus();
    };
    if (e.key === "ArrowDown") move(at + 1);
    else if (e.key === "ArrowUp") move(at - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(n - 1);
    else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      // Focus moves on to the next control as usual.
      setOpen(false);
    } else if (e.key === " ") {
      // Links only follow Enter by default; menu items also take Space.
      e.preventDefault();
      items.current[at]?.click();
    }
  }

  function onPick(e: MouseEvent<HTMLAnchorElement>, l: Locale) {
    const href = chooseLocale(l);
    if (l !== current) {
      // Picks up a blocked-storage flag and the section scrolled to since the menu opened.
      e.currentTarget.href = href;
      return;
    }
    // Already here: keep the choice and skip the reload. Modified clicks still open a new tab.
    if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
      e.preventDefault();
      close();
    }
  }

  return (
    <div ref={root} className={cn("relative shrink-0", className)}>
      <button
        ref={button}
        id={buttonId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => (open ? setOpen(false) : show(currentIndex))}
        onKeyDown={onButtonKey}
        className="border-foreground/10 bg-foreground/[0.03] text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground aria-expanded:text-foreground inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors"
      >
        <Globe aria-hidden className="size-3.5" />
        <span className="sr-only">{t({ ko: "언어", en: "Language" })} </span>
        <span lang={current} data-current-label>
          {options[currentIndex][1]}
        </span>
        <CaretDown
          aria-hidden
          weight="bold"
          className={cn("size-3 transition-transform", open && "rotate-180")}
        />
      </button>
      <div
        id={menuId}
        role="menu"
        aria-labelledby={buttonId}
        hidden={!open}
        onKeyDown={onMenuKey}
        className={cn(
          "border-foreground/10 bg-background/95 absolute z-50 min-w-full rounded-xl border p-1 shadow-lg backdrop-blur-xl",
          menuClassName,
        )}
      >
        {options.map(([l, name], i) => (
          <a
            key={l}
            ref={(el) => {
              items.current[i] = el;
            }}
            role="menuitem"
            tabIndex={-1}
            href={hrefs[l]}
            lang={l}
            hrefLang={l}
            aria-current={l === current ? "true" : undefined}
            onClick={(e) => onPick(e, l)}
            className={cn(
              "focus:bg-foreground/[0.06] flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm whitespace-nowrap transition-colors outline-none",
              l === current
                ? "text-foreground font-medium"
                : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground focus:text-foreground",
            )}
          >
            {name}
            <Check
              aria-hidden
              weight="bold"
              className={cn("size-3.5", l !== current && "invisible")}
            />
          </a>
        ))}
      </div>
    </div>
  );
}
