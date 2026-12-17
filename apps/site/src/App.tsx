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
import { LangMenu } from "@/components/lang-menu";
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
import { Wordmark } from "@/components/wordmark";
import { faqs } from "@/content";
import { home, locale, t } from "@/i18n";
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
const INSTALL_LABEL = STORE
  ? t({ ko: "Chrome에 추가", en: "Add to Chrome" })
  : t({ ko: "설치 파일 받기", en: "Download the installer" });
const INSTALL_NOTE = STORE
  ? null
  : t({
      ko: "웹스토어 검토 중이라 지금은 ZIP으로 설치해요.",
      en: "The Web Store listing is in review, so install from the ZIP for now.",
    });

const links = [
  ["#demo", t({ ko: "미리보기", en: "Preview" })],
  ["#features", t({ ko: "기능", en: "Features" })],
  ["#how", t({ ko: "설치 방법", en: "Install" })],
  ["#privacy", t({ ko: "개인정보", en: "Privacy" })],
  ["#faq", "FAQ"],
] as const;

/** "A, B, C" in Korean, "A, B and C" in English. */
const listSeparator = (i: number, count: number) =>
  i >= count - 1 ? "" : locale === "en" && i === count - 2 ? " and " : ", ";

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
        aria-label={t({ ko: "주요 메뉴", en: "Main menu" })}
        className="bg-background/70 border-foreground/10 mx-auto mt-3 max-w-6xl rounded-2xl border px-3 py-2 backdrop-blur-xl md:px-4"
      >
        <div className="flex items-center gap-2">
          <a href="#top" className="flex items-center gap-2 rounded-lg font-semibold">
            <img src={`${BASE}favicon.svg`} alt="" className="size-7 rounded-lg" />
            <Wordmark />
          </a>
          {/* Section links move into the menu below lg so the language switch fits on tablets. */}
          <div className="text-muted-foreground ml-6 hidden items-center gap-1 text-sm lg:flex">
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
            <LangMenu className="hidden md:block" />
            {/* Below 360px the logo and buttons collide; the hero's source button covers GitHub there. */}
            <a
              href={REPO}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon" }),
                "max-[359px]:hidden",
              )}
              aria-label={t({ ko: "GitHub 저장소", en: "GitHub repository" })}
            >
              <GithubLogo className="size-5" />
            </a>
            <a href="#how" className={cn(buttonVariants({ size: "sm" }), "rounded-lg")}>
              <DownloadSimple weight="bold" />
              {t({ ko: "설치하기", en: "Install" })}
            </a>
            <button
              type="button"
              className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "lg:hidden")}
              aria-label={
                open
                  ? t({ ko: "메뉴 닫기", en: "Close menu" })
                  : t({ ko: "메뉴 열기", en: "Open menu" })
              }
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <List className="size-5" />}
            </button>
          </div>
        </div>
        {open && (
          <div id="mobile-menu" className="border-foreground/10 mt-2 grid border-t pt-2 lg:hidden">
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
            <LangMenu
              className="mx-2 mt-2 mb-1 justify-self-start md:hidden"
              menuClassName="top-full left-0 mt-1.5"
            />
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
        {t({ ko: "설치 방법 보기", en: "See how to install" })}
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
          <h1 className="text-[2.6rem] leading-[1.12] font-extrabold tracking-[-0.035em] sm:text-6xl lg:text-[4.4rem]">
            <SplitText
              text={t({ ko: "한 번 물으면", en: "Ask once." })}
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
                {t({ ko: "세 AI가 답해요.", en: "Three AIs answer." })}
              </GradientText>
            </span>
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.7 }}
            className="text-muted-foreground mx-auto mt-6 max-w-xl text-base leading-relaxed sm:text-lg lg:mx-0"
          >
            {t({
              ko: "'모두의 AI' 서비스인 ",
              en: "A Chrome extension that sends one question to ",
            })}
            {services.map((s, i) => (
              <span key={s.name.ko}>
                <b className="font-semibold" style={{ color: s.color }}>
                  {t(s.name)}
                </b>
                {listSeparator(i, services.length)}
              </span>
            ))}
            {t({
              ko: "에 같은 질문을 보내고, 답변을 한 화면에서 비교하는 Chrome 확장 프로그램이에요.",
              en: ", the three services in Korea's AI for All program (모두의 AI), and shows their answers side by side.",
            })}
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
              {t({ ko: "소스 보기", en: "View source" })}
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
                alt={t({
                  ko: "모두다 AI에서 세 서비스의 답변을 한 화면에 띄워 비교하는 실제 화면",
                  en: "Modu Da AI showing answers from all three services side by side",
                })}
                className="w-full rounded-2xl"
                width={1280}
                height={800}
                loading="lazy"
              />
            </picture>
          </div>
        </motion.div>
        <figcaption className="text-muted-foreground mt-4 text-center text-sm">
          {t({
            ko: "실제 확장 프로그램 화면",
            en: "The actual extension, shown in Korean. It also runs in English.",
          })}
        </figcaption>
      </figure>
    </section>
  );
}

