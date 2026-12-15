import {
  ArrowRight,
  ArrowsOutCardinal,
  Browser,
  ChatsCircle,
  DownloadSimple,
  EnvelopeSimple,
  GithubLogo,
  Heart,
  Lightning,
  List,
  LockKey,
  MagicWand,
  Paperclip,
  PaperPlaneTilt,
  SignIn,
  Tag,
  TerminalWindow,
  X,
} from "@phosphor-icons/react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Demo } from "@/components/demo";
import { Footer } from "@/components/footer";
import CountUp from "@/components/react-bits/CountUp";
import DecryptedText from "@/components/react-bits/DecryptedText";
import GradientText from "@/components/react-bits/GradientText";
import Magnet from "@/components/react-bits/Magnet";
import SplitText from "@/components/react-bits/SplitText";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { faqs } from "@/content";
import { useDark } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { AD_INQUIRY, CONTACT, DOWNLOAD, PRIVACY, REPO, SPONSOR, STORE, services } from "@/site";

const HeroScene = lazy(() => import("@/components/hero-scene"));
const Aurora = lazy(() => import("@/components/react-bits/Aurora"));

const BASE = import.meta.env.BASE_URL;
const BRAND = {
  dark: ["#6aa2ff", "#a78bfa", "#ffd25c", "#6aa2ff"],
  light: ["#2f5bd8", "#7c3aed", "#d97706", "#2f5bd8"],
};
// Until the Web Store listing is live, installing means a ZIP + developer mode, so the
// buttons say so and point to the install steps.
const INSTALL_LABEL = STORE ? "Chrome에 추가하기" : "설치 파일 받기";
const INSTALL_NOTE = STORE ? null : "웹스토어 검토 중이라 지금은 ZIP으로 설치해요.";

const links = [
  ["#demo", "미리보기"],
  ["#features", "기능"],
  ["#how", "설치 방법"],
  ["#privacy", "개인정보"],
  ["#faq", "FAQ"],
] as const;

function useIsNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3">
      <nav
        aria-label="주요 메뉴"
        className="bg-background/70 border-foreground/10 mx-auto mt-3 max-w-6xl rounded-2xl border px-3 py-2 backdrop-blur-xl md:px-4"
      >
        <div className="flex items-center gap-2">
          <a href="#top" className="flex items-center gap-2 rounded-lg font-semibold">
            <img src={`${BASE}favicon.svg`} alt="" className="size-7 rounded-lg" />
            모두다아이
          </a>
          <div className="text-muted-foreground ml-6 hidden items-center gap-1 text-sm md:flex">
            {links.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="hover:text-foreground hover:bg-foreground/5 rounded-lg px-3 py-1.5 transition-colors"
              >
                {label}
              </a>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            {/* Below 360px the logo and buttons collide; the hero's 소스 보기 button covers GitHub there. */}
            <a
              href={REPO}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon" }),
                "max-[359px]:hidden",
              )}
              aria-label="GitHub 저장소"
            >
              <GithubLogo className="size-5" />
            </a>
            <a href="#how" className={cn(buttonVariants({ size: "sm" }), "rounded-lg")}>
              <DownloadSimple weight="bold" />
              설치하기
            </a>
            <button
              type="button"
              className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "md:hidden")}
              aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <List className="size-5" />}
            </button>
          </div>
        </div>
        {open && (
          <div id="mobile-menu" className="border-foreground/10 mt-2 grid border-t pt-2 md:hidden">
            {links.map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg px-2 py-2.5 text-sm"
              >
                {label}
              </a>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}

function InstallButton() {
  const reduce = useReducedMotion() ?? false;
  return (
    <Magnet padding={60} magnetStrength={4} disabled={reduce}>
      <a
        href={STORE ?? DOWNLOAD}
        className={cn(
          buttonVariants({ size: "lg" }),
          "h-12 rounded-xl px-6 text-base shadow-[0_0_40px_-6px_rgb(140_160_255/0.7)]",
        )}
      >
        <DownloadSimple weight="bold" className="size-5" />
        {INSTALL_LABEL}
      </a>
    </Magnet>
  );
}

function InstallNote({ className }: { className?: string }) {
  if (!INSTALL_NOTE) return null;
  return (
    <p className={cn("text-foreground/80 text-sm", className)}>
      {INSTALL_NOTE}{" "}
      <a href="#how" className="text-link underline-offset-4 hover:underline">
        설치 방법 보기
      </a>
    </p>
  );
}

function Hero() {
  const reduce = useReducedMotion() ?? false;
  const dark = useDark();
  const narrow = useIsNarrow();
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref, { amount: 0.05 });
  return (
    <section
      ref={ref}
      id="top"
      className="relative isolate overflow-hidden pt-24 pb-12 lg:min-h-[88svh] lg:pb-0"
    >
      <div className="absolute inset-0 -z-20 opacity-35 dark:opacity-60">
        {narrow ? (
          <div className="size-full bg-[radial-gradient(80%_50%_at_50%_0%,rgb(76_70_200/0.45),transparent_70%)]" />
        ) : (
          <Suspense fallback={null}>
            <Aurora
              colorStops={["#2f5bd8", "#8b5cf6", "#ffc21a"]}
              amplitude={1.1}
              blend={0.55}
              speed={0.6}
              dpr={1}
              paused={reduce || !visible}
            />
          </Suspense>
        )}
      </div>
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_0%,var(--background)_75%)]" />

      <div className="mx-auto grid max-w-6xl items-center gap-2 px-5 lg:min-h-[calc(88svh-6rem)] lg:grid-cols-[1.05fr_1fr]">
        <div className="order-2 text-center lg:order-1 lg:text-left">
          <Badge
            variant="outline"
            className="text-foreground/80 border-foreground/15 bg-foreground/5 mb-6 rounded-full px-3 py-1 text-xs backdrop-blur"
          >
            '모두의 AI' 비공식 확장 프로그램
          </Badge>

          <h1 className="text-[2.6rem] leading-[1.12] font-extrabold tracking-[-0.035em] sm:text-6xl lg:text-[4.4rem]">
            <SplitText
              text="한 번 물으면"
              tag="span"
              className="block"
              textAlign="inherit"
              splitType="chars"
              delay={45}
              duration={0.8}
              effect="blur"
              trigger="load"
            />
            <span className="block">
              <GradientText
                colors={dark ? BRAND.dark : BRAND.light}
                animationSpeed={6}
                className="!m-0 inline"
              >
                세 AI가 답해요.
              </GradientText>
            </span>
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.7 }}
            className="text-muted-foreground mx-auto mt-6 max-w-xl text-base leading-relaxed sm:text-lg lg:mx-0"
          >
            '모두의 AI' 서비스인{" "}
            {services.map((s, i) => (
              <span key={s.name}>
                <b className="font-semibold" style={{ color: s.color }}>
                  {s.name}
                </b>
                {i < services.length - 1 ? ", " : ""}
              </span>
            ))}
            에 같은 질문을 보내고, 답변을 한 화면에서 비교하는 Chrome 확장 프로그램이에요.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.7 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start"
          >
            <InstallButton />
            <a
              href={REPO}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-foreground/15 bg-foreground/5 h-12 rounded-xl px-6 text-base",
              )}
            >
              <GithubLogo weight="bold" className="size-5" />
              소스 보기
            </a>
          </motion.div>
          <InstallNote className="mt-4" />
        </div>

        <div className="relative order-1 h-[32svh] min-h-60 lg:order-2 lg:h-[600px]">
          <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_50%_50%_at_center,black_60%,transparent)]">
            <Suspense
              fallback={
                <div className="size-full rounded-full bg-[radial-gradient(circle,rgb(79_109_255/0.25),transparent_60%)]" />
              }
            >
              <HeroScene reduced={reduce} active={visible} dark={dark} />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionTitle({
  title,
  desc,
  align = "center",
}: {
  title: React.ReactNode;
  desc?: string;
  align?: "center" | "left";
}) {
  return (
    <div
      className={cn(
        "mb-10 max-w-2xl",
        align === "center" ? "mx-auto text-center" : "mx-auto md:mx-0",
      )}
    >
      <h2 className="text-3xl leading-tight font-bold tracking-[-0.03em] sm:text-[2.6rem]">
        {title}
      </h2>
      {desc && (
        <p className="text-muted-foreground mt-4 text-base leading-relaxed sm:text-lg">{desc}</p>
      )}
    </div>
  );
}

