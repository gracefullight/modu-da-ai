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
import { services } from "../session";
import "./PromptBar.css";

const commands = [
  {
    key: "summary",
    name: "/요약",
    description: "핵심만 세 줄로 정리",
    icon: TextAlignLeft,
    text: "다음 내용을 핵심만 세 줄로 요약해 줘.\n",
  },
  {
    key: "compare",
    name: "/비교",
    description: "같은 기준으로 장단점 비교",
    icon: Scales,
    text: "다음 선택지의 장단점을 같은 기준으로 비교해 줘.\n",
  },
  {
    key: "code",
    name: "/코드",
    description: "오류와 개선점 검토",
    icon: Code,
    text: "다음 코드에서 오류 가능성과 개선점을 찾아 줘.\n",
  },
];
const sources = [
  ...services.map((s, i) => ({
    key: String(i),
    name: s.name,
    description: "이 AI만 선택",
    icon: [Cube, StarFour, ChatCircleDots][i],
  })),
  { key: "all", name: "전체", description: "세 AI 모두 선택", icon: UsersThree },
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
}: Props) {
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
    if (open === "at") return sources.filter((s) => s.name.toLowerCase().includes(query));
    if (open === "slash")
      return commands.filter((c) => c.name.replace(/^\//, "").startsWith(query));
    return [];
  }, [open, query]);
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
    <div className="compose prompt-bar" ref={rootRef} data-busy={busy || undefined}>
      {shown && (
        <div
          role="listbox"
          id="prompt-choices"
          className="prompt-bar__menu"
          aria-label={open === "at" ? "전송 대상" : "질문 템플릿"}
        >
          <span ref={glowRef} className="prompt-bar__glow" aria-hidden="true" />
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
                className="prompt-bar__row"
                onMouseDown={(e) => e.preventDefault()}
                onPointerMove={() => setActive(i)}
                onClick={() => pick(row)}
              >
                <span className="prompt-bar__row-icon">
                  <Icon size={19} />
                </span>
                <span className="prompt-bar__row-name">{row.name}</span>
                <span className="prompt-bar__row-desc">{row.description}</span>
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
        aria-label="질문"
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
      <div className="targets">
        {children(
          <button
            type="button"
            className="prompt-bar__shortcut"
            disabled={locked}
            title="질문 템플릿 열기"
            aria-expanded={shown && open === "slash"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setDismissed(true);
              setPlusOpen(!shown);
              setActive(0);
              inputRef.current?.focus();
            }}
          >
            <Command size={16} /> 템플릿 <kbd>/</kbd>
          </button>,
        )}
      </div>
    </div>
  );
}
