import { getColor } from "@gracefullight/krds-tokens";
import {
  ArrowSquareOut,
  ArrowsClockwise,
  ArrowUp,
  Bug,
  ChatCircleDots,
  ChatsCircle,
  Check,
  Code,
  Copy,
  Cube,
  DownloadSimple,
  FileText,
  GearSix,
  GithubLogo,
  Heart,
  Lightbulb,
  LinkSimple,
  MagnifyingGlass,
  Moon,
  Paperclip,
  PencilSimple,
  PlugsConnected,
  Plus,
  PushPin,
  Robot,
  Scales,
  ShieldCheck,
  SidebarSimple,
  StarFour,
  Sun,
  Translate,
  Trash,
  X,
} from "@phosphor-icons/react";
import { useAtom } from "jotai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { acceptFor, pack, type Upload, validation } from "@/attachments";
import { errorText, type Messages, messages } from "@/i18n";
import { LanguageMenu } from "@/language";
import LatticeLoader from "@/react-bits/LatticeLoader";
import { PromptBar } from "@/react-bits/PromptBar";
import { search as find, index } from "@/search";
import {
  ask,
  extension,
  openSite,
  previous,
  type Result,
  type Room,
  services,
  serviceTitle,
  status,
  type Turn,
} from "@/session";
import { langAtom, syncScrollAtom, type Theme, themeAtom, useDark } from "@/settings";
import { Speaker } from "@/speaker";
import { type Pane, SplitView, type Tone } from "@/split";
import { TitleEditor } from "@/title";
import { cn, ink, mini, primary, tool } from "@/ui";
import { VoiceButton } from "@/voice";
import "@/index.css";

// Markdown answers: restore readable defaults that Tailwind's preflight resets.
const prose = cn(
  "text-base leading-[1.8]",
  "[&_:is(h1,h2,h3)]:mt-4 [&_:is(h1,h2,h3)]:mb-2 [&_:is(h1,h2,h3)]:text-[19px] [&_:is(h1,h2,h3)]:font-bold [&_:is(h4,h5,h6,th)]:font-bold",
  "[&_:is(p,ul,ol,blockquote)]:my-4 [&_:is(ul,ol)]:pl-[22px] [&_:is(ul,ol)_:is(ul,ol)]:my-0 [&_blockquote]:ml-10 [&_ol]:list-decimal [&_ul]:list-disc",
  "[&_:is(pre,table)]:bg-panel [&_:is(pre,table)]:block [&_:is(pre,table)]:overflow-auto [&_:is(pre,table)]:p-3 [&_:is(th,td)]:px-1",
  "[&_a]:text-accent [&_hr]:border-line [&_a]:underline [&_hr]:my-2",
);

