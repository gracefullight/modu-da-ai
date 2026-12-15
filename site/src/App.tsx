import {
  ArrowRight,
  ArrowsOutCardinal,
  Browser,
  ChatsCircle,
  DownloadSimple,
  GithubLogo,
  Heart,
  Lightning,
  LockKey,
  MagicWand,
  Paperclip,
  PaperPlaneTilt,
  SignIn,
  Tag,
} from "@phosphor-icons/react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { lazy, Suspense, useRef } from "react";
import { Demo } from "@/components/demo";
import CountUp from "@/components/react-bits/CountUp";
import DecryptedText from "@/components/react-bits/DecryptedText";
import GradientText from "@/components/react-bits/GradientText";
import Magnet from "@/components/react-bits/Magnet";
import ShinyText from "@/components/react-bits/ShinyText";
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
import { cn } from "@/lib/utils";
import { AUTHOR, DOWNLOAD, ISSUES, OMA, PRIVACY, REPO, SPONSOR, STORE, services } from "@/site";

const HeroScene = lazy(() => import("@/components/hero-scene"));
const Aurora = lazy(() => import("@/components/react-bits/Aurora"));

const BASE = import.meta.env.BASE_URL;
const INSTALL = STORE ?? DOWNLOAD;
const BRAND = ["#6aa2ff", "#a78bfa", "#ffd25c", "#6aa2ff"];