function Showcase() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [24, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  return (
    <section className="px-5 py-12 md:py-16">
      <figure ref={ref} className="mx-auto max-w-5xl [perspective:1400px]">
        <motion.div style={reduce ? undefined : { rotateX, scale }} className="origin-bottom">
          <div className="border-foreground/10 bg-foreground/[0.03] rounded-[1.4rem] border p-2">
            <picture>
              <source srcSet={`${BASE}compare-dark.jpg`} media="(prefers-color-scheme: dark)" />
              <img
                src={`${BASE}compare-light.jpg`}
                alt="모두다아이에서 세 서비스의 답변을 한 화면에 띄워 비교하는 실제 화면"
                className="w-full rounded-2xl"
                width={1280}
                height={800}
                loading="lazy"
              />
            </picture>
          </div>
        </motion.div>
        <figcaption className="text-muted-foreground mt-4 text-center text-sm">
          실제 확장 프로그램 화면
        </figcaption>
      </figure>
    </section>
  );
}

const features = [
  {
    icon: PaperPlaneTilt,
    title: "한 번에 세 곳으로",
    desc: "질문 한 번이면 이음큐브, 에이닷올, 톡톡박사에 동시에 전송돼요. @로 보낼 서비스만 고를 수도 있어요.",
    span: "md:col-span-2",
  },
  {
    icon: Lightning,
    title: "실시간 답변",
    desc: "답변이 쓰이는 대로 보여 주고, 서비스별 응답 시간도 알려 줘요.",
  },
  {
    icon: Browser,
    title: "탭 없이 동작",
    desc: "텍스트 질문은 서비스 사이트를 열지 않고 확장 화면에서 바로 주고받아요.",
  },
  {
    icon: ArrowsOutCardinal,
    title: "배치 조절",
    desc: "좌우·위아래·탭 배치, 크기 조절, 크게 보기, 숨기기, 스크롤 함께 움직이기.",
  },
  {
    icon: ChatsCircle,
    title: "이어서 질문",
    desc: "후속 질문은 각 서비스의 같은 대화로 이어져서 앞 내용을 기억해요.",
  },
  {
    icon: Tag,
    title: "대화 관리",
    desc: "질문·답변까지 검색, 고정, Markdown 저장. 먼저 도착한 제목을 자동으로 붙이고, 다른 서비스가 지은 제목은 이름을 바꿀 때 제안해요.",
    span: "md:col-span-2 md:row-span-2",
    image: true,
  },
  {
    icon: Paperclip,
    title: "파일 첨부",
    desc: "JPG·PNG·PDF·DOCX·HWP·HWPX를 합계 24 MiB까지 함께 보낼 수 있어요.",
  },
  {
    icon: MagicWand,
    title: "템플릿과 음성",
    desc: "/ 템플릿(요약·비교·코드 검토), 음성 입력, 답변 읽어주기·복사, 다크 모드.",
  },
];

