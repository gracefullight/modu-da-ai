// React Bits · David Haz. See public/React-Bits-LICENSE.txt.

import React, { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/ui";

export type LatticeStatus = "working" | "done" | "error";
export type LatticePatternName =
  "arrow" | "dots" | "orbit" | "ripple" | "snake" | "spiral" | "sweep" | "spin" | "rain" | "pulse";
export type LatticeGrid = 3 | 4;

export interface LatticePattern {
  cells: (number | null)[];
  loop?: number;
  scale?: number;
  lit?: 0.25 | 0.35 | 0.45 | 0.62;
}

export interface LatticeLoaderProps {
  label?: string;
  doneLabel?: string;
  errorLabel?: string;
  status?: LatticeStatus;
  pattern?: LatticePatternName | LatticePattern;
  grid?: LatticeGrid;
  shape?: "square" | "round";
  color?: string;
  doneColor?: string;
  errorColor?: string;
  cellSize?: number;
  gap?: number;
  fontSize?: number;
  step?: number;
  idleOpacity?: number;
  glow?: boolean;
  glowColor?: string;
  showTimer?: boolean;
  elapsed?: number;
  /** Timer text for a number of seconds, in the UI language. */
  format?: (seconds: number) => string;
  className?: string;
  style?: CSSProperties;
}

type ResolvedPattern = { cells: (number | null)[]; loop: number; scale: number; lit?: number };

const PATTERNS: Record<LatticePatternName, Partial<Record<LatticeGrid, ResolvedPattern>>> = {
  arrow: { 3: { cells: [1, 2, 3, 0, 1, 2, 1, 2, 3], loop: 7.2, scale: 1 } },
  dots: { 3: { cells: [0, 1, 2, 0, 1, 2, 0, 1, 2], loop: 3, scale: 2.4 } },
  ripple: { 3: { cells: [2, 1, 2, 1, 0, 1, 2, 1, 2], loop: 4.8, scale: 1.5 } },
  spiral: { 3: { cells: [0, 1, 2, 7, 8, 3, 6, 5, 4], loop: 9, scale: 1.2, lit: 0.35 } },
  orbit: {
    3: { cells: [0, 1, 2, 7, null, 3, 6, 5, 4], loop: 8, scale: 1.2 },
    4: {
      cells: [0, 1, 2, 3, 11, null, null, 4, 10, null, null, 5, 9, 8, 7, 6],
      loop: 6,
      scale: 1.2,
      lit: 0.45,
    },
  },
  snake: {
    3: { cells: [0, 1, 2, 5, 4, 3, 6, 7, 8], loop: 9, scale: 1, lit: 0.35 },
    4: {
      cells: [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12],
      loop: 16,
      scale: 1,
      lit: 0.25,
    },
  },
  sweep: {
    4: { cells: [0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6], loop: 5, scale: 1, lit: 0.45 },
  },
  spin: {
    4: { cells: [0, 0, 1, 1, 0, 0, 1, 1, 3, 3, 2, 2, 3, 3, 2, 2], loop: 4, scale: 1.6, lit: 0.35 },
  },
  rain: {
    4: { cells: [0, 2, 1, 3, 1, 3, 2, 4, 2, 4, 3, 5, 3, 5, 4, 6], loop: 4, scale: 1.2, lit: 0.35 },
  },
  pulse: {
    4: {
      cells: [2, 1, 1, 2, 1, 0, 0, 1, 1, 0, 0, 1, 2, 1, 1, 2],
      loop: 2.4,
      scale: 2.5,
      lit: 0.45,
    },
  },
};
const DEFAULT_PATTERN: Record<LatticeGrid, LatticePatternName> = { 3: "orbit", 4: "sweep" };
const MARKS: Record<LatticeGrid, Record<"done" | "error", number[]>> = {
  3: { done: [2, 3, 5, 7], error: [0, 2, 4, 6, 8] },
  4: { done: [7, 8, 10, 13], error: [0, 3, 5, 6, 9, 10, 12, 15] },
};

const resolvePattern = (
  pattern: LatticePatternName | LatticePattern,
  grid: LatticeGrid,
): ResolvedPattern => {
  if (typeof pattern === "string") {
    const named = PATTERNS[pattern];
    return named?.[grid] || (PATTERNS[DEFAULT_PATTERN[grid]][grid] as ResolvedPattern);
  }
  const cells = Array.from({ length: grid * grid }, (_, i) => pattern.cells[i] ?? null);
  const max = Math.max(0, ...cells.filter((v) => v != null));
  return {
    cells,
    loop: pattern.loop ?? max + 4.2,
    scale: pattern.scale ?? 1,
    lit: pattern.lit ?? 0.62,
  };
};
const seconds = (s: number) =>
  s < 60 ? `${s.toFixed(1)}초` : `${Math.floor(s / 60)}분 ${(s % 60).toFixed(1)}초`;

const LatticeLoader: React.FC<LatticeLoaderProps> = ({
  label = "답변 대기 중",
  doneLabel = "완료",
  errorLabel = "실패",
  status = "working",
  pattern = "orbit",
  grid = 3,
  shape = "round",
  color = "currentColor",
  doneColor = "#22c55e",
  errorColor = "#ef4444",
  cellSize = 6,
  gap = 2,
  fontSize = 14,
  step = 90,
  idleOpacity = 0.15,
  glow = false,
  glowColor = "",
  showTimer = true,
  elapsed,
  format = seconds,
  className = "",
  style,
}) => {
  const n: LatticeGrid = grid === 4 ? 4 : 3;
  const pat = resolvePattern(pattern, n);
  const marks = MARKS[n];
  const d = step * pat.scale;
  const cycle = Math.round(pat.loop * d);

  const timerRef = useRef<HTMLSpanElement>(null);
  const dsRef = useRef(0);
  const markRef = useRef<"done" | "error">("done");
  const mark = status === "working" ? markRef.current : status;
  markRef.current = mark;
  const [announce, setAnnounce] = useState(`${label}`);
  const formatRef = useRef(format);
  formatRef.current = format;

  const paint = React.useCallback((ds: number) => {
    dsRef.current = ds;
    if (timerRef.current) timerRef.current.textContent = formatRef.current(ds / 10);
  }, []);

  useLayoutEffect(() => {
    if (elapsed != null) {
      paint(Math.round(elapsed * 10));
      return undefined;
    }
    if (status !== "working") return undefined;
    const startedAt = performance.now();
    paint(0);
    const id = setInterval(() => paint(Math.floor((performance.now() - startedAt) / 100)), 100);
    return () => clearInterval(id);
  }, [status, elapsed, paint]);

  useEffect(() => {
    if (status === "working") setAnnounce(`${label}`);
    else
      setAnnounce(
        `${status === "done" ? doneLabel : errorLabel}${showTimer ? ` ${formatRef.current(dsRef.current / 10)}` : ""}`,
      );
  }, [status, label, doneLabel, errorLabel, showTimer]);

  const working = status === "working";
  const anim = { 45: "animate-lattice-45", 35: "animate-lattice-35", 25: "animate-lattice-25" };
  const cell = cn(
    "size-(--ll-cell) rounded-[max(1px,calc(var(--ll-cell)*0.25))] bg-(--ll-color) opacity-(--ll-idle)",
    shape === "round" && "rounded-full",
  );
  const text = (on: boolean) =>
    cn(
      "whitespace-nowrap transition-[opacity,filter] duration-200 motion-reduce:blur-none",
      on ? "static opacity-100 blur-none" : "absolute top-0 left-0 opacity-0 blur-[2px]",
    );
  return (
    <span
      role="status"
      className={cn(
        "relative inline-flex items-center gap-[calc(var(--ll-font)*0.625)] leading-none text-(length:--ll-font) [--ll-peak:1]",
        className,
      )}
      data-status={status}
      style={
        {
          "--ll-n": n,
          "--ll-cell": `${cellSize}px`,
          "--ll-gap": `${gap}px`,
          "--ll-font": `${fontSize}px`,
          "--ll-color": color,
          "--ll-mark": status === "error" ? errorColor : doneColor,
          "--ll-idle": idleOpacity,
          "--ll-glow": glowColor || color,
          "--ll-mark-glow": glowColor || (status === "error" ? errorColor : doneColor),
          "--ll-cycle": `${cycle}ms`,
          ...style,
        } as CSSProperties
      }
    >
      <span className="grid flex-none" aria-hidden="true">
        <span
          className={cn(
            "col-start-1 row-start-1 grid grid-cols-[repeat(var(--ll-n),var(--ll-cell))] gap-(--ll-gap) transition-opacity duration-200 motion-reduce:[--ll-peak:0.7]",
            !working && "opacity-0",
          )}
        >
          {pat.cells.map((unit, i) => {
            const lit = pat.lit && pat.lit !== 0.62 ? Math.round(pat.lit * 100) : 0;
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-size grid; cells never reorder.
                key={i}
                className={cn(
                  cell,
                  unit == null
                    ? "animate-none opacity-[calc(var(--ll-idle)*0.47)]"
                    : (anim[lit as keyof typeof anim] ?? "animate-lattice"),
                  unit != null &&
                    glow &&
                    "shadow-[0_0_calc(var(--ll-cell)*1.2)_calc(var(--ll-cell)*0.12)_var(--ll-glow)]",
                  !working && "[animation-play-state:paused]",
                  "motion-reduce:[animation-delay:0ms]! motion-reduce:[animation-duration:1400ms]!",
                )}
                style={unit == null ? undefined : { animationDelay: `${Math.round(unit * d)}ms` }}
              />
            );
          })}
        </span>
        <span
          className={cn(
            "ease-out-soft col-start-1 row-start-1 grid origin-center grid-cols-[repeat(var(--ll-n),var(--ll-cell))] gap-(--ll-gap) transition-[opacity,scale] motion-reduce:scale-100",
            working ? "scale-90 opacity-0 duration-160" : "scale-100 opacity-100 duration-200",
          )}
        >
          {pat.cells.map((_, i) => {
            const on = marks[mark].includes(i);
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-size grid; cells never reorder.
                key={i}
                className={cn(
                  cell,
                  "transition-[opacity,background-color] duration-200",
                  on && "bg-(--ll-mark) opacity-(--ll-peak)",
                  on &&
                    glow &&
                    "shadow-[0_0_calc(var(--ll-cell)*1.2)_calc(var(--ll-cell)*0.12)_var(--ll-mark-glow)]",
                )}
              />
            );
          })}
        </span>
      </span>
      <span className="relative inline-block font-medium" aria-hidden="true">
        <span className={text(working)}>{label}</span>
        <span className={text(status === "done")}>{doneLabel}</span>
        <span className={text(status === "error")}>{errorLabel}</span>
      </span>
      {showTimer ? (
        <span
          ref={timerRef}
          className="font-mono text-[calc(var(--ll-font)*0.875)] tabular-nums opacity-60"
          aria-hidden="true"
        >
          {format(0)}
        </span>
      ) : null}
      <span className="sr-only">{announce}</span>
    </span>
  );
};

export default LatticeLoader;