const icons = [Cube, StarFour, ChatCircleDots];
// Retain the original storage namespace for existing installations.
const key = "samsori.rooms.v1";
function read(m: Messages): Room[] {
  try {
    const rooms: Room[] = JSON.parse(localStorage.getItem(key) || "[]");
    for (const r of rooms)
      for (const t of r.turns)
        for (const a of Object.values(t.results))
          if (a.pending) {
            a.pending = false;
            a.code = "interrupted";
            a.error = m.errors.interrupted;
          }
    return rooms;
  } catch {
    return [];
  }
}
function elapsed(m: Messages, a?: { started?: number; ended?: number }) {
  if (!a?.started || !a.ended) return "";
  return m.seconds((a.ended - a.started) / 1000);
}
function tone(m: Messages, a?: Result): { tone: Tone; status: string } {
  if (!a) return { tone: "idle", status: "" };
  if (a.pending) return { tone: "pending", status: m.answering };
  if (a.answer) {
    const took = elapsed(m, a);
    return { tone: "done", status: took ? m.answeredIn(took) : m.answered };
  }
  return { tone: "error", status: m.failed };
}
function summary(m: Messages, t?: Turn) {
  if (!t) return null;
  const all = Object.entries(t.results).map(([i, a]) => ({ i: +i, a }));
  const ok = all.filter((x) => x.a.answer && !x.a.pending);
  const waiting = all.filter((x) => x.a.pending).length;
  const failed = all.length - ok.length - waiting;
  if (!t.settled || waiting)
    return (
      <LatticeLoader
        label={m.arrived(all.length - waiting, all.length)}
        format={m.duration}
        cellSize={4}
        pattern="orbit"
        color="var(--accent)"
      />
    );
  const fast = ok
    .filter((x) => x.a.started && x.a.ended)
    .sort(
      (x, y) => (x.a.ended ?? 0) - (x.a.started ?? 0) - ((y.a.ended ?? 0) - (y.a.started ?? 0)),
    )[0];
  const parts = [
    failed ? m.someFailed(ok.length, failed) : m.allAnswered(ok.length),
    fast && ok.length > 1 ? m.fastest(m.services[fast.i], elapsed(m, fast.a)) : "",
    t.started ? m.total(m.seconds((t.settled - t.started) / 1000)) : "",
  ];
  return (
    <span className={cn(failed > 0 && "text-danger")}>{parts.filter(Boolean).join(" · ")}</span>
  );
}
// Three tilted service tiles; hovering fans them out.
const tiles = [
  "translate-x-3.5 translate-y-2 -rotate-[18deg] rounded-[23px_23px_8px_23px] bg-linear-145 from-[#8b72e9] to-[#5735bb] text-white group-hover:-translate-x-[5px] group-hover:translate-y-1 group-hover:-rotate-[24deg]",
  "z-1 -translate-y-2 scale-[1.16] -rotate-4 rounded-[22px_22px_22px_6px] bg-linear-135 from-[#60acff] to-[#155ce7] to-72% text-white group-hover:-translate-y-4 group-hover:scale-[1.22] group-hover:rotate-0",
  "-translate-x-3.5 translate-y-2 rotate-[18deg] rounded-[23px_23px_8px_23px] bg-linear-135 from-[#ffe799] to-[#ffbf26] text-[#67400c] group-hover:translate-x-[5px] group-hover:translate-y-1 group-hover:rotate-[24deg]",
];
function Emblem() {
  return (
    <div
      className="group isolate mx-auto mb-[18px] flex h-[106px] items-center justify-center perspective-[600px]"
      aria-hidden="true"
    >
      {icons.map((Icon, i) => (
        <span
          key={services[i].name}
          className={cn(
            "ease-spring grid h-[70px] w-[76px] place-items-center shadow-[inset_0_2px_3px_#ffffff70,inset_0_-4px_5px_#25158422,0_9px_15px_-7px_#31227944] transition-transform duration-400",
            tiles[i],
          )}
        >
          <Icon size={36} weight="fill" />
        </span>
      ))}
    </div>
  );
}
const REPO = "https://github.com/gracefullight/modu-da-ai";
const SPONSOR = "https://github.com/sponsors/gracefullight";
const OMA = "https://github.com/first-fluke/oh-my-agent";
const about = (m: Messages) =>
  [
    [GithubLogo, m.madeBy, "gracefullight", "https://github.com/gracefullight"],
    [Bug, m.report, m.issues, `${REPO}/issues/new`],
    [Heart, m.sponsor, "GitHub Sponsors", SPONSOR],
    [Code, m.source, "GitHub", REPO],
    [ShieldCheck, m.privacy, "", `${REPO}/blob/main/PRIVACY.md`],
  ] as const;
const version = globalThis.chrome?.runtime?.getManifest?.().version ?? "";
const CONTACT = "gracefullight.dev@gmail.com";
/** Sponsored slot: a static notice and links only, no ad script or tracking. */
function Ad({ m }: { m: Messages }) {
  return (
    <section
      aria-label={m.ad}
      className="border-line mb-2.5 rounded-xl border border-dashed px-3 py-2.5 text-[13px]"
    >
      <p className="flex items-center gap-1.5 font-bold">
        <span className="border-line text-muted rounded border px-1 text-[11px] font-bold">
          {m.ad}
        </span>
        {m.adTitle}
      </p>
      <p className="text-muted mt-1 leading-[1.6] break-keep">{m.adBody}</p>
      <p className="mt-1.5 flex gap-3">
        <a href={SPONSOR} target="_blank" rel="noreferrer" className="text-accent font-bold">
          {m.sponsor}
        </a>
        <a
          href={`mailto:${CONTACT}?subject=${encodeURIComponent(m.adSubject)}`}
          target="_blank"
          rel="noreferrer"
          className="text-accent font-bold"
          title={CONTACT}
        >
          {m.adEmail}
        </a>
      </p>
    </section>
  );
}

const themes = (m: Messages): [Theme, string][] => [
  ["system", m.themeSystem],
  ["light", m.themeLight],
  ["dark", m.themeDark],
];

function Switch({ label, on, set }: { label: string; on: boolean; set: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => set(!on)}
      className="bg-line aria-checked:bg-brand relative h-7 w-12 shrink-0 rounded-full p-0 transition-colors"
    >
      <span className="absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform in-aria-checked:translate-x-5" />
    </button>
  );
}

