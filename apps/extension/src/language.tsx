import { CaretDown, Check, Translate } from "@phosphor-icons/react";
import { useAtom } from "jotai";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { LANGS, type Lang, messages } from "@/i18n";
import { langAtom } from "@/settings";
import { cn } from "@/ui";

/**
 * Menu button showing the current language. Opening it lists 한국어 and English; picking one saves it.
 * Keyboard: Enter, Space or the arrow keys open the menu, arrows/Home/End move, Enter or Space picks,
 * Escape closes and returns focus to the button.
 */
export function LanguageMenu({ up = false, className }: { up?: boolean; className?: string }) {
  const [lang, setLang] = useAtom(langAtom);
  const t = messages[lang];
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(0);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const current = Math.max(
    0,
    LANGS.findIndex(([l]) => l === lang),
  );

  useEffect(() => {
    if (open) items.current[focus]?.focus();
  }, [open, focus]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const show = (at: number) => {
    setFocus(at);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const pick = (l: Lang) => {
    setLang(l);
    close();
  };
  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    show(e.key === "ArrowUp" ? LANGS.length - 1 : current);
  };
  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = LANGS.length;
    const to: Record<string, number> = {
      ArrowDown: (focus + 1) % n,
      ArrowUp: (focus + n - 1) % n,
      Home: 0,
      End: n - 1,
    };
    if (e.key in to) {
      e.preventDefault();
      setFocus(to[e.key]);
    } else if (e.key === "Escape") {
      // Keep the surrounding dialog open and the split view's Escape shortcut idle.
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        ref={button}
        type="button"
        id={`${id}-button`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        aria-label={`${t.language}: ${LANGS[current][1]}`}
        title={t.language}
        className="aria-expanded:bg-hover gap-1.5 rounded-lg px-2.5 py-1.5 text-[14px]"
        onClick={() => (open ? setOpen(false) : show(current))}
        onKeyDown={onButtonKey}
      >
        <Translate />
        <span lang={lang}>{LANGS[current][1]}</span>
        <CaretDown size={14} weight="bold" className="text-muted" />
      </button>
      {open && (
        <div
          role="menu"
          id={`${id}-menu`}
          aria-labelledby={`${id}-button`}
          tabIndex={-1}
          onKeyDown={onMenuKey}
          className={cn(
            "animate-pop border-line bg-paper absolute right-0 z-10 w-44 rounded-xl border p-1 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.18),0_1px_2px_rgba(0,0,0,0.08)] motion-reduce:animate-none",
            up ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]",
          )}
        >
          {LANGS.map(([l, name], i) => (
            <button
              key={l}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={l === lang}
              lang={l}
              tabIndex={i === focus ? 0 : -1}
              className="aria-checked:text-accent focus:bg-hover flex w-full justify-start gap-2.5 px-2.5 py-2 text-left font-normal aria-checked:font-bold"
              onClick={() => pick(l)}
            >
              <span className="flex-1">{name}</span>
              {l === lang && <Check size={16} weight="bold" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
