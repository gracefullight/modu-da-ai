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
  sync: boolean;
  tab: number;
}
const store = "modu.split.v1";
const fallback: Layout = { mode: "row", sizes: {}, hidden: [], max: null, sync: true, tab: 0 };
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
  { mode: "row" as const, label: "좌우로 나란히", Icon: Columns },
  { mode: "column" as const, label: "위아래로 나란히", Icon: Rows },
  { mode: "tabs" as const, label: "탭으로 하나씩", Icon: Tabs },
];
// Minimum pane length in px before a split collapses into tabs or stops resizing.
const minimum = { row: 260, column: 150 };

export function SplitView({
  panes,
  summary,
  last,
}: {
  panes: Pane[];
  summary: ReactNode;
  last?: string;
}) {
  const [layout, setLayout] = useState(load);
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

  // Keep the newest question in view whenever a turn is added or another room opens.
  useEffect(() => {
    if (!last) return;
    requestAnimationFrame(() => {
      for (const el of scrollers.current.values())
        el.querySelector(`[data-turn="${CSS.escape(last)}"]`)?.scrollIntoView({ block: "start" });
    });
  }, [last]);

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
    if (!layout.sync || syncing.current !== null) return;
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
    <div ref={root} className="split" data-mode={mode} data-dragging={dragging || undefined}>
      <div className="split-bar">
        <div className="split-summary" role="status" aria-live="polite">
          {summary}
        </div>
        {hiddenPanes.map((p) => (
          <button
            type="button"
            key={p.i}
            className="split-chip"
            onClick={() => patch({ hidden: layout.hidden.filter((h) => h !== p.i) })}
          >
            <Eye />
            {p.title} 보이기
          </button>
        ))}
        <div className="split-tools">
          {modes.map(({ mode: m, label, Icon }) => (
            <button
              type="button"
              key={m}
              title={label}
              aria-label={label}
              aria-pressed={layout.mode === m}
              onClick={() => patch({ mode: m, max: null })}
            >
              <Icon />
            </button>
          ))}
          <span className="split-rule" />
          <button
            type="button"
            title="같은 크기로"
            aria-label="같은 크기로"
            disabled={mode === "tabs" || !!maxed}
            onClick={() => patch({ sizes: {} })}
          >
            <Equals />
          </button>
          <button
            type="button"
            title={layout.sync ? "스크롤 따로 움직이기" : "스크롤 함께 움직이기"}
            aria-label="스크롤 함께 움직이기"
            aria-pressed={layout.sync}
            disabled={open.length < 2}
            onClick={() => patch({ sync: !layout.sync })}
          >
            <LinkSimple />
          </button>
        </div>
      </div>
      {mode === "tabs" && !maxed && visible.length > 1 && (
        <div className="split-tabs" role="tablist" aria-label="답변">
          {visible.map((p, k) => (
            <button
              type="button"
              role="tab"
              key={p.i}
              id={`split-tab-${p.i}`}
              aria-selected={p === tab}
              aria-controls={`split-pane-${p.i}`}
              tabIndex={p === tab ? 0 : -1}
              onClick={() => patch({ tab: p.i })}
              onKeyDown={(e) => tabKey(e, k)}
            >
              {p.icon}
              {p.title}
              <span className="split-dot" data-tone={p.tone} title={p.status} />
            </button>
          ))}
        </div>
      )}
      <div ref={body} className="split-body" style={{ flexDirection: axis }}>
        {open.map((p, k) => {
          const next = open[k + 1];
          return [
            <section
              key={p.i}
              id={`split-pane-${p.i}`}
              className="pane"
              role={mode === "tabs" && !maxed ? "tabpanel" : "region"}
              aria-label={mode === "tabs" && !maxed ? undefined : `${p.title} 답변`}
              aria-labelledby={mode === "tabs" && !maxed ? `split-tab-${p.i}` : undefined}
              style={{ flexGrow: open.length > 1 ? grow(p.i) : 1 }}
            >
              <header className="pane-head">
                {p.icon}
                <strong>{p.title}</strong>
                <span className="split-dot" data-tone={p.tone} />
                <span className="pane-status">{p.status}</span>
                <span className="space" />
                {p.actions}
                <button
                  type="button"
                  title={maxed ? "원래 크기로" : "이 답변만 크게"}
                  aria-label={maxed ? `${p.title} 원래 크기로` : `${p.title} 크게 보기`}
                  disabled={!maxed && visible.length < 2}
                  onClick={() => patch({ max: maxed ? null : p.i })}
                >
                  {maxed ? <ArrowsInSimple /> : <ArrowsOutSimple />}
                </button>
                <button
                  type="button"
                  title="이 답변 숨기기"
                  aria-label={`${p.title} 숨기기`}
                  disabled={visible.length < 2}
                  onClick={() => hide(p.i)}
                >
                  <EyeSlash />
                </button>
              </header>
              <div
                className="pane-scroll"
                ref={(el) => {
                  if (el) scrollers.current.set(p.i, el);
                  else scrollers.current.delete(p.i);
                }}
                onScroll={() => follow(p.i)}
              >
                {p.body}
              </div>
            </section>,
            next && (
              // biome-ignore lint/a11y/useSemanticElements: a focusable splitter needs role="separator"; <hr> cannot take focus.
              <div
                key={`${p.i}-${next.i}`}
                className="splitter"
                role="separator"
                tabIndex={0}
                aria-orientation={axis === "row" ? "vertical" : "horizontal"}
                aria-label={`${p.title}와 ${next.title} 크기 조절`}
                aria-controls={`split-pane-${p.i} split-pane-${next.i}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round((grow(p.i) / (grow(p.i) + grow(next.i))) * 100)}
                title="끌어서 크기 조절 · 두 번 눌러 같은 크기로"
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
