import { Microphone, Stop, X } from "@phosphor-icons/react";
import { useAtomValue } from "jotai";
import { useEffect, useRef, useState } from "react";
import { messages } from "@/i18n";
import { langAtom } from "@/settings";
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
  // Recognition listens in the UI language; the recognized text is inserted as heard.
  const lang = useAtomValue(langAtom);
  const t = messages[lang];
  const errors = t.voiceErrors;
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
    if (!Speech) return finish(t.voiceUnsupported);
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
      engine.lang = lang === "ko" ? "ko-KR" : "en-US";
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
        if (active.current === engine) finish(errors[error] ?? t.voiceFailed);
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
          : t.voiceStartFailed,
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
      finish(t.voiceStopFailed);
      engine.abort();
    }
  }

  const busy = state === "listening" || state === "stopping";
  const label = busy ? t.stopVoice : t.voiceInput;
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
              <span>{t.voiceConsent}</span>
              <button
                type="button"
                className="bg-brand px-[15px] py-[9px] text-white enabled:hover:bg-[#0b459e]"
                disabled={disabled}
                onClick={() => start(true)}
              >
                {t.agree}
              </button>
            </>
          )}
          {busy && (
            <output className="max-h-[110px] flex-1 overflow-auto wrap-anywhere">
              {message || (state === "stopping" ? t.recognizing : t.listening)}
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
            aria-label={state === "error" ? t.close : t.cancelVoice}
            onClick={cancel}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
