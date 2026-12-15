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
  Lightbulb,
  MagnifyingGlass,
  Moon,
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
import "./style.css";

const icons = [Cube, StarFour, ChatCircleDots];
const key = "samsori.rooms.v1";
function read(): Room[] {
  try {
    const rooms: Room[] = JSON.parse(localStorage.getItem(key) || "[]");
    for (const r of rooms)
      for (const t of r.turns)
        for (const a of Object.values(t.results))
          if (a.pending) {
            a.pending = false;
            a.error = "비교 화면을 닫아 수신이 중단됐어요. 원본 탭을 확인하세요.";
          }
    return rooms;
  } catch {
    return [];
  }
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
  const modal = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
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
    select(next);
    edit("");
    if (innerWidth < 950) toggle(true);
    requestAnimationFrame(() => {
      input.current?.focus();
      scroller.current?.lastElementChild?.scrollIntoView({ block: "start" });
    });
  };
  function update(k: string, f: (room: Room) => Room) {
    setRooms((old) => old.map((r) => (r.id === k ? f(r) : r)));
  }
  function run(r: Room, t: Turn, i: number) {
    ask(r, i, t.prompt).then((a) => {
      update(r.id, (x) => ({
        ...x,
        turns: x.turns.map((y) =>
          y.id === t.id ? { ...y, results: { ...y.results, [i]: a } } : y,
        ),
      }));
      refresh();
    });
  }
  function send() {
    const prompt = draft.trim();
    if (!prompt || !count || busy) return;
    if (!extension) {
      say("Chrome에 확장 프로그램을 설치한 뒤 전송하세요.");
      return;
    }
    const r = active ?? {
      id: crypto.randomUUID(),
      updated: Date.now(),
      title: prompt.slice(0, 42),
      turns: [],
    };
    const t: Turn = { id: crypto.randomUUID(), prompt, results: {} };
    enabled.forEach((b, i) => {
      if (b) t.results[i] = { pending: true };
    });
    const next = { ...r, updated: Date.now(), turns: [...r.turns, t] };
    setRooms((old) => [next, ...old.filter((x) => x.id !== r.id)]);
    go(r.id);
    enabled.forEach((b, i) => {
      if (b) run(r, t, i);
    });
  }
  function retry(t: Turn, i: number) {
    if (
      !active ||
      busy ||
      !confirm("원본에 이미 질문이 도착했을 수도 있어요. 이 서비스에 다시 보낼까요?")
    )
      return;
    update(id, (r) => ({
      ...r,
      turns: r.turns.map((y) =>
        y.id === t.id ? { ...y, results: { ...y.results, [i]: { pending: true } } } : y,
      ),
    }));
    run(active, t, i);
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
    const Icon = icons[i];
    return (
      <article key={i}>
        <header>
          <Icon size={23} weight="fill" className={`ink${i}`} />
          <strong>{services[i].name}</strong>
          <div className="space" />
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
          <button type="button" title="원본 열기" onClick={() => openSite(i, a.url)}>
            <ArrowSquareOut />
          </button>
        </header>
        {a.pending && (
          <p className="wait" role="status">
            답변을 기다리고 있어요
          </p>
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
              <button type="button" disabled={busy} onClick={() => retry(t, i)}>
                <ArrowsClockwise />
                다시 보내기
              </button>
            )}
          </div>
        )}
      </article>
    );
  }
  const list = rooms
    .filter((r) =>
      [r.title, ...r.turns.map((t) => t.prompt)].join(" ").toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => Number(!!b.pin) - Number(!!a.pin) || b.updated - a.updated);
  const composer = (
    <div className="compose">
      <textarea
        ref={input}
        rows={2}
        aria-label="질문"
        placeholder={active ? "이어서 질문하세요" : "세 AI에게 물어볼 내용을 입력하세요"}
        value={draft}
        onChange={(e) => edit(e.target.value)}
        onKeyDown={(e) => {
          if (!e.nativeEvent.isComposing && e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
      />
      <div className="targets">
        {services.map((s, i) => {
          const Icon = icons[i];
          return (
            <button
              type="button"
              key={s.name}
              title={
                active && previous(active, i) ? "기존 스레드에 이어서 질문" : "새 스레드로 질문"
              }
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
        <button
          type="button"
          className="send"
          title={`${count}곳에 전송`}
          disabled={!count || !draft.trim() || busy}
          onClick={send}
        >
          <ArrowUp size={25} weight="bold" />
        </button>
      </div>
    </div>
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
            <b>삼소리</b>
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
            {!list.length && (
              <p>{q ? "검색 결과가 없어요." : "첫 질문을 보내면 여기에\n대화가 저장됩니다."}</p>
            )}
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
            <small>이 브라우저에만 저장</small>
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
                title="고정 전환"
                onClick={() => update(id, (r) => ({ ...r, pin: !r.pin }))}
              >
                <PushPin weight={active.pin ? "fill" : "regular"} />
              </button>
              <button type="button" title="Markdown 저장" onClick={download}>
                <DownloadSimple />
              </button>
              <button
                type="button"
                title="삭제"
                disabled={busy}
                onClick={() => {
                  if (confirm("삼소리에서 이 대화를 삭제할까요? 각 AI의 원본은 그대로 남습니다.")) {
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
            연결 관리 <small>{linked.filter(Boolean).length}/3</small>
          </button>
        </header>
        {storageFail && (
          <div role="alert">저장 공간이 부족합니다. 대화를 내보내고 오래된 기록을 삭제하세요.</div>
        )}
        {!active ? (
          <section className="welcome">
            <div className="center">
              <Emblem />
              <h1>한 번 묻고, 세 답변을 비교하세요</h1>
              <p>같은 질문을 선택한 AI에 보내고 나란히 읽어 보세요.</p>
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
            <div ref={scroller} className="scroll">
              {active.turns.map((t) => (
                <section key={t.id} className="turn">
                  <h2>{t.prompt}</h2>
                  <div className="grid">
                    {Object.entries(t.results).map(([i, a]) => result(t, +i, a))}
                  </div>
                </section>
              ))}
            </div>
            <div className="dock">{composer}</div>
          </>
        )}
        <div className="hint">
          {busy
            ? "답변을 받는 동안 이 화면과 원본 탭을 열어 두세요."
            : "선택한 서비스에 질문이 전송됩니다. 개인정보는 입력하지 마세요."}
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
          같은 Chrome 프로필의 로그인을 사용합니다. 쿠키를 복사할 필요가 없어요. 로그인이 풀리면
          해당 사이트에서 다시 로그인하세요.
        </p>
        {services.map((s, i) => {
          const Icon = icons[i];
          return (
            <div className="service" key={s.name}>
              <Icon className={`ink${i}`} weight="fill" />
              <strong>{s.name}</strong>
              <div className="space" />
              <small>{linked[i] ? "입력창 감지" : "열린 입력창 없음"}</small>
              <button type="button" onClick={() => openSite(i)}>
                열기
                <ArrowSquareOut />
              </button>
            </div>
          );
        })}
        <p>
          입력창 감지는 로그인 확인이 아닙니다. 전송할 때 전용 탭이 열리며, 닫힌 탭은 다음 질문에서
          다시 연결됩니다.
        </p>
        <button type="button" className="new" onClick={refresh}>
          <ArrowsClockwise />
          연결 다시 확인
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
