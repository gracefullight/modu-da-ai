import { Check, X } from "@phosphor-icons/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useT } from "@/settings";

export interface Suggestion {
  i: number;
  service: string;
  title: string;
  icon: ReactNode;
}

/** Inline room rename with the titles the other services generated as one-click suggestions. */
export function TitleEditor({
  value,
  suggestions,
  onSave,
  onCancel,
}: {
  value: string;
  suggestions: Suggestion[];
  onSave: (title: string) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState(value);
  const root = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current?.select();
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) onCancel();
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [onCancel]);
  const name = draft.replace(/\s+/g, " ").trim();
  const others = suggestions.filter((s) => s.title !== name);
  return (
    <form
      ref={root}
      className="relative mx-[7px] flex max-w-[480px] min-w-0 flex-1 items-center gap-0.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (name) onSave(name.slice(0, 60));
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onCancel();
        }
      }}
    >
      <input
        ref={field}
        value={draft}
        maxLength={60}
        aria-label={t.chatName}
        onChange={(e) => setDraft(e.target.value)}
        className="border-accent bg-paper h-10 rounded-[10px] border px-3 text-[17px] font-bold shadow-[0_0_0_2px_color-mix(in_srgb,var(--accent)_25%,transparent)]"
      />
      <button type="submit" title={t.saveName} aria-label={t.saveName} disabled={!name}>
        <Check />
      </button>
      <button type="button" title={t.cancel} aria-label={t.cancelRename} onClick={onCancel}>
        <X />
      </button>
      {!!others.length && (
        <div className="animate-pop border-line bg-paper absolute top-[calc(100%+6px)] left-0 z-10 w-[min(420px,calc(100vw-24px))] rounded-xl border p-1 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.18),0_1px_2px_rgba(0,0,0,0.08)] motion-reduce:animate-none">
          <p className="text-muted px-2.5 pt-1.5 pb-1 text-[13px]">{t.otherNames}</p>
          {others.map((s) => (
            <button
              type="button"
              key={s.i}
              aria-label={t.suggestion(s.service, s.title)}
              className="flex w-full justify-start gap-2.5 px-2.5 py-2 text-left font-normal"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setDraft(s.title);
                field.current?.focus();
              }}
            >
              {s.icon}
              <span className="min-w-0 flex-1 truncate">{s.title}</span>
              <small className="text-muted flex-none text-[13px]">{s.service}</small>
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