function App() {
  const [lang] = useAtom(langAtom);
  const t = messages[lang];
  const [rooms, setRooms] = useState(() => read(t));
  const [sync, setSync] = useAtom(syncScrollAtom);
  const [id, select] = useState("");
  const [fold, toggle] = useState(innerWidth < 950 || localStorage.fold === "yes");
  const [theme, setTheme] = useAtom(themeAtom);
  const dark = useDark();
  const [q, search] = useState("");
  const [draft, edit] = useState("");
  const [enabled, enable] = useState([true, true, true]);
  const [linked, link] = useState<boolean[]>([]);
  const [note, say] = useState("");
  const [storageFail, fail] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [listening, listen] = useState(false);
  const [reading, setReading] = useState(false);
  const [renaming, rename] = useState(false);
  const stopRename = useCallback(() => rename(false), []);
  const picker = useRef<HTMLInputElement>(null);
  const warnings = validation(files, enabled, t.services, t);
  const locked = listening || reading;
  const modal = useRef<HTMLDialogElement>(null);
  const settings = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const active = rooms.find((r) => r.id === id);
  const busy = active?.turns.some((t) => Object.values(t.results).some((r) => r.pending));
  const count = enabled.filter(Boolean).length;
  const refresh = useCallback(() => {
    status()
      .then(link)
      .catch(() => link([]));
  }, []);
  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 30000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(rooms));
      fail(false);
    } catch {
      fail(true);
    }
  }, [rooms]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.docTitle;
  }, [lang, t]);
  useEffect(() => {
    if (note) {
      const timer = setTimeout(() => say(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [note]);
  const go = (next: string) => {
    if (locked) {
      say(t.finishFirst);
      return;
    }
    setFiles([]);
    rename(false);
    select(next);
    edit("");
    if (innerWidth < 950) toggle(true);
    requestAnimationFrame(() => {
      input.current?.focus();
    });
  };
  function update(k: string, f: (room: Room) => Room) {
    setRooms((old) => old.map((r) => (r.id === k ? f(r) : r)));
  }
  function patchTurn(room: string, turn: string, f: (t: Turn) => Turn) {
    update(room, (x) => ({ ...x, turns: x.turns.map((y) => (y.id === turn ? f(y) : y)) }));
  }
  // Each service settles its own pane as soon as it answers or fails.
  function run(r: Room, turn: Turn, i: number, media: Upload[] = []) {
    const started = Date.now();
    patchTurn(r.id, turn.id, (y) => ({
      ...y,
      results: { ...y.results, [i]: { pending: true, started } },
    }));
    // Stream partial text into the pane, at most every 150 ms to spare storage writes.
    let partial = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const live = (text: string) => {
      partial = text;
      timer ??= setTimeout(() => {
        timer = undefined;
        patchTurn(r.id, turn.id, (y) =>
          y.results[i]?.pending
            ? { ...y, results: { ...y.results, [i]: { pending: true, started, answer: partial } } }
            : y,
        );
      }, 150);
    };
    const done = (a: Result) => {
      clearTimeout(timer);
      patchTurn(r.id, turn.id, (y) => ({
        ...y,
        results: { ...y.results, [i]: { ...a, pending: false, started, ended: Date.now() } },
      }));
    };
    return ask(r, i, turn.prompt, media, live, lang)
      .then(
        (a) => {
          done(a);
          if (a.answer) adopt(r, i, a.url, turn.prompt);
        },
        (e) => {
          done({ code: "failed", error: t.errors.failed });
          throw e;
        },
      )
      .finally(refresh);
  }
  // Use the first title any service generates instead of the raw first question.
  // A room the user renamed (or titled before this existed) keeps its name.
  function adopt(r: Room, i: number, url: string | undefined, prompt: string) {
    serviceTitle(r, i, url).then((title) => {
      const name = title?.replace(/\s+/g, " ").trim().slice(0, 60);
      if (!name || name === prompt.trim()) return;
      update(r.id, (x) => {
        const titles = { ...x.titles, [i]: name };
        const fresh =
          !x.named && x.auto === undefined && x.title === x.turns[0]?.prompt.slice(0, 42);
        return fresh ? { ...x, titles, title: name, auto: i } : { ...x, titles };
      });
    });
  }
  // The turn is complete only when every selected service has settled, success or not.
  async function settle(r: Room, t: Turn, jobs: Promise<unknown>[]) {
    patchTurn(r.id, t.id, (y) => ({ ...y, settled: undefined }));
    await Promise.allSettled(jobs);
    patchTurn(r.id, t.id, (y) => ({ ...y, settled: Date.now() }));
  }
  async function send() {
    const prompt = draft.trim();
    if (!prompt || !count || busy || locked || warnings.length) return;
    if (!extension) {
      say(t.installFirst);
      return;
    }
    let media: Upload[] = [];
    if (files.length) {
      setReading(true);
      try {
        media = await pack(files);
      } catch {
        say(t.readFailed);
        return;
      } finally {
        setReading(false);
      }
    }
    const r = active ?? {
      id: crypto.randomUUID(),
      updated: Date.now(),
      title: prompt.slice(0, 42),
      turns: [],
    };
    const turn: Turn = {
      id: crypto.randomUUID(),
      prompt,
      results: {},
      filenames: media.map((f) => f.name),
      started: Date.now(),
    };
    enabled.forEach((b, i) => {
      if (b) turn.results[i] = { pending: true };
    });
    const next = { ...r, updated: Date.now(), turns: [...r.turns, turn] };
    setRooms((old) => [next, ...old.filter((x) => x.id !== r.id)]);
    go(r.id);
    const picked = services.map((_, i) => i).filter((i) => enabled[i]);
    await settle(
      r,
      turn,
      picked.map((i) => run(r, turn, i, media)),
    );
  }
  function retry(turn: Turn, i: number) {
    if (turn.filenames?.length) {
      if (draft || files.length) {
        say(t.clearDraft);
        return;
      }
      edit(turn.prompt);
      enable(services.map((_, j) => i === j));
      say(t.reattach);
      input.current?.focus();
      return;
    }
    if (!active || busy || !confirm(t.resendConfirm)) return;
    settle(active, turn, [run(active, turn, i)]);
  }
  function download() {
    if (!active) return;
    const text = active.turns
      .map(
        (turn) =>
          `## ${turn.prompt}\n\n${Object.entries(turn.results)
            .map(
              ([i, r]) =>
                `### ${t.services[+i]}\n\n${r.answer || errorText(t, +i, r) || t.waiting}\n\n${r.url || ""}`,
            )
            .join("\n\n")}`,
      )
      .join("\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
    a.download = `${active.title}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function result(turn: Turn, i: number, a: Result) {
    const took = elapsed(t, a);
    const error = errorText(t, i, a);
    return (
      <article
        key={i}
        aria-label={t.answerOf(t.services[i])}
        className="group/answer mt-3 min-w-0 wrap-anywhere"
      >
        {a.pending && (
          <LatticeLoader
            className="text-muted py-2"
            label={t.writing}
            format={t.duration}
            color="var(--accent)"
            cellSize={5}
            pattern="orbit"
          />
        )}
        {a.answer && (
          <div className={cn(prose, "[&>:first-child]:mt-0 [&>:last-child]:mb-1")}>
            <Markdown
              remarkPlugins={[gfm]}
              skipHtml
              components={{
                img: () => null,
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noreferrer">
                    {children}
                  </a>
                ),
              }}
            >
              {/* Answers saved before 0.4.14 may still carry 이음큐브's [cite-N] markers. */}
              {a.answer.replace(/[ \t]*\[cite-[\w.:-]+\]/g, "")}
            </Markdown>
          </div>
        )}
        {error && (
          <div className="border-line bg-panel text-muted rounded-xl border px-4 py-3">
            {error}
            {!a.answer && active?.turns.at(-1) === turn && (
              <button
                className="text-accent mt-2 flex px-0"
                type="button"
                disabled={busy || locked}
                onClick={() => retry(turn, i)}
              >
                <ArrowsClockwise />
                {turn.filenames?.length ? t.retryAttach : t.retry}
              </button>
            )}
          </div>
        )}
        {!a.pending && (
          <footer className="text-muted -ml-[5px] flex min-h-8 items-center gap-0.5 [&_button]:p-[5px] [&_svg]:text-lg">
            {a.answer && <Speaker text={a.answer} disabled={listening} />}
            {a.answer && (
              <button
                type="button"
                title={t.copy}
                onClick={() =>
                  navigator.clipboard
                    .writeText(a.answer || "")
                    .then(() => say(t.copied))
                    .catch(() => say(t.clipboardFailed))
                }
              >
                <Copy />
              </button>
            )}
            <button
              type="button"
              title={a.url ? t.openThread : t.openService}
              onClick={() => openSite(i, a.url)}
            >
              <ArrowSquareOut />
            </button>
            {took && <small className="ml-1 text-[13px]">{took}</small>}
          </footer>
        )}
      </article>
    );
  }
  function panes(r: Room): Pane[] {
    const used = services.map((_, i) => i).filter((i) => r.turns.some((t) => t.results[i]));
    return used.map((i) => {
      const Icon = icons[i];
      const latest = [...r.turns].reverse().find((t) => t.results[i])?.results[i];
      return {
        i,
        title: t.services[i],
        icon: <Icon size={20} weight="fill" className={ink[i]} />,
        ...tone(t, latest),
        actions: (
          <button
            type="button"
            className={mini}
            title={latest?.url ? t.openThread : t.openService}
            aria-label={t.openOriginal(t.services[i])}
            onClick={() => openSite(i, latest?.url)}
          >
            <ArrowSquareOut />
          </button>
        ),
        body: r.turns.map((turn) => {
          const sent = !!turn.results[i];
          // One chat exchange: my message on the right, this service's reply below it.
          return (
            <div key={turn.id} data-turn={turn.id} className="pt-5 pb-3">
              <div
                className={cn(
                  "ml-auto flex w-fit max-w-[85%] flex-col items-end gap-1.5",
                  !sent && "opacity-55",
                )}
              >
                {!!turn.filenames?.length && sent && (
                  <p className="text-muted flex items-center gap-1.5 text-sm wrap-anywhere">
                    <Paperclip />
                    {turn.filenames.join(" · ")}
                  </p>
                )}
                <p className="bg-faint rounded-[20px] rounded-br-md px-4 py-2.5 wrap-anywhere whitespace-pre-wrap">
                  {turn.prompt}
                </p>
                {!sent && (
                  <small className="text-muted text-[13px]">{t.notSent(t.services[i])}</small>
                )}
              </div>
              {sent && result(turn, i, turn.results[i])}
            </div>
          );
        }),
      };
    });
  }
  const docs = useMemo(() => index(rooms), [rooms]);
  const hits = useMemo(() => find(docs, q), [docs, q]);
  const composer = (docked: boolean) => (
    <PromptBar
      key={id}
      docked={docked}
      draft={draft}
      edit={edit}
      inputRef={input}
      locked={locked}
      busy={!!busy}
      onSend={send}
      onSelect={enable}
      placeholder={active ? t.placeholderFollowUp : t.placeholder}
      onPaste={(e) => {
        if (!locked && e.clipboardData.files.length) {
          e.preventDefault();
          const f = Array.from(e.clipboardData.files);
          setFiles((old) => [...old, ...f].slice(0, 20));
        }
      }}
      attachments={
        <>
          {" "}
          <input
            type="file"
            hidden
            ref={picker}
            multiple={!enabled[2]}
            accept={acceptFor(enabled)}
            onChange={(e) => {
              const picked = Array.from(e.currentTarget.files ?? []);
              setFiles((old) =>
                [...old, ...picked].filter(
                  (f, i, a) =>
                    a.findIndex(
                      (v) =>
                        v.name === f.name && v.size === f.size && v.lastModified === f.lastModified,
                    ) === i,
                ),
              );
              e.target.value = "";
            }}
          />
          {!!files.length && (
            <div className="flex max-h-[22vh] flex-wrap gap-2 overflow-auto px-1 pb-3 text-left">
              {files.map((f) => (
                <div
                  className="border-line bg-faint flex max-w-full min-w-0 items-center gap-1.5 rounded-xl border py-[3px] pr-1 pl-2.5"
                  key={f.name + f.lastModified + f.size}
                >
                  <FileText />
                  <span className="max-w-[230px] truncate" title={f.name}>
                    {f.name}
                  </span>
                  <small className="text-muted text-[13px] whitespace-nowrap">
                    {Math.max(1, Math.ceil(f.size / 1024))} KB
                  </small>
                  <button
                    disabled={reading}
                    type="button"
                    aria-label={t.removeFile(f.name)}
                    onClick={() => setFiles(files.filter((x) => x !== f))}
                  >
                    <X />
                  </button>
                </div>
              ))}
              <small className="text-muted w-full text-[13px] wrap-anywhere">
                {t.uploadNote}
                {enabled[1] ? t.adotDaily : ""}
              </small>
              {warnings.map((w) => (
                <div key={w} role="alert" className="text-danger w-full text-[13px] wrap-anywhere">
                  {w}
                </div>
              ))}
            </div>
          )}
        </>
      }
    >
      {(shortcut) => (
        <>
          {services.map((s, i) => {
            const Icon = icons[i];
            return (
              <button
                type="button"
                key={s.name}
                title={active && previous(active, i) ? t.continueThread : t.newThread}
                disabled={reading}
                aria-pressed={enabled[i]}
                onClick={() => enable(enabled.map((v, j) => (j === i ? !v : v)))}
                className="border-line text-muted aria-pressed:bg-faint aria-pressed:text-ink max-phone:gap-[3px] max-phone:px-1.5 max-phone:text-xs max-phone:aria-[pressed=false]:line-through max-phone:[&_svg]:text-[15px] rounded-[20px] border px-[11px] py-[7px] text-sm aria-pressed:border-[color-mix(in_srgb,var(--accent)_22%,var(--paper))] aria-[pressed=false]:[&_svg]:grayscale"
              >
                <Icon weight="fill" className={ink[i]} />
                {t.services[i]}
                {enabled[i] && (
                  <Check size={15} weight="bold" className="text-accent max-phone:hidden" />
                )}
              </button>
            );
          })}
          <div className="flex-1 @max-[651px]:h-0 @max-[651px]:basis-full" />
          <div className="ml-auto flex items-center gap-1.5 @max-[651px]:ml-0 @max-[651px]:flex-1">
            {shortcut}
            <button
              type="button"
              className={tool}
              title={t.attach}
              aria-label={t.attach}
              disabled={locked || !count}
              onClick={() => picker.current?.click()}
            >
              <Paperclip />
            </button>
            <VoiceButton
              key={id}
              disabled={reading}
              onBusy={(on) => {
                if (on) window.speechSynthesis?.cancel();
                listen(on);
              }}
              onText={(s) => {
                edit((old) => old + (old && !/\s$/.test(old) ? " " : "") + s);
                input.current?.focus();
              }}
            />
          </div>
          <button
            type="button"
            className="bg-brand ease-out-soft max-phone:size-[35px] size-11 rounded-full text-white transition-[transform,background] duration-200 enabled:hover:-translate-y-0.5 enabled:hover:bg-[#0b459e] enabled:active:scale-[.94] disabled:bg-[#dce4f0] disabled:text-[#526786] disabled:opacity-100 motion-reduce:enabled:hover:translate-y-0"
            title={t.sendTo(count)}
            disabled={!count || !draft.trim() || busy || locked || !!warnings.length}
            onClick={send}
          >
            <ArrowUp size={25} weight="bold" />
          </button>
        </>
      )}
    </PromptBar>
  );
  return (
    <div
      className={cn(
        "bg-paper text-ink max-phone:text-sm flex h-dvh tracking-[-0.018em]",
        dark && "dark",
      )}
    >
      {!fold && (
        <aside className="border-line bg-panel max-tablet:fixed max-tablet:inset-y-0 max-tablet:left-0 max-tablet:z-3 max-tablet:shadow-[15px_0_60px_#10264c26] flex w-[260px] flex-none flex-col border-r px-[18px]">
          <header className="flex h-[78px] items-center gap-[9px] pl-1.5">
            <div className="mr-0.5 flex h-8 -skew-x-[13deg] items-center gap-[3px]">
              <i className="h-[21px] w-[7px] rounded-[5px] bg-[#165bd9]" />
              <i className="h-[30px] w-[7px] rounded-[5px] bg-[#488aff]" />
              <i className="h-4 w-[7px] rounded-[5px] bg-[#7862cf]" />
            </div>
            <b className="text-[23px] font-[820] tracking-[-0.06em] whitespace-nowrap">
              {t.appName}
            </b>
            <div className="flex-1" />
            <button
              type="button"
              title={t.collapse}
              onClick={() => {
                toggle(true);
                localStorage.fold = "yes";
              }}
            >
              <SidebarSimple />
            </button>
          </header>
          <button
            type="button"
            className={primary}
            onClick={() => {
              go("");
              search("");
            }}
          >
            <Plus weight="bold" />
            {t.newChat}
          </button>
          <label className="border-line text-muted my-3.5 flex items-center gap-[9px] border-b p-2.5 focus-within:shadow-[0_2px_var(--accent)]">
            <MagnifyingGlass />
            <input
              value={q}
              placeholder={t.searchChats}
              aria-label={t.searchChats}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <h3 className="text-muted mx-2.5 mt-4 mb-2.5 text-[13px] font-bold">
            {q.trim() ? t.results : t.chats}{" "}
            <small className="ml-1 text-[13px]">{hits.length}</small>
          </h3>
          <nav className="flex-1 overflow-auto">
            {hits.map(({ room: r, snippet }) => (
              <button
                type="button"
                key={r.id}
                aria-current={id === r.id}
                onClick={() => go(r.id)}
                className="aria-[current=true]:bg-hover aria-[current=true]:text-accent w-full items-start justify-start px-2.5 py-[11px] text-left"
              >
                {r.pin ? (
                  <PushPin weight="fill" className="mt-0.5 flex-none" />
                ) : (
                  <ChatsCircle className="mt-0.5 flex-none" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{r.title}</span>
                  {snippet && (
                    <small className="text-muted mt-0.5 line-clamp-2 text-[12px] leading-[1.5] font-normal break-all">
                      <span className="mr-1 font-bold">
                        {snippet.field === "prompt" ? t.question : t.answer}
                      </span>
                      {snippet.parts.map((p, n) =>
                        p.hit ? (
                          <mark
                            // biome-ignore lint/suspicious/noArrayIndexKey: parts never reorder.
                            key={n}
                            className="text-ink rounded-sm bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]"
                          >
                            {p.text}
                          </mark>
                        ) : (
                          p.text
                        ),
                      )}
                    </small>
                  )}
                </span>
              </button>
            ))}
            {!hits.length && (
              <p className="text-muted my-[13px] px-2.5 text-[13px] leading-[1.75] whitespace-pre-line">
                {q ? t.noResults : t.noChats}
              </p>
            )}
          </nav>
          <footer className="border-line border-t pt-[11px] pb-5">
            <Ad m={t} />
            <button
              type="button"
              className="w-full justify-start px-2.5 py-[11px] text-left"
              onClick={() => settings.current?.showModal()}
            >
              <GearSix />
              {t.settings}
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="min-w-0 flex-1 justify-start px-2.5 py-[11px] text-left"
                onClick={() => setTheme(dark ? "light" : "dark")}
              >
                {dark ? <Sun /> : <Moon />}
                {dark ? t.lightMode : t.darkMode}
              </button>
              <LanguageMenu up />
            </div>
          </footer>
        </aside>
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="max-tablet:px-3 max-phone:min-h-[58px] max-phone:flex-wrap max-phone:gap-px max-phone:[&>button]:p-1.5 flex min-h-[72px] items-center gap-1 px-[26px]">
          {fold && (
            <>
              <button
                type="button"
                title={t.expand}
                onClick={() => {
                  toggle(false);
                  localStorage.fold = "no";
                }}
              >
                <SidebarSimple />
              </button>
              <button type="button" title={t.newChat} onClick={() => go("")}>
                <Plus />
              </button>
            </>
          )}
          {active && renaming ? (
            <TitleEditor
              value={active.title}
              suggestions={Object.entries(active.titles ?? {}).map(([k, title]) => {
                const Icon = icons[+k];
                return {
                  i: +k,
                  service: t.services[+k],
                  title,
                  icon: <Icon weight="fill" className={ink[+k]} />,
                };
              })}
              onCancel={stopRename}
              onSave={(title) => {
                if (title !== active.title) update(id, (r) => ({ ...r, title, named: true }));
                rename(false);
              }}
            />
          ) : (
            <strong
              className="max-phone:max-w-[22vw] mx-[7px] truncate text-[17px]"
              title={
                active?.auto !== undefined && !active.named
                  ? t.namedBy(t.services[active.auto])
                  : undefined
              }
            >
              {active?.title || t.newChat}
            </strong>
          )}
          {active && (
            <>
              {!renaming && (
                <button type="button" title={t.rename} onClick={() => rename(true)}>
                  <PencilSimple />
                </button>
              )}
              <button
                type="button"
                title={active.pin ? t.unpin : t.pin}
                onClick={() => update(id, (r) => ({ ...r, pin: !r.pin }))}
              >
                <PushPin weight={active.pin ? "fill" : "regular"} />
              </button>
              <button type="button" title={t.saveMarkdown} onClick={download}>
                <DownloadSimple />
              </button>
              <button
                type="button"
                title={t.deleteChat}
                disabled={busy || locked}
                onClick={() => {
                  if (confirm(t.deleteConfirm)) {
                    setRooms(rooms.filter((r) => r.id !== id));
                    go("");
                  }
                }}
              >
                <Trash />
              </button>
            </>
          )}
          <div className="flex-1" />
          <button
            type="button"
            className="border-line max-phone:ml-auto max-phone:text-xs max-phone:[&_svg]:hidden flex-none rounded-[22px] border px-3.5 py-2 text-sm"
            onClick={() => {
              refresh();
              modal.current?.showModal();
            }}
          >
            <PlugsConnected />
            {t.connections}{" "}
            <small
              className="text-accent text-[13px] font-bold tabular-nums"
              title={t.connectedCount}
            >
              {linked.filter(Boolean).length}/3
            </small>
          </button>
        </header>
        {storageFail && <div role="alert">{t.storageFull}</div>}
        {!active ? (
          <section className="max-tablet:px-4 max-tablet:py-[22px] grid flex-1 place-items-center overflow-auto px-8 pt-10 pb-[9vh]">
            <div className="w-[min(100%,820px)] min-w-0 text-center">
              <Emblem />
              <h1 className="m-0 text-[clamp(27px,3.1vw,42px)] leading-[1.32] font-bold tracking-[-0.055em] break-keep">
                {t.heroTitle}
              </h1>
              <p className="text-muted max-tablet:text-[15px] max-phone:break-keep mt-3 mb-[34px] text-[17px]">
                {t.heroSub}
              </p>
              {composer(false)}
              <div className="max-phone:gap-0 mt-[23px] flex flex-wrap items-center justify-center gap-2.5">
                {t.starters.map(([name, text], i) => {
                  const Icon = [Lightbulb, Scales, Code][i];
                  return (
                    <button
                      type="button"
                      key={name}
                      className="text-muted max-phone:p-1.5 max-phone:text-[13px] px-3 py-2 text-sm [&_svg]:text-[19px]"
                      onClick={() => {
                        edit(text);
                        input.current?.focus();
                      }}
                    >
                      <Icon />
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        ) : (
          <>
            <SplitView
              panes={panes(active)}
              summary={summary(t, active.turns.at(-1))}
              last={active.turns.at(-1)?.id}
              stamp={JSON.stringify(active.turns.at(-1)?.results ?? {})}
            />
            {/* pb-1 leaves room for the 2px focus ring, which overflow-auto would clip. */}
            <div className="max-phone:px-2.5 max-phone:pt-1.5 max-h-[65vh] overflow-auto px-6 pt-2.5 pb-1 has-[[data-popover]]:overflow-visible">
              {composer(true)}
            </div>
          </>
        )}
        {busy && (
          <div className="text-muted max-phone:text-xs px-3 pt-3.5 pb-[19px] text-center text-[13px] break-keep">
            {t.keepOpen}
          </div>
        )}
      </main>
      <dialog
        ref={modal}
        aria-label={t.connections}
        className="bg-paper text-ink [&>p]:text-muted m-auto w-[min(92vw,500px)] rounded-[20px] px-6 pt-3 pb-[26px] backdrop:bg-[#0b182854] backdrop:backdrop-blur-[3px] [&>p]:my-[15px] [&>p]:leading-[1.65]"
      >
        <header className="flex min-h-[62px] items-center gap-[9px]">
          <h2 className="text-[22px] font-bold">{t.connections}</h2>
          <div className="flex-1" />
          <button type="button" title={t.close} onClick={() => modal.current?.close()}>
            <X />
          </button>
        </header>
        <p>{t.connectIntro}</p>
        {services.map((s, i) => {
          const Icon = icons[i];
          return (
            <div
              className="border-line max-phone:gap-[5px] flex items-center gap-[9px] border-t py-3"
              key={s.name}
            >
              <Icon className={ink[i]} weight="fill" />
              <strong>{t.services[i]}</strong>
              <div className="flex-1" />
              <small className="text-muted max-phone:text-xs text-[13px]">
                {linked[i] ? t.connected : t.signInNeeded}
              </small>
              <button type="button" className="text-accent" onClick={() => openSite(i)}>
                {t.open}
                <ArrowSquareOut />
              </button>
            </div>
          );
        })}
        <p>{t.fileTabs}</p>
        <button type="button" className={cn(primary, "w-full")} onClick={refresh}>
          <ArrowsClockwise />
          {t.recheck}
        </button>
      </dialog>
      <dialog
        ref={settings}
        aria-label={t.settings}
        className="bg-paper text-ink m-auto w-[min(92vw,500px)] rounded-[20px] px-6 pt-3 pb-[26px] backdrop:bg-[#0b182854] backdrop:backdrop-blur-[3px]"
      >
        <header className="flex min-h-[62px] items-center gap-[9px]">
          <h2 className="text-[22px] font-bold">{t.settings}</h2>
          <div className="flex-1" />
          <button type="button" title={t.close} onClick={() => settings.current?.close()}>
            <X />
          </button>
        </header>
        <h3 className="text-muted mt-2 mb-1 text-[13px] font-bold">{t.display}</h3>
        <div className="border-line flex items-center gap-[9px] border-t py-3">
          <Translate />
          <span>{t.language}</span>
          <div className="flex-1" />
          <LanguageMenu />
        </div>
        <div className="border-line flex items-center gap-[9px] border-t py-3">
          {dark ? <Moon /> : <Sun />}
          <span>{t.theme}</span>
          <div className="flex-1" />
          <fieldset className="bg-panel flex gap-0.5 rounded-full p-0.5">
            <legend className="sr-only">{t.theme}</legend>
            {themes(t).map(([value, label]) => (
              <label
                key={value}
                className="text-muted has-checked:bg-paper has-checked:text-ink has-focus-visible:outline-accent cursor-pointer rounded-full px-3 py-1 text-[13px] font-bold has-checked:shadow-sm has-focus-visible:outline-2"
              >
                <input
                  type="radio"
                  name="theme"
                  value={value}
                  checked={theme === value}
                  onChange={() => setTheme(value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </fieldset>
        </div>
        <div className="border-line flex items-center gap-[9px] border-t py-3">
          <LinkSimple />
          <span className="min-w-0">
            {t.syncScroll}
            <small className="text-muted block text-[13px]">{t.syncScrollHint}</small>
          </span>
          <div className="flex-1" />
          <Switch label={t.syncScroll} on={sync} set={setSync} />
        </div>
        <h3 className="text-muted mt-4 mb-1 text-[13px] font-bold">{t.history}</h3>
        <div className="border-line flex items-center gap-[9px] border-t py-3">
          <ChatsCircle />
          <span>{t.savedChats}</span>
          <small className="text-muted text-[13px]">{t.count(rooms.length)}</small>
          <div className="flex-1" />
          <button
            type="button"
            disabled={busy || !rooms.length}
            className="rounded-lg px-3 py-1.5 text-[14px] font-bold text-[#d6332a] hover:bg-[#d6332a14] disabled:opacity-40"
            onClick={() => {
              if (!confirm(t.deleteAllConfirm(rooms.length))) return;
              setRooms([]);
              go("");
              say(t.deletedAll);
            }}
          >
            <Trash />
            {t.deleteAll}
          </button>
        </div>
        <small className="text-muted block pt-1 text-[13px]">{t.localOnly}</small>
        <h3 className="text-muted mt-4 mb-1 text-[13px] font-bold">{t.about}</h3>
        {about(t).map(([Icon, label, value, href]) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="border-line hover:bg-hover -mx-2 flex items-center gap-[9px] rounded-lg border-t px-2 py-3"
          >
            <Icon />
            <span>{label}</span>
            <div className="flex-1" />
            <small className="text-muted text-[13px]">{value}</small>
            <ArrowSquareOut className="text-muted" />
          </a>
        ))}
        <small className="text-muted block pt-1 text-[13px]">
          {t.fullName} {version}
        </small>
        <a
          href={OMA}
          target="_blank"
          rel="noreferrer"
          className="border-line hover:bg-hover mt-5 flex items-start gap-3 rounded-2xl border p-4"
        >
          <Robot className="text-accent mt-0.5 size-7 shrink-0" weight="duotone" />
          <span className="min-w-0">
            <strong className="block">oh-my-agent</strong>
            <span className="text-muted mt-1 block text-[13px] leading-[1.6] break-keep">
              {t.omaBody}
            </span>
            <span className="text-accent mt-2 inline-flex items-center gap-1 text-[13px] font-bold">
              {t.viewOnGitHub} <ArrowSquareOut />
            </span>
          </span>
        </a>
      </dialog>
      {note && (
        <div
          className="bg-ink text-paper fixed bottom-[55px] left-1/2 -translate-x-1/2 rounded-[10px] px-5 py-3"
          role="status"
        >
          {note}
        </div>
      )}
    </div>
  );
}
document.documentElement.style.setProperty("--brand", getColor("primary.60"));
document.documentElement.style.setProperty("--ink", getColor("gray.90"));
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