function Features() {
  return (
    <section id="features" className="scroll-mt-24 px-5 py-12 md:py-16">
      <div className="mx-auto max-w-6xl">
        <SectionTitle
          align="left"
          title="주요 기능"
          desc="세 사이트를 오가며 복사해 붙여넣던 일을 한 화면에서 끝내요."
        />
        <div className="grid gap-4 md:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: (i % 4) * 0.06, duration: 0.5 }}
              className={cn("h-full", f.span)}
            >
              <SpotlightCard
                spotlightColor="rgba(109,140,255,0.18)"
                className="bg-card/70 border-foreground/10 flex h-full flex-col rounded-2xl border p-6"
              >
                <f.icon weight="duotone" className="text-link mb-4 size-7" />
                <h3 className="mb-2 text-lg font-semibold">{f.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
                {f.image && (
                  <div className="border-foreground/10 relative mt-5 aspect-[16/10] overflow-hidden rounded-xl border bg-white md:mt-auto">
                    <img
                      src={`${BASE}rename.jpg`}
                      alt="이름 변경 창에 다른 서비스가 지은 제목이 제안된 화면"
                      className="absolute top-0 left-[-28%] w-[180%] max-w-none"
                      loading="lazy"
                      width={1280}
                      height={800}
                    />
                  </div>
                )}
              </SpotlightCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const steps = [
  {
    icon: DownloadSimple,
    title: "설치하기",
    desc: STORE
      ? "Chrome 웹스토어에서 모두다아이를 추가하세요."
      : "ZIP을 받아 압축을 풀고, chrome://extensions에서 개발자 모드를 켠 뒤 '압축해제된 확장 프로그램을 로드합니다'로 폴더를 선택하세요.",
    action: { href: STORE ?? DOWNLOAD, label: STORE ? "웹스토어 열기" : "최신 ZIP 받기" },
  },
  {
    icon: SignIn,
    title: "세 서비스에 로그인",
    desc: "같은 Chrome에서 이음큐브, 에이닷올, 톡톡박사에 한 번씩 로그인하세요. API 키는 필요 없어요.",
  },
  {
    icon: PaperPlaneTilt,
    title: "질문하기",
    desc: "툴바의 모두다아이 아이콘을 누르고 질문을 입력하세요. Enter는 전송, Shift+Enter는 줄바꿈이에요.",
  },
];

function Steps() {
  return (
    <section id="how" className="relative scroll-mt-24 px-5 py-12 md:py-16">
      <SectionTitle title="설치 방법" />
      <div className="relative mx-auto max-w-5xl">
        <div
          aria-hidden
          className="absolute top-8 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-[#3b82ff] via-[#8b5cf6] to-[#ffc21a] opacity-50 md:block"
        />
        <ol className="relative grid gap-10 md:grid-cols-3 md:gap-6">
          {steps.map((s, i) => (
            <motion.li
              key={s.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ delay: i * 0.12, duration: 0.5 }}
              className="relative text-center"
            >
              <div className="bg-card border-foreground/10 relative mx-auto mb-5 grid size-16 place-items-center rounded-2xl border">
                <s.icon weight="duotone" className="size-8" style={{ color: services[i].hex }} />
                <span className="bg-foreground text-background absolute -top-2 -right-2 grid size-6 place-items-center rounded-full text-xs font-bold">
                  {i + 1}
                </span>
              </div>
              <h3 className="mb-2 text-lg font-semibold">{s.title}</h3>
              <p className="text-muted-foreground mx-auto max-w-xs text-sm leading-relaxed">
                {s.desc}
              </p>
              {s.action && (
                <a
                  href={s.action.href}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "border-foreground/15 bg-foreground/5 mt-4 rounded-lg",
                  )}
                >
                  <DownloadSimple weight="bold" />
                  {s.action.label}
                </a>
              )}
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Privacy() {
  const stats = [
    { value: 0, label: "개발자 서버", note: "질문은 고른 서비스로만 가요" },
    { value: 0, label: "분석·추적 코드", note: "광고 스크립트도, 통계 수집도 없어요" },
    { value: 3, label: "연결하는 서비스", note: "권한도 세 서비스 관련 주소뿐이에요" },
  ];
  return (
    <section id="privacy" className="scroll-mt-24 px-5 py-12 md:py-16">
      <div className="border-foreground/10 relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border bg-[linear-gradient(160deg,var(--deep-from),var(--deep-to)_60%)] px-6 py-12 md:px-14 md:py-16">
        <div className="absolute -top-40 -right-40 size-96 rounded-full bg-[#3b82ff]/15 blur-3xl" />
        <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <LockKey weight="duotone" className="text-link mb-5 size-9" />
            <h2 className="text-3xl leading-tight font-bold tracking-[-0.03em] sm:text-[2.4rem]">
              <DecryptedText
                text="대화 기록은 이 브라우저에만 저장돼요"
                animateOn="view"
                sequential
                revealDirection="start"
                speed={40}
                characters="가나다라마바사아자차카타파하"
              />
            </h2>
            <p className="text-muted-foreground mt-5 leading-relaxed">
              로그인 쿠키와 비밀번호는 읽거나 저장하지 않아요.
            </p>
            <a
              href={PRIVACY}
              className="text-link mt-6 inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
            >
              개인정보처리방침 <ArrowRight />
            </a>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="border-foreground/10 bg-foreground/[0.03] rounded-2xl border p-4 text-center sm:p-6"
              >
                <p className="text-4xl font-extrabold tracking-tight tabular-nums sm:text-6xl">
                  {s.value > 0 ? <CountUp from={0} to={s.value} duration={1.2} /> : s.value}
                </p>
                <p className="mt-2 text-sm font-semibold sm:mt-3 sm:text-base">{s.label}</p>
                <p className="text-muted-foreground mt-1 hidden text-xs leading-relaxed sm:block">
                  {s.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 px-5 py-12 md:py-16">
      <SectionTitle title="자주 묻는 질문" />
      <Accordion className="mx-auto max-w-3xl">
        {faqs.map((f) => (
          <AccordionItem key={f.q} value={f.q} className="border-foreground/10">
            <AccordionTrigger className="py-5 text-left text-base font-semibold hover:no-underline">
              {f.q}
            </AccordionTrigger>
            <AccordionContent className="text-muted-foreground pb-5 text-[15px] leading-relaxed">
              {f.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

/** Entry to the separate API setup guide page, for developers. */
function DevApi() {
  return (
    <section aria-labelledby="dev-api" className="px-5 py-8 md:py-10">
      <a
        href={`${BASE}api/`}
        className="group border-foreground/10 hover:border-foreground/25 mx-auto flex max-w-5xl flex-col gap-5 rounded-[1.5rem] border bg-[linear-gradient(120deg,rgba(59,130,255,0.10),rgba(139,92,246,0.06)_55%,transparent)] px-6 py-7 transition-colors sm:flex-row sm:items-center md:px-10"
      >
        <TerminalWindow weight="duotone" className="text-link size-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-xs font-semibold tracking-wide">
            개발자용 · 선택 기능
          </p>
          <h2 id="dev-api" className="mt-1 text-lg font-semibold sm:text-xl">
            OpenAI 호환 API로도 쓸 수 있어요
          </h2>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed break-keep">
            OpenCode, Qwen Code 같은 도구에 세 서비스를 모델로 연결하는 방법을 정리했어요. 설정
            파일과 AI에게 맡길 프롬프트를 바로 복사할 수 있어요.
          </p>
        </div>
        <span className="text-link inline-flex items-center gap-1.5 text-sm font-medium">
          설정 가이드
          <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </a>
    </section>
  );
}

/** Sponsored slot: a static notice and links only, no ad script or tracking. */
function Ad() {
  return (
    <section aria-label="광고" className="px-5 py-8 md:py-10">
      <div className="border-foreground/20 bg-foreground/[0.02] mx-auto flex max-w-5xl flex-col gap-5 rounded-[1.5rem] border border-dashed px-6 py-7 sm:flex-row sm:items-center md:px-10">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-lg font-semibold">
            <Badge variant="outline" className="border-foreground/25 text-[11px]">
              광고
            </Badge>
            이 자리에 광고를 실어 보세요
          </p>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed break-keep">
            GitHub Sponsors로 후원하신 뒤{" "}
            <a href={AD_INQUIRY} className="text-foreground underline-offset-4 hover:underline">
              {CONTACT}
            </a>
            로 메일 문의 부탁드려요.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={SPONSOR}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "border-foreground/15 bg-foreground/5",
            )}
          >
            <Heart weight="fill" className="text-pink-400" /> 후원하기
          </a>
          <a
            href={AD_INQUIRY}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "border-foreground/15 bg-foreground/5",
            )}
          >
            <EnvelopeSimple weight="bold" /> 메일 문의
          </a>
        </div>
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section className="px-5 pt-8 pb-20">
      <div className="border-foreground/10 relative isolate mx-auto max-w-5xl overflow-hidden rounded-[2rem] border px-6 py-16 text-center md:py-20">
        <div className="absolute inset-0 -z-10 bg-[conic-gradient(from_200deg_at_50%_120%,#2f5bd8,#8b5cf6,#ffc21a,#2f5bd8)] opacity-25 blur-2xl" />
        <div className="bg-background/40 absolute inset-0 -z-10" />
        <img src={`${BASE}favicon.svg`} alt="" className="mx-auto mb-6 size-14 rounded-2xl" />
        <h2 className="text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
          세 AI에 한 번에 물어보세요
        </h2>
        <p className="text-muted-foreground mx-auto mt-4 max-w-lg">
          어느 AI가 더 잘 답하는지 직접 비교해 보세요.
        </p>
        <div className="mt-8 flex justify-center">
          <InstallButton />
        </div>
        <InstallNote className="mt-4" />
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Ad />
        <section id="demo" className="scroll-mt-24 px-5 pt-12 pb-0 md:pt-16">
          <SectionTitle
            title="세 답변을 실시간으로 비교"
            desc="답변은 오는 대로 서비스별 칸에 표시되고, 응답 시간도 같이 보여요."
          />
          <div className="mx-auto max-w-6xl">
            <Demo />
          </div>
        </section>
        <Showcase />
        <Features />
        <Steps />
        <Privacy />
        <Faq />
        <DevApi />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
