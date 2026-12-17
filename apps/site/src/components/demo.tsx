import { ArrowUp, CheckCircle, CircleNotch } from "@phosphor-icons/react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { t } from "@/i18n";
import { services } from "@/site";

type Script = {
  prompt: string;
  answers: [string, string, string];
  times: [number, number, number];
};

// Illustrative copy only. These are not real answers from the services.
const scripts = t<Script[]>({
  ko: [
    {
      prompt: "제주도 2박 3일 여행 코스 짜줘",
      answers: [
        "1일차: 공항 → 용두암 → 애월 해안도로 카페\n2일차: 성산일출봉 일출 → 우도 자전거\n3일차: 오설록 → 협재 해변 → 공항",
        "동선을 줄이려면 동쪽·서쪽을 나눠 보세요.\n· 첫날 서쪽(애월·협재)\n· 둘째 날 동쪽(성산·우도)\n· 마지막 날 시내 맛집과 기념품",
        "좋아요! 이렇게 다녀 보세요\n1) 바다 보며 애월 드라이브\n2) 성산일출봉에서 해돋이\n3) 마지막 날은 한라수목원 산책",
      ],
      times: [2.1, 1.6, 2.8],
    },
    {
      prompt: "전세 계약 전에 꼭 확인할 것 알려줘",
      answers: [
        "1. 등기부등본으로 소유자와 근저당 확인\n2. 전입신고와 확정일자는 잔금 당일\n3. 전세보증보험 가입 가능 여부",
        "체크리스트로 정리했어요.\n· 집주인 신분과 등기부상 소유자 일치\n· 선순위 채권 + 보증금이 시세의 70%를 넘지 않는지\n· 특약에 수리 책임 명시",
        "꼭 챙길 세 가지예요.\n① 등기부등본 떼어 보기\n② 체납 세금이 없는지 확인 요청\n③ 계약 직후 전입신고 하기",
      ],
      times: [1.9, 2.4, 1.7],
    },
    {
      prompt: "초등학생에게 광합성을 쉽게 설명해줘",
      answers: [
        "식물은 햇빛으로 요리하는 요리사예요.\n뿌리로 물을, 잎으로 공기를 받아서\n햇빛 에너지로 양분을 만들어요.",
        "잎 속 초록색 엽록소가 햇빛을 모아요.\n그 힘으로 물과 이산화탄소를 섞어\n포도당(양분)과 산소를 만든답니다.",
        "나무가 숨을 쉬면서 밥을 짓는 거예요\n햇빛 + 물 + 공기 = 식물의 밥\n덤으로 우리가 마실 산소도 나와요!",
      ],
      times: [1.4, 2.2, 1.9],
    },
  ],
  en: [
    {
      prompt: "Plan a 3-day trip to Jeju Island",
      answers: [
        "Day 1: Airport → Yongduam Rock → Aewol seaside cafés\nDay 2: Sunrise at Seongsan Ilchulbong → bike around Udo\nDay 3: O'sulloc tea fields → Hyeopjae Beach → airport",
        "Split the island to cut down on driving.\n· Day 1: the west (Aewol, Hyeopjae)\n· Day 2: the east (Seongsan, Udo)\n· Day 3: food and souvenirs in Jeju City",
        "Here's an easygoing plan:\n1) Ocean drive along Aewol\n2) Catch the sunrise at Seongsan Ilchulbong\n3) End with a walk in Halla Arboretum",
      ],
      times: [2.1, 1.6, 2.8],
    },
    {
      prompt: "What should I check before signing a jeonse lease?",
      answers: [
        "1. Pull the property register to confirm the owner and any mortgages\n2. Register your move-in and get a fixed date on closing day\n3. Check that you can get deposit insurance",
        "Here's a checklist:\n· The landlord's ID matches the registered owner\n· Prior liens plus your deposit stay under 70% of market value\n· Repair responsibilities are written into the contract",
        "Three things not to skip:\n① Get a copy of the property register\n② Ask for proof of no unpaid taxes\n③ Register your move-in right after signing",
      ],
      times: [1.9, 2.4, 1.7],
    },
    {
      prompt: "Explain photosynthesis to a 10-year-old",
      answers: [
        "Plants are chefs that cook with sunlight.\nRoots bring in water, leaves take in air,\nand sunlight powers the cooking.",
        "Green chlorophyll in the leaves soaks up sunlight.\nThat energy turns water and carbon dioxide\ninto sugar (plant food) and oxygen.",
        "It's how a tree makes lunch!\nSunlight + water + air = plant food\nAnd the bonus is oxygen for us to breathe.",
      ],
      times: [1.4, 2.2, 1.9],
    },
  ],
});

type Phase = "typing" | "streaming" | "done";

