import { Microphone, Stop, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { tool } from "@/ui";

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (event: SpeechRecognitionEvent) => void;
  onspeechstart: () => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
  start(): void;
  stop(): void;
  abort(): void;
};

type Engine = new () => Recognition;
type State = "idle" | "consent" | "listening" | "stopping" | "error";
const consentKey = "samsori.voice.consent.v1";
const errors: Record<string, string> = {
  "not-allowed": "브라우저와 기기 설정에서 마이크 권한을 허용해 주세요.",
  "service-not-allowed": "브라우저에서 음성 인식 서비스 사용이 차단됐어요.",
  "audio-capture": "마이크 연결과 사용 상태를 확인해 주세요.",
  "no-speech": "말소리가 들리지 않았어요. 마이크를 확인하고 다시 말씀해 주세요.",
  // Speech was heard but the recognition service never answered. Chromium-based browsers
  // other than Chrome often ship Web Speech without a working service.
  "no-result":
    "말소리는 들렸지만 이 브라우저의 음성 인식 서비스가 답하지 않았어요. Chrome에서 다시 시도하거나 직접 입력해 주세요.",
  network: "네트워크 연결을 확인하고 다시 시도해 주세요.",
  "language-not-supported": "이 브라우저는 한국어 음성 인식을 지원하지 않아요.",
  aborted: "음성 입력이 중단됐어요.",
};

function hasConsent() {
  try {
    return localStorage.getItem(consentKey) === "yes";
  } catch {
    return false;
  }
}

export function VoiceButton({
  onText,
  onBusy,
  disabled,
}: {
  onText: (s: string) => void;
  onBusy: (b: boolean) => void;
  disabled: boolean;
}) {
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");
  const active = useRef<Recognition | null>(null);
  const callbacks = useRef({ onText, onBusy });
  useEffect(() => {
    callbacks.current = { onText, onBusy };
  }, [onText, onBusy]);

  useEffect(
    () => () => {
      const engine = active.current;
      if (!engine) return;
      active.current = null;
      callbacks.current.onBusy(false);
      engine.abort();
    },
    [],
  );

  function finish(error?: string) {
    const engine = active.current;
    active.current = null;
    setState(error ? "error" : "idle");
    setMessage(error ?? "");
    if (engine) callbacks.current.onBusy(false);
  }

  function cancel() {
    const engine = active.current;
    finish();
    engine?.abort();
  }

  function start(accept = false) {
    if (disabled || active.current) return;
    const browser = window as Window & {
      SpeechRecognition?: Engine;
      webkitSpeechRecognition?: Engine;
    };
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Speech) return finish("이 브라우저는 음성 입력을 지원하지 않아요. 직접 입력해 주세요.");
    if (accept) {
      try {
        localStorage.setItem(consentKey, "yes");
      } catch {
        // Storage blocked: ask again next time.
      }
    } else if (!hasConsent()) {
      setState("consent");
      return;
    }

    try {
      const engine = new Speech();
      engine.lang = "ko-KR";
      engine.continuous = true;
      engine.interimResults = true;
      let finalText = "";
      let heardText = "";
      let heard = false;
      engine.onspeechstart = () => {
        heard = true;
      };
      engine.onresult = ({ results }) => {
        if (active.current !== engine) return;
        // Each event includes previous finals and replaces the interim tail.
        const parts = Array.from(results);
        finalText = parts
          .filter((part) => part.isFinal)
          .map((part) => part[0].transcript.trim())
          .join(" ")
          .trim();
        heardText = parts
          .map((part) => part[0].transcript.trim())
          .join(" ")
          .trim();
        setMessage(heardText);
      };
      engine.onerror = ({ error }) => {
        if (active.current === engine)
          finish(errors[error] ?? "음성 인식에 실패했어요. 다시 시도해 주세요.");
      };
      engine.onend = () => {
        if (active.current !== engine) return;
        // Stopping can end the session before the last words are marked final; keep them.
        const text = finalText || heardText;
        finish(text ? undefined : errors[heard ? "no-result" : "no-speech"]);
        if (text) callbacks.current.onText(text);
      };
      active.current = engine;
      setMessage("");
      setState("listening");
      onBusy(true);
      engine.start();
    } catch (error) {
      finish(
        error instanceof DOMException && ["NotAllowedError", "SecurityError"].includes(error.name)
          ? errors["not-allowed"]
          : "음성 입력을 시작하지 못했어요. 다시 시도해 주세요.",
      );
    }
  }

  function toggle() {
    const engine = active.current;
    if (!engine) return state === "consent" ? cancel() : start();
    setState("stopping");
    try {
      engine.stop();
    } catch {
      finish("음성 입력을 마치지 못했어요. 다시 시도해 주세요.");
      engine.abort();
    }
  }

  const busy = state === "listening" || state === "stopping";
  const label = busy ? "음성 입력 종료" : "음성 입력";
  return (
    <div data-state={state}>
      <button
        type="button"
        className={tool}
        title={label}
        aria-label={label}
        aria-pressed={busy}
        disabled={busy ? state === "stopping" : disabled}
        onClick={toggle}
      >
        {busy ? <Stop size={22} weight="fill" /> : <Microphone size={22} />}
      </button>
      {state !== "idle" && (
        <div
          data-popover
          className="border-line bg-paper absolute right-0 bottom-14 z-5 flex w-[min(390px,100%)] flex-wrap items-center gap-2.5 rounded-2xl border p-4 text-left break-keep shadow-[0_7px_24px_#183e6b26] @max-[531px]:bottom-12"
        >
          {state === "consent" && (
            <>
              <span>
                음성 인식을 위해 녹음된 음성이 브라우저의 음성 인식 서비스 제공업체로 전송될 수
                있어요. 인식된 글은 입력창에만 추가되며 자동으로 전송되지 않아요.
              </span>
              <button
                type="button"
                className="bg-brand px-[15px] py-[9px] text-white enabled:hover:bg-[#0b459e]"
                disabled={disabled}
                onClick={() => start(true)}
              >
                동의하고 시작
              </button>
            </>
          )}
          {busy && (
            <output className="max-h-[110px] flex-1 overflow-auto wrap-anywhere">
              {message || (state === "stopping" ? "인식 중…" : "말씀해 주세요…")}
            </output>
          )}
          {state === "error" && (
            <span
              className="text-danger max-h-[110px] flex-1 overflow-auto wrap-anywhere"
              role="alert"
            >
              {message}
            </span>
          )}
          <button
            type="button"
            className="text-ink ml-auto min-w-9 p-[9px]"
            aria-label={state === "error" ? "닫기" : "음성 입력 취소"}
            onClick={cancel}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