function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3">
      <nav className="bg-background/60 mx-auto mt-3 flex max-w-6xl items-center gap-2 rounded-2xl border border-white/10 px-3 py-2 backdrop-blur-xl md:px-4">
        <a href="#top" className="flex items-center gap-2 font-semibold">
          <img src={`${BASE}icon.png`} alt="" className="size-7 rounded-lg" />
          모두다아이
        </a>
        <div className="text-muted-foreground ml-6 hidden items-center gap-1 text-sm md:flex">
          {[
            ["#demo", "미리보기"],
            ["#features", "기능"],
            ["#how", "시작하기"],
            ["#privacy", "개인정보"],
            ["#faq", "FAQ"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="hover:text-foreground rounded-lg px-3 py-1.5 transition-colors hover:bg-white/5"
            >
              {label}
            </a>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <a
            href={REPO}
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
            aria-label="GitHub 저장소"
          >
            <GithubLogo className="size-5" />
          </a>
          <a href={INSTALL} className={cn(buttonVariants({ size: "sm" }), "rounded-lg")}>
            <DownloadSimple weight="bold" />
            설치하기
          </a>
        </div>
      </nav>
    </header>
  );
}

function Hero() {
  const reduce = useReducedMotion() ?? false;
  return (
    <section id="top" className="relative isolate min-h-[100svh] overflow-hidden pt-24">
      <div className="absolute inset-0 -z-20 opacity-60">
        <Suspense fallback={null}>
          <Aurora
            colorStops={["#2f5bd8", "#8b5cf6", "#ffc21a"]}
            amplitude={1.1}
            blend={0.55}
            speed={0.6}
            paused={reduce}
          />
        </Suspense>
      </div>
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_0%,var(--background)_75%)]" />
      <div
        className="absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)] opacity-[0.15]"
        style={{
          backgroundImage:
            "linear-gradient(rgb(255 255 255/0.12) 1px,transparent 1px),linear-gradient(90deg,rgb(255 255 255/0.12) 1px,transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      <div className="mx-auto grid max-w-6xl items-center gap-4 px-5 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-[1.05fr_1fr]">
        <div className="order-2 pb-16 text-center lg:order-1 lg:pb-0 lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Badge
              variant="outline"
              className="mb-6 gap-2 rounded-full border-white/15 bg-white/5 px-3 py-1 text-xs backdrop-blur"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              <ShinyText
                text="'모두의 AI' 세 서비스를 한 화면에"
                speed={3}
                color="#b8c2e0"
                shineColor="#ffffff"
              />
            </Badge>
          </motion.div>

          <h1 className="text-[2.6rem] leading-[1.12] font-extrabold tracking-[-0.035em] sm:text-6xl lg:text-[4.4rem]">
            <SplitText
              text="한 번 묻고,"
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
              <GradientText colors={BRAND} animationSpeed={6} className="!m-0 inline">
                세 AI를 나란히.
              </GradientText>
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.7 }}
            className="text-muted-foreground mx-auto mt-6 max-w-xl text-base leading-relaxed sm:text-lg lg:mx-0"
          >
            {services.map((s, i) => (
              <span key={s.name}>
                <b className="font-semibold" style={{ color: s.color }}>
                  {s.name}
                </b>
                {i < services.length - 1 ? ", " : ""}
              </span>
            ))}
            에 같은 질문을 동시에 보내고, 세 답변을 한 화면에서 비교하는 Chrome 확장 프로그램이에요.
            탭을 오갈 필요가 없어요.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.7 }}
            className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
          >
            <Magnet padding={60} magnetStrength={4} disabled={reduce}>
              <a
                href={INSTALL}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-12 rounded-xl px-6 text-base shadow-[0_0_40px_-6px_rgb(140_160_255/0.7)]",
                )}
              >
                <DownloadSimple weight="bold" className="size-5" />
                {STORE ? "Chrome에 추가하기" : "무료로 설치하기"}
              </a>
            </Magnet>
            <a
              href={REPO}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-12 rounded-xl border-white/15 bg-white/5 px-6 text-base",
              )}
            >
              <GithubLogo weight="bold" className="size-5" />
              소스 코드 보기
            </a>
          </motion.div>
          <p className="text-muted-foreground mt-4 text-xs">
            무료 · 오픈소스 · Chrome 확장{STORE ? "" : " · 웹스토어 검토 중 (지금은 ZIP으로 설치)"}
          </p>
        </div>

        <div className="relative order-1 h-[44svh] min-h-80 lg:order-2 lg:h-[640px]">
          <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_50%_50%_at_center,black_60%,transparent)]">
            <Suspense
              fallback={
                <div className="size-full animate-pulse rounded-full bg-[radial-gradient(circle,rgb(79_109_255/0.25),transparent_60%)]" />
              }
            >
              <HeroScene reduced={reduce} />
            </Suspense>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-2 lg:bottom-10">
            {services.map((s) => (
              <span
                key={s.name}
                className="bg-background/60 flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[11px] backdrop-blur"
              >
                <span className="size-1.5 rounded-full" style={{ background: s.color }} />
                {s.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionTitle({
  eyebrow,
  title,
  desc,
}: {
  eyebrow: string;
  title: React.ReactNode;
  desc?: string;
}) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="mb-3 text-sm font-semibold tracking-wide text-[#8fa6ff]">{eyebrow}</p>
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
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.86, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.4], [0.2, 1]);
  return (
    <section className="px-5 pt-10 pb-28">
      <div ref={ref} className="mx-auto max-w-5xl [perspective:1400px]">
        <motion.div style={{ rotateX, scale, opacity }} className="origin-bottom">
          <div className="relative rounded-[1.4rem] border border-white/10 bg-white/[0.03] p-2 shadow-[0_50px_140px_-40px_rgb(109_140_255/0.6)]">
            <img
              src={`${BASE}compare.jpg`}
              alt="모두다아이에서 세 서비스의 답변을 나란히 비교하는 실제 화면"
              className="w-full rounded-2xl"
              width={1280}
              height={800}
              loading="lazy"
            />
          </div>
        </motion.div>
        <p className="text-muted-foreground mt-4 text-center text-xs">실제 확장 프로그램 화면</p>
      </div>
    </section>
  );
}

const features = [
  {
    icon: PaperPlaneTilt,
    title: "한 번에 세 곳으로",
    desc: "질문 한 번이면 이음큐브, 에이닷올, 톡톡박사에 동시에 전송돼요. @로 보낼 서비스만 고를 수도 있어요.",
    span: "md:col-span-2",
    glow: "rgba(59,130,255,0.25)",
  },
  {
    icon: Lightning,
    title: "실시간 답변",
    desc: "답변이 쓰이는 대로 보여 주고, 서비스별 응답 시간도 알려 줘요.",
    glow: "rgba(255,194,26,0.2)",
  },
  {
    icon: Browser,
    title: "탭 없이 동작",
    desc: "텍스트 질문은 서비스 사이트를 열지 않고 확장 화면에서 바로 주고받아요.",
    glow: "rgba(139,92,246,0.25)",
  },
  {
    icon: ArrowsOutCardinal,
    title: "보기 좋게 나란히",
    desc: "좌우·위아래·탭 배치, 크기 조절, 크게 보기, 숨기기, 스크롤 함께 움직이기까지.",
    glow: "rgba(139,92,246,0.25)",
  },
  {
    icon: ChatsCircle,
    title: "이어서 질문",
    desc: "후속 질문은 각 서비스의 같은 대화로 이어져서 앞 내용을 기억해요.",
    glow: "rgba(59,130,255,0.25)",
  },
  {
    icon: Tag,
    title: "대화 관리",
    desc: "검색, 고정, Markdown 저장. 먼저 도착한 제목을 자동으로 붙이고, 다른 서비스가 지은 제목은 이름 바꿀 때 제안해요.",
    span: "md:col-span-2 md:row-span-2",
    glow: "rgba(255,194,26,0.2)",
    image: "rename.jpg",
  },
  {
    icon: Paperclip,
    title: "파일 첨부",
    desc: "JPG·PNG·PDF·DOCX·HWP·HWPX를 합계 24 MiB까지 함께 보낼 수 있어요.",
    glow: "rgba(59,130,255,0.25)",
  },
  {
    icon: MagicWand,
    title: "편의 기능",
    desc: "/ 템플릿(요약·비교·코드 검토), 음성 입력, 답변 읽어주기·복사, 다크 모드.",
    glow: "rgba(139,92,246,0.25)",
  },
];

function Features() {
  return (
    <section id="features" className="scroll-mt-24 px-5 py-28">
      <SectionTitle
        eyebrow="기능"
        title="비교에 필요한 건 다 넣었어요"
        desc="세 사이트를 오가며 복사·붙여넣기 하던 일을 한 화면으로 줄였어요."
      />
      <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-4">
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
              spotlightColor={f.glow}
              className="bg-card/70 h-full rounded-2xl border border-white/10 p-6"
            >
              <f.icon weight="duotone" className="mb-5 size-8 text-[#a9b8ff]" />
              <h3 className="mb-2 text-lg font-semibold">{f.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
              {f.image && (
                <img
                  src={`${BASE}${f.image}`}
                  alt="다른 서비스가 지은 제목을 이름 변경 때 제안하는 화면"
                  className="mt-5 w-full rounded-xl border border-white/10"
                  loading="lazy"
                  width={1280}
                  height={800}
                />
              )}
            </SpotlightCard>
          </motion.div>
        ))}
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
      : "릴리스에서 ZIP을 받아 압축을 풀고, chrome://extensions에서 개발자 모드를 켠 뒤 폴더를 불러오세요.",
  },
  {
    icon: SignIn,
    title: "세 서비스에 로그인",
    desc: "같은 Chrome에서 이음큐브, 에이닷올, 톡톡박사에 한 번씩 로그인하세요. 별도 API 키는 필요 없어요.",
  },
  {
    icon: PaperPlaneTilt,
    title: "질문하기",
    desc: "툴바의 아이콘을 누르고 질문을 입력하세요. Enter는 전송, Shift+Enter는 줄바꿈이에요.",
  },
];

