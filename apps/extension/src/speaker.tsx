import { SpeakerHigh, Stop } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/settings";

// Read the answer with a voice for its own language: Korean if it has Hangul, English otherwise.
const hangul = /[\u3131-\u318e\uac00-\ud7a3]/;

export function Speaker({ text, disabled }: { text: string; disabled: boolean }) {
  const t = useT();
  const korean = hangul.test(text);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(
    () => () => {
      if (current.current) {
        current.current = null;
        window.speechSynthesis.cancel();
      }
    },
    [],
  );
  if (!("speechSynthesis" in window)) return null;
  const toggle = () => {
    const engine = window.speechSynthesis;
    if (current.current) {
      current.current = null;
      engine.cancel();
      setPlaying(false);
      return;
    }
    const voice = engine
      .getVoices()
      .find((v) => v.localService && v.lang.toLowerCase().startsWith(korean ? "ko" : "en"));
    if (!voice) {
      setError(true);
      return;
    }
    setError(false);
    engine.cancel();
    const parts = text.match(/[\s\S]{1,160}/gu) ?? [];
    let index = 0;
    function next() {
      if (!voice || index >= parts.length) {
        setPlaying(false);
        current.current = null;
        return;
      }
      const utterance = new SpeechSynthesisUtterance(parts[index++]);
      utterance.lang = korean ? "ko-KR" : "en-US";
      utterance.voice = voice;
      current.current = utterance;
      utterance.onend = () => {
        if (current.current === utterance) next();
      };
      utterance.onerror = (e) => {
        if (current.current !== utterance) return;
        setPlaying(false);
        current.current = null;
        if (!["canceled", "interrupted"].includes(e.error)) setError(true);
      };
      engine.speak(utterance);
    }
    setPlaying(true);
    next();
  };
  return (
    <>
      <button
        type="button"
        title={playing ? t.stopReading : t.readAloud}
        aria-pressed={playing}
        disabled={disabled && !playing}
        onClick={toggle}
      >
        {playing ? <Stop /> : <SpeakerHigh />}
      </button>
      {error && <small role="alert">{t.noVoice(korean)}</small>}
    </>
  );
}