const features = [
  {
    icon: PaperPlaneTilt,
    title: t({ ko: "한 번에 세 곳으로", en: "Three at once" }),
    desc: t({
      ko: "질문 한 번이면 이음큐브, 에이닷올, 톡톡박사에 동시에 전송돼요. @로 보낼 서비스만 고를 수도 있어요.",
      en: "One question goes to EeumCube, A.ll and Dr. TalkTalk at the same time. Type @ to pick which services get it.",
    }),
    span: "md:col-span-2",
  },
  {
    icon: Lightning,
    title: t({ ko: "실시간 답변", en: "Live answers" }),
    desc: t({
      ko: "답변이 쓰이는 대로 보여 주고, 서비스별 응답 시간도 알려 줘요.",
      en: "Answers show up as they're written, along with each service's response time.",
    }),
  },
  {
    icon: Browser,
    title: t({ ko: "탭 없이 동작", en: "No extra tabs" }),
    desc: t({
      ko: "텍스트 질문은 서비스 사이트를 열지 않고 확장 화면에서 바로 주고받아요.",
      en: "Text questions and answers stay in the extension. The service sites never need to open.",
    }),
  },
  {
    icon: ArrowsOutCardinal,
    title: t({ ko: "배치 조절", en: "Flexible layout" }),
    desc: t({
      ko: "좌우·위아래·탭 배치, 크기 조절, 크게 보기, 숨기기, 스크롤 함께 움직이기.",
      en: "Side by side, stacked or in tabs. Resize, expand or hide a pane, and scroll all three together.",
    }),
  },
  {
    icon: ChatsCircle,
    title: t({ ko: "이어서 질문", en: "Follow-ups" }),
    desc: t({
      ko: "후속 질문은 각 서비스의 같은 대화로 이어져서 앞 내용을 기억해요.",
      en: "Follow-up questions continue the same chat on each service, so the context carries over.",
    }),
  },
  {
    icon: Tag,
    title: t({ ko: "대화 관리", en: "Chat history" }),
    desc: t({
      ko: "질문·답변까지 검색, 고정, Markdown 저장. 먼저 도착한 제목을 자동으로 붙이고, 다른 서비스가 지은 제목은 이름을 바꿀 때 제안해요.",
      en: "Search questions and answers, pin chats and save them as Markdown. Each chat takes the first title that arrives, and the other services' titles are offered when you rename it.",
    }),
    span: "md:col-span-2 md:row-span-2",
    image: true,
  },
  {
    icon: Paperclip,
    title: t({ ko: "파일 첨부", en: "File attachments" }),
    desc: t({
      ko: "JPG·PNG·PDF·DOCX·HWP·HWPX를 합계 24 MiB까지 함께 보낼 수 있어요.",
      en: "Attach JPG, PNG, PDF, DOCX, HWP and HWPX files, up to 24 MiB in total.",
    }),
  },
  {
    icon: MagicWand,
    title: t({ ko: "템플릿과 음성", en: "Templates and voice" }),
    desc: t({
      ko: "/ 템플릿(요약·비교·코드 검토), 음성 입력, 답변 읽어주기·복사, 다크 모드.",
      en: "/ templates (summarize, compare, code review), voice input, read-aloud and copy for answers, and dark mode.",
    }),
  },
];