function Steps() {
  return (
    <section id="how" className="relative scroll-mt-24 px-5 py-28">
      <SectionTitle eyebrow="시작하기" title="1분이면 준비 끝" />
      <div className="relative mx-auto grid max-w-5xl gap-10 md:grid-cols-3 md:gap-6">
        <div className="absolute top-10 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-[#3b82ff] via-[#8b5cf6] to-[#ffc21a] opacity-50 md:block" />
        {steps.map((s, i) => (
          <motion.div
            key={s.title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ delay: i * 0.12, duration: 0.5 }}
            className="relative text-center"
          >
            <div className="bg-card relative mx-auto mb-6 grid size-20 place-items-center rounded-2xl border border-white/10 shadow-[0_0_50px_-10px_rgb(109_140_255/0.5)]">
              <s.icon weight="duotone" className="size-9" style={{ color: services[i].hex }} />
              <span className="bg-foreground text-background absolute -top-2 -right-2 grid size-7 place-items-center rounded-full text-xs font-bold">
                {i + 1}
              </span>
            </div>
            <h3 className="mb-2 text-lg font-semibold">{s.title}</h3>
            <p className="text-muted-foreground mx-auto max-w-xs text-sm leading-relaxed">
              {s.desc}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Privacy() {
  const stats = [
    { to: 0, from: 99, label: "개발자 서버", note: "질문은 고른 서비스로만 가요" },
    { to: 0, from: 99, label: "분석·추적 코드", note: "광고도, 통계 수집도 없어요" },
    { to: 3, from: 0, label: "연결하는 서비스", note: "권한도 세 서비스 관련 주소뿐이에요" },
  ];
  return (
    <section id="privacy" className="scroll-mt-24 px-5 py-28">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,#0d1430,#070a14_60%)] px-6 py-16 md:px-14">
        <div className="absolute -top-40 -right-40 size-96 rounded-full bg-[#3b82ff]/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 size-96 rounded-full bg-[#8b5cf6]/20 blur-3xl" />
        <div className="relative grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <LockKey weight="duotone" className="mb-5 size-10 text-[#a9b8ff]" />
            <h2 className="text-3xl leading-tight font-bold tracking-[-0.03em] sm:text-[2.4rem]">
              <DecryptedText
                text="대화는 내 브라우저에만"
                animateOn="view"
                sequential
                revealDirection="start"
                speed={40}
                characters="가나다라마바사아자차카타파하"
              />
            </h2>
            <p className="text-muted-foreground mt-5 leading-relaxed">
              대화 기록과 설정은 이 브라우저의 확장 저장소에만 남아요. 로그인 쿠키와 비밀번호는
              읽거나 저장하지 않고, 브라우저가 세 서비스에 보내는 요청에 로그인 상태를 그대로 붙일
              뿐이에요.
            </p>
            <a
              href={PRIVACY}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#a9b8ff] hover:underline"
            >
              개인정보처리방침 읽기 <ArrowRight />
            </a>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center backdrop-blur"
              >
                <div className="text-6xl font-extrabold tracking-tight tabular-nums">
                  <CountUp from={s.from} to={s.to} duration={1.6} />
                </div>
                <div className="mt-3 font-semibold">{s.label}</div>
                <div className="text-muted-foreground mt-1 text-xs leading-relaxed">{s.note}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const faqs = [
  {
    q: "무료인가요?",
    a: "네, 무료예요. 소스 코드도 GitHub에 모두 공개돼 있어요. 세 서비스 이용 조건은 각 서비스 정책을 따라요.",
  },
  {
    q: "'모두의 AI' 공식 앱인가요?",
    a: "아니요. 모두다아이는 개인이 만든 비공식 오픈소스 프로젝트예요. 과학기술정보통신부, '모두의 AI' 및 각 서비스 운영사와 제휴하거나 공식 인증을 받지 않았어요.",
  },
  {
    q: "왜 세 서비스에 각각 로그인해야 하나요?",
    a: "모두다아이는 내 계정으로 각 서비스에 질문을 보내요. 같은 Chrome에서 로그인돼 있으면 브라우저가 로그인 상태를 붙여 주기 때문에 따로 API 키를 넣을 필요가 없어요. 오른쪽 위 '연결 관리'에서 연결 상태를 확인할 수 있어요.",
  },
  {
    q: "로그인 정보를 가져가지 않나요?",
    a: "로그인 쿠키와 비밀번호는 읽거나 저장하지 않아요. 개발자 서버도, 분석·추적 코드도 없어요. 톡톡박사는 서비스가 발급하는 이용 토큰을 메모리에서만 써서 같은 서비스 서버로 보내요.",
  },
  {
    q: "Chrome 웹스토어에서 받을 수 있나요?",
    a: STORE
      ? "네, Chrome 웹스토어에서 바로 추가할 수 있어요."
      : "웹스토어 등록은 검토 중이에요. 그동안은 GitHub 릴리스의 ZIP을 받아 개발자 모드로 설치할 수 있어요.",
  },
  {
    q: "서비스 사이트가 바뀌면 어떻게 되나요?",
    a: "각 서비스가 API를 바꾸면 전송이나 수신이 실패할 수 있어요. 실패한 질문은 자동으로 다시 보내지 않아요. 문제가 생기면 GitHub 이슈로 알려 주세요.",
  },
  {
    q: "파일도 보낼 수 있나요?",
    a: "네. JPG/JPEG, PNG, PDF, DOCX, HWP, HWPX를 합계 24 MiB까지 첨부할 수 있어요. 파일이 있는 질문은 해당 사이트를 백그라운드 탭으로 열어 업로드해요.",
  },
];

function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 px-5 py-28">
      <SectionTitle eyebrow="FAQ" title="자주 묻는 질문" />
      <Accordion className="mx-auto max-w-3xl">
        {faqs.map((f) => (
          <AccordionItem key={f.q} value={f.q} className="border-white/10">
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

function Cta() {
  const reduce = useReducedMotion() ?? false;
  return (
    <section className="px-5 pt-10 pb-28">
      <div className="relative isolate mx-auto max-w-5xl overflow-hidden rounded-[2rem] border border-white/10 px-6 py-20 text-center">
        <div className="absolute inset-0 -z-10 bg-[conic-gradient(from_200deg_at_50%_120%,#2f5bd8,#8b5cf6,#ffc21a,#2f5bd8)] opacity-30 blur-2xl" />
        <div className="bg-background/40 absolute inset-0 -z-10" />
        <img
          src={`${BASE}icon.png`}
          alt=""
          className="mx-auto mb-6 size-16 rounded-2xl shadow-[0_0_60px_-5px_rgb(109_140_255/0.8)]"
        />
        <h2 className="text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
          세 번 묻던 걸, 이제 한 번에
        </h2>
        <p className="text-muted-foreground mx-auto mt-4 max-w-lg">
          어느 AI가 더 잘 답하는지 직접 비교해 보세요.
        </p>
        <div className="mt-9 flex justify-center">
          <Magnet padding={70} magnetStrength={4} disabled={reduce}>
            <a
              href={INSTALL}
              className={cn(buttonVariants({ size: "lg" }), "h-12 rounded-xl px-7 text-base")}
            >
              <DownloadSimple weight="bold" className="size-5" />
              {STORE ? "Chrome에 추가하기" : "무료로 설치하기"}
            </a>
          </Magnet>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="text-muted-foreground border-t border-white/10 px-5 py-12 text-sm">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:justify-between">
        <div className="max-w-md">
          <div className="text-foreground mb-3 flex items-center gap-2 font-semibold">
            <img src={`${BASE}icon.png`} alt="" className="size-6 rounded-md" />
            모두다아이 (모두다AI)
          </div>
          <p className="text-xs leading-relaxed">
            개인이 만든 비공식 오픈소스 프로젝트예요. 과학기술정보통신부, '모두의 AI' 및 각 서비스
            운영사와 제휴하거나 공식 인증을 받지 않았어요. 서비스 이름과 상표는 각 소유자의
            것이에요.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 md:flex-nowrap md:self-start">
          <a href={REPO} className="hover:text-foreground">
            GitHub
          </a>
          <a href={ISSUES} className="hover:text-foreground">
            문제 제보
          </a>
          <a href={PRIVACY} className="hover:text-foreground">
            개인정보처리방침
          </a>
          <a href={SPONSOR} className="hover:text-foreground inline-flex items-center gap-1">
            <Heart weight="fill" className="text-pink-400" /> 후원하기
          </a>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-6xl flex-col gap-2 border-t border-white/5 pt-6 text-xs md:flex-row md:justify-between">
        <span>
          만든 사람{" "}
          <a href={AUTHOR} className="text-foreground hover:underline">
            gracefullight
          </a>
        </span>
        <span>
          <a href={OMA} className="text-foreground hover:underline">
            oh-my-agent
          </a>
          로 만들었어요 · 3D 모델은 Blender로 제작
        </span>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <section id="demo" className="scroll-mt-24 px-5 pt-24 pb-10">
          <SectionTitle
            eyebrow="미리보기"
            title={
              <>
                같은 질문,{" "}
                <GradientText colors={BRAND} className="!m-0 inline">
                  세 가지 답
                </GradientText>
              </>
            }
            desc="입력은 한 번. 답변은 각자 오는 대로 나란히 쌓여요. 누가 더 빠르고 정확한지 바로 보여요."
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
        <Cta />
      </main>
      <Footer />
    </>
  );
}
