import { getColor } from "@gracefullight/krds-tokens";
import {
  ArrowSquareOut,
  ArrowsClockwise,
  ArrowUp,
  ChatCircleDots,
  ChatsCircle,
  Check,
  Code,
  Copy,
  Cube,
  DownloadSimple,
  FileText,
  Lightbulb,
  MagnifyingGlass,
  Moon,
  Paperclip,
  PencilSimple,
  PlugsConnected,
  Plus,
  PushPin,
  Scales,
  SidebarSimple,
  StarFour,
  Sun,
  Trash,
  X,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { acceptFor, pack, type Upload, validation } from "./attachments";
import LatticeLoader from "./react-bits/LatticeLoader";
import { PromptBar } from "./react-bits/PromptBar";
import {
  ask,
  extension,
  openSite,
  previous,
  type Result,
  type Room,
  services,
  status,
  type Turn,
} from "./session";
import { Speaker } from "./speaker";
import { type Pane, SplitView, type Tone } from "./split";
import { VoiceButton } from "./voice";
import "./style.css";

const icons = [Cube, StarFour, ChatCircleDots];
// Retain the original storage namespace for existing installations.
const key = "samsori.rooms.v1";
function read(): Room[] {
  try {
    const rooms: Room[] = JSON.parse(localStorage.getItem(key) || "[]");
    for (const r of rooms)
      for (const t of r.turns)
        for (const a of Object.values(t.results))
          if (a.pending) {
            a.pending = false;
            a.error = "답변 수신이 중단됐어요. 원본 탭을 확인하세요.";
          }
    return rooms;
  } catch {
    return [];
  }
}
function elapsed(a?: { started?: number; ended?: number }) {
  if (!a?.started || !a.ended) return "";
  return `${((a.ended - a.started) / 1000).toFixed(1)}초`;
}
function tone(a?: Result): { tone: Tone; status: string } {
  if (!a) return { tone: "idle", status: "" };
  if (a.pending) return { tone: "pending", status: "답변 받는 중" };
  if (a.answer) return { tone: "done", status: elapsed(a) ? `답변 · ${elapsed(a)}` : "답변" };
  return { tone: "error", status: "실패" };
}
function summary(t?: Turn) {
  if (!t) return null;
  const all = Object.entries(t.results).map(([i, a]) => ({ i: +i, a }));
  const ok = all.filter((x) => x.a.answer);
  const waiting = all.filter((x) => x.a.pending).length;
  const failed = all.length - ok.length - waiting;
  if (!t.settled || waiting)
    return (
      <LatticeLoader
        label={`${all.length}곳 중 ${all.length - waiting}곳 도착`}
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
    failed ? `${ok.length}곳 답변 · ${failed}곳 실패` : `${ok.length}곳 모두 답변`,
    fast && ok.length > 1 ? `가장 빠른 곳 ${services[fast.i].name} ${elapsed(fast.a)}` : "",
    t.started ? `전체 ${((t.settled - t.started) / 1000).toFixed(1)}초` : "",
  ];
  return <span data-tone={failed ? "error" : "done"}>{parts.filter(Boolean).join(" · ")}</span>;
}
function Emblem() {
  return (
    <div className="emblem" aria-hidden="true">
      {icons.map((Icon, i) => (
        <span key={services[i].name}>
          <Icon size={36} weight="fill" />
        </span>
      ))}
    </div>
  );
}
function App() {
  const [rooms, setRooms] = useState(read);
  const [id, select] = useState("");
  const [fold, toggle] = useState(innerWidth < 950 || localStorage.fold === "yes");
  const [dark, theme] = useState(localStorage.theme === "dark");
  const [q, search] = useState("");
  const [draft, edit] = useState("");
  const [enabled, enable] = useState([true, true, true]);
  const [linked, link] = useState<boolean[]>([]);
  const [note, say] = useState("");
  const [storageFail, fail] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [listening, listen] = useState(false);
  const [reading, setReading] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const warnings = validation(
    files,
    enabled,
    services.map((s) => s.name),
  );
  const locked = listening || reading;
  const modal = useRef<HTMLDialogElement>(null);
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
    if (note) {
      const t = setTimeout(() => say(""), 3000);
      return () => clearTimeout(t);
    }
  }, [note]);
  const go = (next: string) => {
    if (locked) {
      say("음성 입력이나 파일 읽기를 마친 뒤 이동하세요.");
      return;
    }
    setFiles([]);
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
  function run(r: Room, t: Turn, i: number, media: Upload[] = []) {
    const started = Date.now();
    patchTurn(r.id, t.id, (y) => ({
      ...y,
      results: { ...y.results, [i]: { pending: true, started } },
    }));
    const done = (a: Result) =>
      patchTurn(r.id, t.id, (y) => ({
        ...y,
        results: { ...y.results, [i]: { ...a, pending: false, started, ended: Date.now() } },
      }));
    return ask(r, i, t.prompt, media)
      .then(done, (e) => {
        done({ error: "답변을 받지 못했어요. 원본 탭을 확인하세요." });
        throw e;
      })
      .finally(refresh);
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
      say("Chrome에 확장 프로그램을 설치한 뒤 전송하세요.");
      return;
    }
    let media: Upload[] = [];
    if (files.length) {
      setReading(true);
      try {
        media = await pack(files);
      } catch {
        say("파일을 읽지 못했어요. 다시 선택하세요.");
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
    const t: Turn = {
      id: crypto.randomUUID(),
      prompt,
      results: {},
      filenames: media.map((f) => f.name),
      started: Date.now(),
    };
    enabled.forEach((b, i) => {
      if (b) t.results[i] = { pending: true };
    });
    const next = { ...r, updated: Date.now(), turns: [...r.turns, t] };
    setRooms((old) => [next, ...old.filter((x) => x.id !== r.id)]);
    go(r.id);
    const picked = services.map((_, i) => i).filter((i) => enabled[i]);
    await settle(
      r,
      t,
      picked.map((i) => run(r, t, i, media)),
    );
  }
  function retry(t: Turn, i: number) {
    if (t.filenames?.length) {
      if (draft || files.length) {
        say("먼저 작성 중인 질문을 정리하세요.");
        return;
      }
      edit(t.prompt);
      enable(services.map((_, j) => i === j));
      say("파일을 다시 선택하고 내용을 확인한 뒤 전송하세요.");
      input.current?.focus();
      return;
    }
    if (!active || busy || !confirm("이미 전송된 질문일 수 있어요. 다시 보낼까요?")) return;
    settle(active, t, [run(active, t, i)]);
  }
  function download() {
    if (!active) return;
    const text = active.turns
      .map(
        (t) =>
          `## ${t.prompt}\n\n${Object.entries(t.results)
            .map(
              ([i, r]) =>
                `### ${services[+i].name}\n\n${r.answer || r.error || "답변 대기 중"}\n\n${r.url || ""}`,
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
  function result(t: Turn, i: number, a: Result) {
    const took = elapsed(a);
    return (
      <article key={i} aria-label={`${services[i].name} 답변`}>
        <header>
          <small className="took">{a.pending ? "받는 중" : took ? `${took} 걸림` : ""}</small>
          <div className="space" />
          {a.answer && <Speaker text={a.answer} disabled={listening} />}
          {a.answer && (
            <button
              type="button"
              title="답변 복사"
              onClick={() =>
                navigator.clipboard
                  .writeText(a.answer || "")
                  .then(() => say("복사했어요."))
                  .catch(() => say("클립보드 권한을 확인하세요."))
              }
            >
              <Copy />
            </button>
          )}
          <button
            type="button"
            title={a.url ? "원본 대화 열기" : "서비스 열기"}
            onClick={() => openSite(i, a.url)}
          >
            <ArrowSquareOut />
          </button>
        </header>
        {a.pending && (
          <LatticeLoader
            className="wait"
            label="답변 대기 중"
            color="var(--accent)"
            cellSize={5}
            pattern="orbit"
          />
        )}
        {a.answer && (
          <div className="answer">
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
              {a.answer}
            </Markdown>
          </div>
        )}
        {a.error && (
          <div className="error">
            {a.error}
            {!a.answer && active?.turns.at(-1) === t && (
              <button type="button" disabled={busy || locked} onClick={() => retry(t, i)}>
                <ArrowsClockwise />
                {t.filenames?.length ? "다시 첨부해 보내기" : "다시 보내기"}
              </button>
            )}
          </div>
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
        title: services[i].name,
        icon: <Icon size={20} weight="fill" className={`ink${i}`} />,
        ...tone(latest),
        actions: (
          <button
            type="button"
            title={latest?.url ? "원본 대화 열기" : "서비스 열기"}
            aria-label={`${services[i].name} 원본 열기`}
            onClick={() => openSite(i, latest?.url)}
          >
            <ArrowSquareOut />
          </button>
        ),
        body: r.turns.map((t) => (
          <section key={t.id} data-turn={t.id} className="qa">
            <h2>{t.prompt}</h2>
            {!!t.filenames?.length && t.results[i] && (
              <p className="filenames">
                <Paperclip />
                {t.filenames.join(" · ")}
              </p>
            )}
            {t.results[i] ? (
              result(t, i, t.results[i])
            ) : (
              <p className="skip">이 질문은 {services[i].name}에 보내지 않았어요.</p>
            )}
          </section>
        )),
      };
    });
  }
  const list = rooms
    .filter((r) =>
      [r.title, ...r.turns.map((t) => t.prompt)].join(" ").toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => Number(!!b.pin) - Number(!!a.pin) || b.updated - a.updated);
  const composer = (
    <PromptBar
      key={id}
      draft={draft}
      edit={edit}
      inputRef={input}
      locked={locked}
      busy={!!busy}
      onSend={send}
      onSelect={enable}
      placeholder={active ? "이어서 질문하세요" : "질문을 입력하세요. / 템플릿 · @ AI 선택"}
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
            <div className="uploads">
              {files.map((f) => (
                <div className="upload" key={f.name + f.lastModified + f.size}>
                  <FileText />
                  <span title={f.name}>{f.name}</span>
                  <small>{Math.max(1, Math.ceil(f.size / 1024))} KB</small>
                  <button
                    disabled={reading}
                    type="button"
                    aria-label={`${f.name} 삭제`}
                    onClick={() => setFiles(files.filter((x) => x !== f))}
                  >
                    <X />
                  </button>
                </div>
              ))}
              <small>
                전송하면 선택한 서비스에 파일이 올라갑니다. 모두다아이에는 파일명만 남아요.
                {enabled[1] ? " 에이닷올은 하루 3개까지 가능해요." : ""}
              </small>
              {warnings.map((w) => (
                <div key={w} role="alert">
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
                title={
                  active && previous(active, i) ? "이전 대화에 이어서 질문" : "새 대화에서 질문"
                }
                disabled={reading}
                aria-pressed={enabled[i]}
                onClick={() => enable(enabled.map((v, j) => (j === i ? !v : v)))}
              >
                <Icon weight="fill" className={`ink${i}`} />
                {s.name}
                {enabled[i] && <Check size={15} weight="bold" />}
              </button>
            );
          })}
          <div className="space" />
          <div className="media">
            {shortcut}
            <button
              type="button"
              title="파일 첨부"
              aria-label="파일 첨부"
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
            className="send"
            title={`${count}곳에 전송`}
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
    <div className={`app ${fold ? "fold" : ""} ${dark ? "dark" : ""}`}>
      {!fold && (
        <aside>
          <header>
            <div className="logo">
              <i />
              <i />
              <i />
            </div>
            <b>모두다아이</b>
            <div className="space" />
            <button
              type="button"
              title="메뉴 접기"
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
            className="new"
            onClick={() => {
              go("");
              search("");
            }}
          >
            <Plus weight="bold" />새 대화
          </button>
          <label>
            <MagnifyingGlass />
            <input
              value={q}
              placeholder="대화 검색"
              aria-label="대화 검색"
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <h3>
            내 대화 <small>{list.length}</small>
          </h3>
          <nav>
            {list.map((r) => (
              <button type="button" key={r.id} aria-current={id === r.id} onClick={() => go(r.id)}>
                {r.pin ? <PushPin weight="fill" /> : <ChatsCircle />}
                <span>{r.title}</span>
              </button>
            ))}
            {!list.length && <p>{q ? "검색 결과가 없어요." : "아직 대화가 없어요."}</p>}
          </nav>
          <footer>
            <button
              type="button"
              onClick={() => {
                theme(!dark);
                localStorage.theme = dark ? "light" : "dark";
              }}
            >
              {dark ? <Sun /> : <Moon />}
              {dark ? "라이트 모드" : "다크 모드"}
            </button>
            <small>모두다아이 기록은 이 브라우저에 저장돼요.</small>
          </footer>
        </aside>
      )}
      <main>
        <header className="top">
          {fold && (
            <>
              <button
                type="button"
                title="메뉴 펼치기"
                onClick={() => {
                  toggle(false);
                  localStorage.fold = "no";
                }}
              >
                <SidebarSimple />
              </button>
              <button type="button" title="새 대화" onClick={() => go("")}>
                <Plus />
              </button>
            </>
          )}
          <strong>{active?.title || "새 대화"}</strong>
          {active && (
            <>
              <button
                type="button"
                title="이름 변경"
                onClick={() => {
                  const title = prompt("대화 이름", active.title)?.trim();
                  if (title) update(id, (r) => ({ ...r, title }));
                }}
              >
                <PencilSimple />
              </button>
              <button
                type="button"
                title={active.pin ? "고정 해제" : "대화 고정"}
                onClick={() => update(id, (r) => ({ ...r, pin: !r.pin }))}
              >
                <PushPin weight={active.pin ? "fill" : "regular"} />
              </button>
              <button type="button" title="Markdown 저장" onClick={download}>
                <DownloadSimple />
              </button>
              <button
                type="button"
                title="대화 삭제"
                disabled={busy || locked}
                onClick={() => {
                  if (
                    confirm("모두다아이에서 이 대화를 삭제할까요? 각 AI의 원본은 그대로 남습니다.")
                  ) {
                    setRooms(rooms.filter((r) => r.id !== id));
                    go("");
                  }
                }}
              >
                <Trash />
              </button>
            </>
          )}
          <div className="space" />
          <button
            type="button"
            className="connection"
            onClick={() => {
              refresh();
              modal.current?.showModal();
            }}
          >
            <PlugsConnected />
            연결 관리 <small title="입력 가능한 서비스 수">{linked.filter(Boolean).length}/3</small>
          </button>
        </header>
        {storageFail && (
          <div role="alert">저장 공간이 부족합니다. 대화를 내보내고 오래된 기록을 삭제하세요.</div>
        )}
        {!active ? (
          <section className="welcome">
            <div className="center">
              <Emblem />
              <h1>AI 답변을 나란히 비교하세요</h1>
              <p>질문을 보낼 AI를 아래에서 선택하세요.</p>
              {composer}
              <div className="ideas">
                {[
                  [
                    "아이디어 찾기",
                    "작은 팀이 일주일 안에 만들 수 있는 서비스 아이디어 3개를 제안해 줘.",
                  ],
                  ["장단점 비교", "재택근무와 사무실 근무의 장단점을 같은 기준으로 비교해 줘."],
                  ["코드 검토", "다음 코드에서 오류 가능성과 개선점을 찾아 줘.\n"],
                ].map(([name, text], i) => {
                  const Icon = [Lightbulb, Scales, Code][i];
                  return (
                    <button
                      type="button"
                      key={name}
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
              summary={summary(active.turns.at(-1))}
              last={active.turns.at(-1)?.id}
            />
            <div className="dock">{composer}</div>
          </>
        )}
        <div className="hint">
          {busy
            ? "답변을 받는 동안 이 화면과 원본 탭을 열어 두세요."
            : "개인정보는 입력하지 마세요."}
        </div>
      </main>
      <dialog ref={modal}>
        <header>
          <h2>연결 관리</h2>
          <div className="space" />
          <button type="button" title="닫기" onClick={() => modal.current?.close()}>
            <X />
          </button>
        </header>
        <p>
          이 Chrome 프로필의 로그인 상태를 사용해요. 로그인이 풀리면 해당 사이트를 열어 다시
          로그인하세요.
        </p>
        {services.map((s, i) => {
          const Icon = icons[i];
          return (
            <div className="service" key={s.name}>
              <Icon className={`ink${i}`} weight="fill" />
              <strong>{s.name}</strong>
              <div className="space" />
              <small>{linked[i] ? "입력 가능" : "입력창 확인 필요"}</small>
              <button type="button" onClick={() => openSite(i)}>
                열기
                <ArrowSquareOut />
              </button>
            </div>
          );
        })}
        <p>
          입력 가능 여부만 표시해요. 로그인 여부는 각 사이트에서 확인하세요. 전용 탭을 닫아도 다음
          질문을 보내면 다시 열려요.
        </p>
        <button type="button" className="new" onClick={refresh}>
          <ArrowsClockwise />
          입력창 다시 확인
        </button>
      </dialog>
      {note && (
        <div className="toast" role="status">
          {note}
        </div>
      )}
    </div>
  );
}
document.documentElement.style.setProperty("--blue", getColor("primary.60"));
document.documentElement.style.setProperty("--ink", getColor("gray.90"));
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