function Features() {
  return (
    <section id="features" className="scroll-mt-24 px-5 py-12 md:py-16">
      <div className="mx-auto max-w-6xl">
        <SectionTitle
          align="left"
          title={t({ ko: "주요 기능", en: "Features" })}
          desc={t({
            ko: "세 사이트를 오가며 복사해 붙여넣던 일을 한 화면에서 끝내요.",
            en: "No more copying and pasting between three sites. It all happens on one screen.",
          })}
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
                      alt={t({
                        ko: "이름 변경 창에 다른 서비스가 지은 제목이 제안된 화면",
                        en: "The rename dialog suggesting titles written by the other services",
                      })}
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
    title: t({ ko: "설치하기", en: "Install" }),
    desc: STORE
      ? t({
          ko: "Chrome 웹스토어에서 모두다 AI를 추가하세요.",
          en: "Add Modu Da AI from the Chrome Web Store.",
        })
      : t({
          ko: "ZIP을 받아 압축을 풀고, chrome://extensions에서 개발자 모드를 켠 뒤 '압축해제된 확장 프로그램을 로드합니다'로 폴더를 선택하세요.",
          en: "Download and unzip the ZIP. Turn on Developer mode at chrome://extensions, click 'Load unpacked' and pick the folder.",
        }),
    action: {
      href: STORE ?? DOWNLOAD,
      label: STORE
        ? t({ ko: "웹스토어 열기", en: "Open the Web Store" })
        : t({ ko: "최신 ZIP 받기", en: "Download the latest ZIP" }),
    },
  },
  {
    icon: SignIn,
    title: t({ ko: "세 서비스에 로그인", en: "Sign in to the services" }),
    desc: t({
      ko: "같은 Chrome에서 이음큐브, 에이닷올, 톡톡박사에 한 번씩 로그인하세요. API 키는 필요 없어요.",
      en: "In the same Chrome profile, sign in to EeumCube, A.ll and Dr. TalkTalk once each. No API keys needed.",
    }),
  },
  {
    icon: PaperPlaneTilt,
    title: t({ ko: "질문하기", en: "Ask away" }),
    desc: t({
      ko: "툴바의 모두다 AI 아이콘을 누르고 질문을 입력하세요. Enter는 전송, Shift+Enter는 줄바꿈이에요.",
      en: "Click the Modu Da AI icon in the toolbar and type a question. Enter sends; Shift+Enter starts a new line.",
    }),
  },
];

