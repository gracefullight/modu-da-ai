// React Bits PromptBar, adapted for controlled Korean input and multi-service routing.
// Copyright (c) 2026 David Haz. See public/React-Bits-LICENSE.txt.
import {
  ArrowElbowDownLeft,
  ChatCircleDots,
  Code,
  Command,
  Cube,
  Scales,
  StarFour,
  TextAlignLeft,
  UsersThree,
} from "@phosphor-icons/react";
import {
  type ClipboardEventHandler,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Messages } from "@/i18n";
import { services } from "@/session";
import { useT } from "@/settings";
import { cn } from "@/ui";

const commandKeys = [
  ["summary", TextAlignLeft],
  ["compare", Scales],
  ["code", Code],
] as const;
const commands = (t: Messages): Row[] =>
  commandKeys.map(([key, icon], i) => {
    const [name, description, text] = t.commands[i];
    return { key, name, description, icon, text };
  });
const sources = (t: Messages): Row[] => [
  ...t.services.map((name, i) => ({
    key: String(i),
    name,
    description: t.onlyThis,
    icon: [Cube, StarFour, ChatCircleDots][i],
  })),
  { key: "all", name: t.all, description: t.allThree, icon: UsersThree },
];
type Row = { key: string; name: string; description: string; icon: typeof Code; text?: string };
const parseToken = (draft: string) => {
  const m = /(^|\s)([@/])([\p{L}\p{N}_-]*)$/u.exec(draft);
  if (!m) return null;
  return {
    kind: m[2] === "@" ? "at" : "slash",
    query: m[3].toLowerCase(),
    start: m.index + m[1].length,
  };
};
interface Props {
  draft: string;
  edit: (s: string) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  locked: boolean;
  placeholder: string;
  onSend: () => void;
  onPaste: ClipboardEventHandler<HTMLTextAreaElement>;
  onSelect: (next: boolean[]) => void;
  attachments: ReactNode;
  children: (shortcut: ReactNode) => ReactNode;
  busy: boolean;
  /** Sits in the bottom dock under a conversation instead of the welcome screen. */
  docked?: boolean;
}
export function PromptBar({
  draft,
  edit,
  inputRef,
  locked,
  placeholder,
  onSend,
  onPaste,
  onSelect,
  attachments,
  children,
  busy,
  docked = false,
}: Props) {
  const t = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLSpanElement>(null);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastOpen = useRef<string | null>(null);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(true);
  const [plusOpen, setPlusOpen] = useState(false);
  const token = dismissed ? null : parseToken(draft);
  const open = locked ? null : plusOpen ? "slash" : token?.kind;
  const query = plusOpen ? "" : (token?.query ?? "");
  const list = useMemo<Row[]>(() => {
    if (open === "at") return sources(t).filter((s) => s.name.toLowerCase().includes(query));
    if (open === "slash")
      return commands(t).filter((c) => c.name.replace(/^\//, "").startsWith(query));
    return [];
  }, [open, query, t]);
  const cursor = Math.min(active, Math.max(0, list.length - 1));
  const shown = !!open && list.length > 0;
  const closeMenus = () => {
    setPlusOpen(false);
    setDismissed(true);
    setActive(0);
  };
  useLayoutEffect(() => {
    const glow = glowRef.current;
    if (!glow || !open || !list.length) {
      lastOpen.current = null;
      return;
    }
    const row = rowRefs.current[cursor];
    if (!row) return;
    const fresh = lastOpen.current !== open;
    lastOpen.current = open;
    if (fresh) glow.style.transition = "none";
    glow.style.top = `${row.offsetTop}px`;
    glow.style.height = `${row.offsetHeight}px`;
    glow.style.opacity = "1";
    if (fresh) {
      void glow.offsetHeight;
      glow.style.transition = "";
    }
    row.scrollIntoView({ block: "nearest" });
  }, [open, cursor, list]);
  useEffect(() => {
    if (!shown) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setPlusOpen(false);
        setDismissed(true);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [shown]);
  const pick = (row: Row) => {
    if (locked) return;
    const base = token && !plusOpen ? draft.slice(0, token.start) : draft;
    if (row.text) edit(base + (base && !/\s$/.test(base) ? "\n" : "") + row.text);
    else {
      edit(base);
      onSelect(services.map((_, i) => row.key === "all" || row.key === String(i)));
    }
    closeMenus();
    requestAnimationFrame(() => {
      const el = inputRef.current;
      el?.focus({ preventScroll: true });
      if (el) el.setSelectionRange(el.value.length, el.value.length);
    });
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (locked || e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (shown) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((cursor + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length);
        return;
      }
      if ((e.key === "Enter" && !e.shiftKey) || (e.key === "Tab" && !e.shiftKey)) {
        e.preventDefault();
        pick(list[cursor]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenus();
        return;
      }
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };
  return (
    <div
      ref={rootRef}
      data-busy={busy || undefined}
      className={cn(
        "bg-paper focus-within:border-accent max-phone:rounded-2xl max-phone:px-2.5 max-phone:py-3 @container relative rounded-[22px] border border-[#a9bad3] px-[18px] pt-[19px] pb-[15px] shadow-[0_10px_35px_-12px_#244c872f,0_2px_5px_#1f488809] focus-within:shadow-[0_0_0_2px_var(--accent),0_14px_38px_-16px_#245cd738]",
        docked && "mx-auto max-w-[960px] pt-3",
      )}
    >
      {shown && (
        <div
          role="listbox"
          id="prompt-choices"
          data-popover
          className="animate-pop border-line bg-paper absolute bottom-[calc(100%+8px)] left-0 z-2 max-h-[30dvh] w-[min(400px,100%)] origin-bottom overflow-auto rounded-xl border p-1 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.14),0_1px_2px_rgba(0,0,0,0.08)] motion-reduce:animate-none"
          aria-label={open === "at" ? t.targets : t.templates}
        >
          <span
            ref={glowRef}
            className="bg-faint ease-out-soft pointer-events-none absolute inset-x-1 rounded-lg opacity-0 transition-[top,height,opacity] duration-220 motion-reduce:transition-none"
            aria-hidden="true"
          />
          {list.map((row, i) => {
            const Icon = row.icon;
            return (
              <button
                type="button"
                key={row.key}
                id={`prompt-${row.key}`}
                ref={(el) => {
                  rowRefs.current[i] = el;
                }}
                role="option"
                aria-selected={i === cursor}
                tabIndex={-1}
                className="aria-selected:text-accent relative z-1 flex h-11 w-full items-center justify-start gap-2.5 rounded-lg px-2 text-left font-normal outline-none [-webkit-tap-highlight-color:transparent] hover:bg-transparent"
                onMouseDown={(e) => e.preventDefault()}
                onPointerMove={() => setActive(i)}
                onClick={() => pick(row)}
              >
                <span className="inline-flex w-5 flex-none justify-center">
                  <Icon size={19} />
                </span>
                <span className="flex-none text-[15px] font-medium">{row.name}</span>
                <span className="text-muted min-w-0 flex-auto truncate text-left text-sm font-normal">
                  {row.description}
                </span>
                {cursor === i && <ArrowElbowDownLeft size={16} />}
              </button>
            );
          })}
        </div>
      )}
      {attachments}
      <textarea
        ref={inputRef}
        readOnly={locked}
        value={draft}
        rows={2}
        className={cn(
          "max-phone:text-base block [field-sizing:content] max-h-[24vh] resize-none px-1.5 py-0.5 text-lg",
          docked ? "min-h-[42px]" : "min-h-[76px]",
        )}
        aria-label={t.question}
        aria-autocomplete="list"
        aria-controls={shown ? "prompt-choices" : undefined}
        aria-activedescendant={shown ? `prompt-${list[cursor].key}` : undefined}
        placeholder={placeholder}
        onPaste={onPaste}
        onChange={(e) => {
          edit(e.target.value);
          setPlusOpen(false);
          setDismissed(e.target.selectionStart !== e.target.value.length);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        onClick={(e) => {
          if (e.currentTarget.selectionStart !== draft.length) closeMenus();
        }}
        onBlur={closeMenus}
      />
      <div className="max-phone:gap-1 flex flex-wrap items-center gap-[7px]">
        {children(
          <button
            type="button"
            className={
              "text-muted aria-expanded:bg-faint min-w-9 gap-1 rounded-[9px] p-[7px] text-sm @max-[651px]:mr-auto @max-[531px]:p-1.5"
            }
            disabled={locked}
            title={t.openTemplates}
            aria-expanded={shown && open === "slash"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setDismissed(true);
              setPlusOpen(!shown);
              setActive(0);
              inputRef.current?.focus();
            }}
          >
            <Command size={16} /> {t.template}{" "}
            <kbd className="border-line min-w-[18px] rounded border text-xs leading-[18px] @max-[651px]:hidden">
              /
            </kbd>
          </button>,
        )}
      </div>
    </div>
  );
}
