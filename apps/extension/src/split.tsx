import {
  ArrowsInSimple,
  ArrowsOutSimple,
  Columns,
  Equals,
  Eye,
  EyeSlash,
  LinkSimple,
  Rows,
  Tabs,
} from "@phosphor-icons/react";
import { useAtom } from "jotai";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { syncScrollAtom, useT } from "@/settings";
import { cn, mini } from "@/ui";

const dot =
  "size-[7px] flex-none rounded-full bg-line data-[tone=done]:bg-[#228738] data-[tone=error]:bg-[#d63d3d] data-[tone=pending]:animate-blink data-[tone=pending]:bg-accent motion-reduce:animate-none";

export type Mode = "row" | "column" | "tabs";
export type Tone = "idle" | "pending" | "done" | "error";
export interface Pane {
  i: number;
  title: string;
  icon: ReactNode;
  tone: Tone;
  status: string;
  actions?: ReactNode;
  body: ReactNode;
}
interface Layout {
  mode: Mode;
  sizes: Record<number, number>;
  hidden: number[];
  max: number | null;
  tab: number;
}
const store = "modu.split.v1";
const fallback: Layout = { mode: "row", sizes: {}, hidden: [], max: null, tab: 0 };
function load(): Layout {
  try {
    const v = JSON.parse(localStorage.getItem(store) || "{}");
    return {
      ...fallback,
      ...v,
      mode: ["row", "column", "tabs"].includes(v.mode) ? v.mode : "row",
      hidden: Array.isArray(v.hidden) ? v.hidden.filter(Number.isInteger) : [],
      max: Number.isInteger(v.max) ? v.max : null,
    };
  } catch {
    return fallback;
  }
}
const modes = [
  { mode: "row" as const, label: "sideBySide" as const, Icon: Columns },
  { mode: "column" as const, label: "stacked" as const, Icon: Rows },
  { mode: "tabs" as const, label: "tabs" as const, Icon: Tabs },
];
// Minimum pane length in px before a split collapses into tabs or stops resizing.
const minimum = { row: 260, column: 150 };