function Steps() {
  return (
    <section id="how" className="relative scroll-mt-24 px-5 py-12 md:py-16">
      <SectionTitle title={t({ ko: "설치 방법", en: "How to install" })} />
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
    {
      value: 0,
      label: t({ ko: "개발자 서버", en: "Our servers" }),
      note: t({
        ko: "질문은 고른 서비스로만 가요",
        en: "Questions go only to the services you pick",
      }),
    },
    {
      value: 0,
      label: t({ ko: "분석·추적 코드", en: "Trackers" }),
      note: t({ ko: "광고 스크립트도, 통계 수집도 없어요", en: "No ad scripts, no usage stats" }),
    },
    {
      value: 3,
      label: t({ ko: "연결하는 서비스", en: "Services" }),
      note: t({
        ko: "권한도 세 서비스 관련 주소뿐이에요",
        en: "Permissions cover only those three sites",
      }),
    },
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
                text={t({
                  ko: "대화 기록은 이 브라우저에만 저장돼요",
                  en: "Your chats stay in this browser",
                })}
                animateOn="view"
                sequential
                revealDirection="start"
                speed={40}
                characters={t({
                  ko: "가나다라마바사아자차카타파하",
                  en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
                })}
              />
            </h2>
            <p className="text-muted-foreground mt-5 leading-relaxed">
              {t({
                ko: "로그인 쿠키와 비밀번호는 읽거나 저장하지 않아요.",
                en: "Modu Da AI never reads or stores your login cookies or passwords.",
              })}
            </p>
            <a
              href={PRIVACY}
              className="text-link mt-6 inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
            >
              {t({ ko: "개인정보처리방침", en: "Privacy policy (Korean)" })} <ArrowRight />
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
      <SectionTitle title={t({ ko: "자주 묻는 질문", en: "Frequently asked questions" })} />
      <Accordion className="mx-auto max-w-3xl">
        {t(faqs).map((f) => (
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
        href={`${home}api/`}
        className="group border-foreground/10 hover:border-foreground/25 mx-auto flex max-w-5xl flex-col gap-5 rounded-[1.5rem] border bg-[linear-gradient(120deg,rgba(59,130,255,0.10),rgba(139,92,246,0.06)_55%,transparent)] px-6 py-7 transition-colors sm:flex-row sm:items-center md:px-10"
      >
        <TerminalWindow weight="duotone" className="text-link size-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-xs font-semibold tracking-wide">
            {t({ ko: "개발자용 · 선택 기능", en: "For developers · Optional" })}
          </p>
          <h2 id="dev-api" className="mt-1 text-lg font-semibold sm:text-xl">
            {t({
              ko: "OpenAI 호환 API로도 쓸 수 있어요",
              en: "Use it as an OpenAI-compatible API",
            })}
          </h2>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed break-keep">
            {t({
              ko: "OpenCode, Qwen Code 같은 도구에 세 서비스를 모델로 연결하는 방법을 정리했어요. 설정 파일과 AI에게 맡길 프롬프트를 바로 복사할 수 있어요.",
              en: "Connect the three services as models in tools like OpenCode and Qwen Code. Copy the config files, or a prompt that has your coding agent set it up.",
            })}
          </p>
        </div>
        <span className="text-link inline-flex items-center gap-1.5 text-sm font-medium">
          {t({ ko: "설정 가이드", en: "Setup guide" })}
          <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </a>
    </section>
  );
}

/** Sponsored slot: a static notice and links only, no ad script or tracking. */
function Ad() {
  return (
    <section aria-label={t({ ko: "광고", en: "Advertisement" })} className="px-5 py-8 md:py-10">
      <div className="border-foreground/20 bg-foreground/[0.02] mx-auto flex max-w-5xl flex-col gap-5 rounded-[1.5rem] border border-dashed px-6 py-7 sm:flex-row sm:items-center md:px-10">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-lg font-semibold">
            <Badge variant="outline" className="border-foreground/25 text-[11px]">
              {t({ ko: "광고", en: "Ad" })}
            </Badge>
            {t({ ko: "이 자리에 광고를 실어 보세요", en: "Advertise here" })}
          </p>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed break-keep">
            {t({
              ko: "GitHub Sponsors로 후원하신 뒤 ",
              en: "Sponsor through GitHub Sponsors, then email ",
            })}
            <a href={t(AD_INQUIRY)} className="text-foreground underline-offset-4 hover:underline">
              {CONTACT}
            </a>
            {t({ ko: "로 메일 문의 부탁드려요.", en: "." })}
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
            <Heart weight="fill" className="text-pink-400" /> {t({ ko: "후원하기", en: "Sponsor" })}
          </a>
          <a
            href={t(AD_INQUIRY)}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "border-foreground/15 bg-foreground/5",
            )}
          >
            <EnvelopeSimple weight="bold" /> {t({ ko: "메일 문의", en: "Email" })}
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
          {t({ ko: "세 AI에 한 번에 물어보세요", en: "Ask three AIs at once" })}
        </h2>
        <p className="text-muted-foreground mx-auto mt-4 max-w-lg">
          {t({
            ko: "어느 AI가 더 잘 답하는지 직접 비교해 보세요.",
            en: "See for yourself which one answers best.",
          })}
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
            title={t({ ko: "세 답변을 실시간으로 비교", en: "Compare three answers live" })}
            desc={t({
              ko: "답변은 오는 대로 서비스별 칸에 표시되고, 응답 시간도 같이 보여요.",
              en: "Each answer streams into its own column as it arrives, with its response time.",
            })}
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