export function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");
  const [progress, setProgress] = useState<[number, number, number]>([0, 0, 0]);
  const script = scripts[index];

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setTyped(script.prompt.length);
      setProgress([1, 1, 1]);
      setPhase("done");
      return;
    }
    let raf = 0;
    let timer = 0;
    setTyped(0);
    setProgress([0, 0, 0]);
    setPhase("typing");
    let i = 0;
    const type = () => {
      i += 1;
      setTyped(i);
      if (i < script.prompt.length) timer = window.setTimeout(type, 55 + Math.random() * 45);
      else timer = window.setTimeout(stream, 450);
    };
    const stream = () => {
      setPhase("streaming");
      const start = performance.now();
      const tick = (now: number) => {
        const s = (now - start) / 1000;
        const next = script.times.map((t) => Math.min(1, s / t)) as [number, number, number];
        setProgress(next);
        if (next.every((n) => n >= 1)) {
          setPhase("done");
          timer = window.setTimeout(() => setIndex((n) => (n + 1) % scripts.length), 3200);
        } else raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    timer = window.setTimeout(type, 500);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [inView, reduce, script]);

  const fastest = phase === "done" ? script.times.indexOf(Math.min(...script.times)) : -1;

  return (
    <div ref={ref} className="relative">
      <div className="absolute inset-x-0 -inset-y-16 -z-10 bg-[radial-gradient(60%_60%_at_50%_40%,rgb(79_109_255/0.18),transparent)] blur-2xl" />
      <div className="border-foreground/10 bg-surface/90 flex flex-col overflow-hidden rounded-2xl border shadow-[0_40px_120px_-30px_rgb(59_130_255/0.45)] backdrop-blur">
        <div className="border-foreground/5 order-first flex items-center gap-2 border-b px-4 py-3 md:order-none">
          <div className="text-muted-foreground flex items-center gap-2 text-xs">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-4 rounded" />
            {t({ ko: "모두다아이", en: "Modu Da AI" })}
          </div>
          <span className="text-foreground/80 border-foreground/10 ml-auto rounded-full border px-2.5 py-1 text-xs">
            {t({ ko: "예시 답변", en: "Sample answers" })}
          </span>
        </div>

        <div className="bg-foreground/5 flex snap-x snap-mandatory [scrollbar-width:none] gap-px overflow-x-auto md:grid md:grid-cols-3 md:overflow-visible">
          {services.map((s, i) => {
            const p = progress[i];
            const text = script.answers[i];
            const shown = text.slice(0, Math.floor(text.length * p));
            const done = p >= 1;
            return (
              <div
                key={s.name.ko}
                className="bg-surface flex min-h-48 w-[85%] shrink-0 snap-center flex-col p-4 md:min-h-64 md:w-auto"
              >
                <div className="mb-3 flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ background: s.color, boxShadow: `0 0 12px ${s.hex}` }}
                  />
                  <span className="text-sm font-semibold">{t(s.name)}</span>
                  <span className="text-muted-foreground text-xs">{t(s.org)}</span>
                  <span className="text-muted-foreground ml-auto flex items-center gap-1 text-xs tabular-nums">
                    {phase === "typing" ? (
                      t({ ko: "대기", en: "Waiting" })
                    ) : done ? (
                      <>
                        <CheckCircle weight="fill" style={{ color: s.color }} />
                        {script.times[i].toFixed(1)}
                        {t({ ko: "초", en: "s" })}
                      </>
                    ) : (
                      <>
                        <CircleNotch className="animate-spin" />
                        {t({ ko: "답변 중", en: "Answering" })}
                      </>
                    )}
                  </span>
                </div>
                <p className="text-foreground/85 flex-1 text-[13.5px] leading-relaxed whitespace-pre-line">
                  {shown}
                  {phase === "streaming" && !done && (
                    <span
                      className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm motion-reduce:animate-none"
                      style={{ background: s.color }}
                    />
                  )}
                </p>
                <AnimatePresence>
                  {fastest === i && (
                    <motion.span
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-foreground border-foreground/10 bg-foreground/5 mt-3 flex items-center gap-1.5 self-start rounded-full border px-2.5 py-1 text-xs font-medium"
                    >
                      <span className="size-1.5 rounded-full" style={{ background: s.color }} />
                      {t({ ko: "가장 빠른 답변", en: "Fastest answer" })}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <div className="border-foreground/5 order-first border-b p-3 md:order-none md:border-t md:border-b-0">
          <div className="border-foreground/10 bg-foreground/[0.03] flex items-center gap-3 rounded-xl border px-4 py-3">
            <span className="flex-1 truncate text-sm">
              {script.prompt.slice(0, typed)}
              {phase === "typing" && (
                <span className="bg-foreground ml-px inline-block h-4 w-px translate-y-0.5 animate-pulse motion-reduce:animate-none" />
              )}
              {typed === 0 && (
                <span className="text-muted-foreground">
                  {t({ ko: "세 AI에게 한 번에 물어보세요", en: "Ask all three AIs at once" })}
                </span>
              )}
            </span>
            <span className="text-muted-foreground hidden text-xs sm:inline">
              {t({ ko: "3곳에 전송", en: "Send to 3" })}
            </span>
            <span
              className={`grid size-8 place-items-center rounded-lg transition-colors ${phase === "typing" ? "text-muted-foreground bg-foreground/10" : "bg-foreground text-background"}`}
            >
              <ArrowUp weight="bold" />
            </span>
          </div>
        </div>
      </div>
      <p className="text-muted-foreground mt-3 text-center text-xs md:hidden">
        {t({
          ko: "옆으로 넘기면 세 답변을 모두 볼 수 있어요",
          en: "Swipe sideways to see all three answers",
        })}
      </p>
    </div>
  );
}