export function SplitView({
  panes,
  summary,
  last,
  stamp,
}: {
  panes: Pane[];
  summary: ReactNode;
  last?: string;
  /** Changes whenever an answer in the latest turn arrives. */
  stamp?: string;
}) {
  const t = useT();
  const [layout, setLayout] = useState(load);
  const [sync, setSync] = useAtom(syncScrollAtom);
  const [box, setBox] = useState({ w: 1200, h: 800 });
  const [dragging, setDragging] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const scrollers = useRef(new Map<number, HTMLDivElement>());
  const syncing = useRef<number | null>(null);
  const patch = useCallback((p: Partial<Layout>) => setLayout((l) => ({ ...l, ...p })), []);
  useEffect(() => {
    try {
      localStorage.setItem(store, JSON.stringify(layout));
    } catch {}
  }, [layout]);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setBox({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const shown = panes.filter((p) => !layout.hidden.includes(p.i));
  const visible = shown.length ? shown : panes;
  const maxed = visible.find((p) => p.i === layout.max);
  const fits =
    layout.mode === "row"
      ? box.w >= visible.length * minimum.row
      : box.h >= visible.length * minimum.column;
  const mode: Mode = maxed ? layout.mode : layout.mode !== "tabs" && !fits ? "tabs" : layout.mode;
  const tab = visible.find((p) => p.i === layout.tab) ?? visible[0];
  const open = maxed ? [maxed] : mode === "tabs" ? (tab ? [tab] : []) : visible;
  const grow = (i: number) => layout.sizes[i] ?? 1;
  const axis = mode === "column" ? "column" : "row";

  // Programmatic scrolls must not trigger scroll sync between panes.
  const quietly = useCallback((move: () => void) => {
    requestAnimationFrame(() => {
      syncing.current = -1;
      move();
      requestAnimationFrame(() => {
        syncing.current = null;
      });
    });
  }, []);
  // Chat behaviour: a new question jumps to the bottom of every pane.
  const atBottom = useRef(new Map<number, boolean>());
  useEffect(() => {
    if (!last) return;
    quietly(() => {
      for (const el of scrollers.current.values()) el.scrollTop = el.scrollHeight;
    });
  }, [last, quietly]);
  // When an answer lands in a pane the reader was following, show it from its first line.
  useEffect(() => {
    if (!last || !stamp) return;
    quietly(() => {
      for (const [i, el] of scrollers.current) {
        if (atBottom.current.get(i) === false) continue;
        const turn = el.querySelector<HTMLElement>(`[data-turn="${CSS.escape(last)}"]`);
        if (turn)
          el.scrollTop = turn.offsetHeight <= el.clientHeight ? el.scrollHeight : turn.offsetTop;
      }
    });
  }, [last, stamp, quietly]);

  useEffect(() => {
    if (layout.max === null) return;
    const esc = (e: globalThis.KeyboardEvent) => {
      const el = document.activeElement;
      if (e.key !== "Escape" || el?.closest("textarea, input, dialog, [role=listbox]")) return;
      patch({ max: null });
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [layout.max, patch]);

  function follow(from: number) {
    if (!sync || syncing.current !== null) return;
    const src = scrollers.current.get(from);
    if (!src) return;
    const turns = [...src.querySelectorAll<HTMLElement>("[data-turn]")];
    const anchor = turns.find((t) => t.offsetTop + t.offsetHeight > src.scrollTop) ?? turns.at(-1);
    if (!anchor) return;
    const ratio = (src.scrollTop - anchor.offsetTop) / Math.max(1, anchor.offsetHeight);
    syncing.current = from;
    for (const [i, el] of scrollers.current) {
      if (i === from) continue;
      const mate = el.querySelector<HTMLElement>(
        `[data-turn="${CSS.escape(anchor.dataset.turn || "")}"]`,
      );
      if (mate) el.scrollTop = mate.offsetTop + ratio * mate.offsetHeight;
    }
    requestAnimationFrame(() => {
      syncing.current = null;
    });
  }

  function limits(a: number, b: number) {
    const total = open.reduce((n, p) => n + grow(p.i), 0);
    const length = (axis === "row" ? box.w : box.h) - (open.length - 1) * 9;
    const unit = Math.max(1, length) / total;
    const floor = Math.min(minimum[axis] / unit, (grow(a) + grow(b)) / 2);
    return { unit, floor, pair: grow(a) + grow(b), total };
  }
  function resize(a: number, b: number, next: number) {
    const { floor, pair } = limits(a, b);
    const v = Math.min(pair - floor, Math.max(floor, next));
    patch({ sizes: { ...layout.sizes, [a]: v, [b]: pair - v } });
  }
  function drag(e: PointerEvent<HTMLDivElement>, a: number, b: number) {
    if (e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const start = axis === "row" ? e.clientX : e.clientY;
    const base = grow(a);
    const { unit, floor, pair } = limits(a, b);
    setDragging(true);
    const move = (m: globalThis.PointerEvent) => {
      const delta = ((axis === "row" ? m.clientX : m.clientY) - start) / unit;
      const v = Math.min(pair - floor, Math.max(floor, base + delta));
      setLayout((l) => ({ ...l, sizes: { ...l.sizes, [a]: v, [b]: pair - v } }));
    };
    const end = () => {
      setDragging(false);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }
  function nudge(e: KeyboardEvent<HTMLDivElement>, a: number, b: number) {
    const { floor, pair, total } = limits(a, b);
    const step = total * (e.shiftKey ? 0.1 : 0.03);
    const back = axis === "row" ? "ArrowLeft" : "ArrowUp";
    const fwd = axis === "row" ? "ArrowRight" : "ArrowDown";
    const map: Record<string, number> = {
      [back]: grow(a) - step,
      [fwd]: grow(a) + step,
      Home: floor,
      End: pair - floor,
      Enter: pair / 2,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    resize(a, b, map[e.key]);
  }
  function hide(i: number) {
    if (visible.length < 2) return;
    patch({ hidden: [...layout.hidden, i], max: layout.max === i ? null : layout.max });
  }
  function tabKey(e: KeyboardEvent<HTMLButtonElement>, k: number) {
    const n = visible.length;
    const to =
      e.key === "ArrowRight"
        ? (k + 1) % n
        : e.key === "ArrowLeft"
          ? (k + n - 1) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : -1;
    if (to < 0) return;
    e.preventDefault();
    patch({ tab: visible[to].i });
    root.current?.querySelector<HTMLButtonElement>(`#split-tab-${visible[to].i}`)?.focus();
  }
  const hiddenPanes = panes.filter((p) => layout.hidden.includes(p.i) && shown.length);

  return (
    <div
      ref={root}
      data-mode={mode}
      data-dragging={dragging || undefined}
      className={cn(
        "border-line flex min-h-0 flex-1 flex-col border-t",
        dragging && "select-none",
        dragging && (axis === "row" ? "cursor-col-resize" : "cursor-row-resize"),
      )}
    >
      <div className="text-muted max-phone:px-2.5 max-phone:py-1.5 flex min-h-12 flex-wrap items-center gap-1.5 px-4 py-2 text-sm">
        <div className="mr-auto min-w-0" role="status" aria-live="polite">
          {summary}
        </div>
        {hiddenPanes.map((p) => (
          <button
            type="button"
            key={p.i}
            className="border-line text-muted hover:bg-faint hover:text-ink gap-[5px] rounded-lg border px-2.5 py-[5px] text-sm"
            onClick={() => patch({ hidden: layout.hidden.filter((h) => h !== p.i) })}
          >
            <Eye />
            {t.show(p.title)}
          </button>
        ))}
        <div className="[&>button]:text-muted [&>button]:aria-pressed:bg-faint [&>button]:aria-pressed:text-accent [&>button]:enabled:hover:bg-faint [&>button]:enabled:hover:text-ink flex items-center gap-0.5 [&>button]:rounded-lg [&>button]:p-[7px] [&>button]:text-lg [&>button]:disabled:opacity-35">
          {modes.map(({ mode: m, label, Icon }) => (
            <button
              type="button"
              key={m}
              title={t[label]}
              aria-label={t[label]}
              aria-pressed={layout.mode === m}
              onClick={() => patch({ mode: m, max: null })}
            >
              <Icon />
            </button>
          ))}
          <span className="bg-line mx-1 h-[18px] w-px" />
          <button
            type="button"
            title={t.equalSize}
            aria-label={t.equalSize}
            disabled={mode === "tabs" || !!maxed}
            onClick={() => patch({ sizes: {} })}
          >
            <Equals />
          </button>
          <button
            type="button"
            title={sync ? t.syncScrollOff : t.syncScroll}
            aria-label={t.syncScroll}
            aria-pressed={sync}
            disabled={open.length < 2}
            onClick={() => setSync(!sync)}
          >
            <LinkSimple />
          </button>
        </div>
      </div>
      {mode === "tabs" && !maxed && visible.length > 1 && (
        <div
          className="border-line flex gap-0.5 overflow-x-auto border-b px-3"
          role="tablist"
          aria-label={t.answers}
        >
          {visible.map((p, k) => (
            <button
              type="button"
              role="tab"
              key={p.i}
              className="text-muted aria-selected:border-accent aria-selected:text-ink gap-[7px] rounded-none border-b-2 border-transparent px-3 py-2.5 text-[15px] whitespace-nowrap"
              id={`split-tab-${p.i}`}
              aria-selected={p === tab}
              aria-controls={`split-pane-${p.i}`}
              tabIndex={p === tab ? 0 : -1}
              onClick={() => patch({ tab: p.i })}
              onKeyDown={(e) => tabKey(e, k)}
            >
              {p.icon}
              {p.title}
              <span className={dot} data-tone={p.tone} title={p.status} />
            </button>
          ))}
        </div>
      )}
      <div ref={body} className={cn("flex min-h-0 flex-1", axis === "column" && "flex-col")}>
        {open.map((p, k) => {
          const next = open[k + 1];
          return [
            <section
              key={p.i}
              id={`split-pane-${p.i}`}
              className="bg-paper flex min-h-0 min-w-0 flex-[1_1_0] flex-col"
              role={mode === "tabs" && !maxed ? "tabpanel" : "region"}
              aria-label={mode === "tabs" && !maxed ? undefined : t.answerOf(p.title)}
              aria-labelledby={mode === "tabs" && !maxed ? `split-tab-${p.i}` : undefined}
              style={{ flexGrow: open.length > 1 ? grow(p.i) : 1 }}
            >
              <header
                className={cn(
                  "border-line flex min-h-11 items-center gap-[7px] border-b pr-2 pl-4 text-[15px]",
                  mode === "tabs" && !maxed ? "bg-paper" : "bg-panel",
                )}
              >
                {p.icon}
                <strong>{p.title}</strong>
                <span className={dot} data-tone={p.tone} />
                <span className="text-muted truncate text-[13px]">{p.status}</span>
                <span className="flex-1" />
                {p.actions}
                <button
                  type="button"
                  className={mini}
                  title={maxed ? t.restore : t.maximize}
                  aria-label={maxed ? t.restoreName(p.title) : t.maximizeName(p.title)}
                  disabled={!maxed && visible.length < 2}
                  onClick={() => patch({ max: maxed ? null : p.i })}
                >
                  {maxed ? <ArrowsInSimple /> : <ArrowsOutSimple />}
                </button>
                <button
                  type="button"
                  className={mini}
                  title={t.hide}
                  aria-label={t.hideName(p.title)}
                  disabled={visible.length < 2}
                  onClick={() => hide(p.i)}
                >
                  <EyeSlash />
                </button>
              </header>
              <div
                className="max-phone:px-3.5 relative min-h-0 flex-1 overflow-auto overscroll-contain px-5"
                ref={(el) => {
                  if (el) scrollers.current.set(p.i, el);
                  else scrollers.current.delete(p.i);
                }}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  atBottom.current.set(p.i, el.scrollHeight - el.scrollTop - el.clientHeight < 48);
                  follow(p.i);
                }}
              >
                {p.body}
              </div>
            </section>,
            next && (
              // biome-ignore lint/a11y/useSemanticElements: a focusable splitter needs role="separator"; <hr> cannot take focus.
              <div
                key={`${p.i}-${next.i}`}
                className={cn(
                  "bg-panel before:bg-line hover:before:bg-accent focus-visible:before:bg-accent relative flex-[0_0_9px] touch-none outline-none before:absolute before:transition-colors before:content-[''] focus-visible:shadow-[inset_0_0_0_2px_var(--accent)] focus-visible:outline-none",
                  axis === "row"
                    ? "cursor-col-resize before:inset-x-1 before:inset-y-0"
                    : "cursor-row-resize before:inset-x-0 before:inset-y-1",
                  dragging && "before:bg-accent",
                )}
                role="separator"
                tabIndex={0}
                aria-orientation={axis === "row" ? "vertical" : "horizontal"}
                aria-label={t.resize(p.title, next.title)}
                aria-controls={`split-pane-${p.i} split-pane-${next.i}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round((grow(p.i) / (grow(p.i) + grow(next.i))) * 100)}
                title={t.resizeHint}
                onPointerDown={(e) => drag(e, p.i, next.i)}
                onKeyDown={(e) => nudge(e, p.i, next.i)}
                onDoubleClick={() => resize(p.i, next.i, (grow(p.i) + grow(next.i)) / 2)}
              />
            ),
          ];
        })}
      </div>
    </div>
  );
}
