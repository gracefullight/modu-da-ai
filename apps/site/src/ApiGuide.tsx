import { Tabs } from "@base-ui/react/tabs";
import { ArrowLeft, GithubLogo, Info, Warning } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { CodeBlock, CopyButton } from "@/components/code-block";
import { Footer } from "@/components/footer";
import { LangSwitch } from "@/components/lang-switch";
import { buttonVariants } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";
import {
  API_BASE,
  apiModels,
  curlExample,
  KEY_ENV,
  keyEnv,
  opencodeConfig,
  opencodePrompt,
  opencodeRun,
  opencodeTitle,
  qwenConfig,
  qwenMemory,
  qwenPrompt,
  qwenRun,
  setup,
} from "@/guide";
import { home, t } from "@/i18n";
import { themeCss } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { REPO, services } from "@/site";

const BASE = import.meta.env.BASE_URL;
const API_README = `${REPO}/blob/main/packages/api/README.md`;
const TERMINAL = t({ ko: "터미널", en: "Terminal" });

function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3">
      <nav
        aria-label={t({ ko: "주요 메뉴", en: "Main menu" })}
        className="bg-background/70 border-foreground/10 mx-auto mt-3 flex max-w-5xl items-center gap-2 rounded-2xl border px-3 py-2 backdrop-blur-xl md:px-4"
      >
        <a href={home} className="flex items-center gap-2 rounded-lg font-semibold">
          <img src={`${BASE}favicon.svg`} alt="" className="size-7 rounded-lg" />
          <Wordmark />
          <span className="text-muted-foreground hidden text-sm font-normal sm:inline">
            {t({ ko: "API 가이드", en: "API guide" })}
          </span>
        </a>
        <div className="ml-auto flex items-center gap-1.5">
          <LangSwitch className="hidden sm:inline-flex" />
          <a
            href={REPO}
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
            aria-label={t({ ko: "GitHub 저장소", en: "GitHub repository" })}
          >
            <GithubLogo className="size-5" />
          </a>
          <a
            href={home}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-lg")}
          >
            <ArrowLeft weight="bold" />
            {t({ ko: "소개 페이지", en: "Home" })}
          </a>
        </div>
      </nav>
    </header>
  );
}

function Step({
  n,
  id,
  title,
  children,
}: {
  n: number;
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="scroll-mt-24">
      <h2 id={id} className="flex items-center gap-3 text-2xl font-bold tracking-[-0.02em]">
        <span className="bg-foreground/10 grid size-8 shrink-0 place-items-center rounded-full text-sm tabular-nums">
          {n}
        </span>
        {title}
      </h2>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function Note({ tone = "info", children }: { tone?: "info" | "warn"; children: ReactNode }) {
  const Icon = tone === "warn" ? Warning : Info;
  return (
    <div
      className={cn(
        "flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed break-keep",
        tone === "warn"
          ? "border-amber-400/25 bg-amber-400/[0.06] text-amber-900 dark:text-amber-100/90"
          : "text-muted-foreground border-foreground/10 bg-foreground/[0.03]",
      )}
    >
      <Icon
        weight="fill"
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "warn" ? "text-amber-700 dark:text-amber-300" : "text-link",
        )}
      />
      <div>{children}</div>
    </div>
  );
}

const C = ({ children }: { children: ReactNode }) => (
  <code className="bg-foreground/10 text-code rounded px-1.5 py-0.5 font-mono text-[0.85em]">
    {children}
  </code>
);

function PromptCard({ client, prompt }: { client: string; prompt: string }) {
  return (
    <div className="rounded-2xl border border-[#8b5cf6]/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.12),rgba(59,130,255,0.05))] p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t({ ko: "AI에게 맡기기", en: "Let an AI do it" })}</p>
          <p className="text-muted-foreground mt-1 text-sm leading-relaxed break-keep">
            {t({
              ko: `${client}나 Claude Code, Codex 같은 코딩 에이전트에 붙여 넣으면 설정 파일을 고쳐 줘요. 저장하기 전에 바뀌는 부분을 보여 주고 확인을 받아요.`,
              en: `Paste this into ${client} or a coding agent like Claude Code or Codex, and it edits the config for you. It shows the changes and asks before saving.`,
            })}
          </p>
        </div>
        <CopyButton
          text={prompt}
          icon="prompt"
          label={t({ ko: "프롬프트 복사", en: "Copy prompt" })}
          className={cn(buttonVariants(), "shrink-0 gap-1.5 rounded-lg")}
        />
      </div>
      <details className="group mt-4">
        <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-sm select-none">
          {t({ ko: "프롬프트 내용 보기", en: "Show the prompt" })}
        </summary>
        <CodeBlock code={prompt} lang="plaintext" title="prompt.txt" className="mt-3" />
      </details>
    </div>
  );
}

function OpenCode() {
  return (
    <div className="space-y-6">
      <PromptCard client="OpenCode" prompt={opencodePrompt} />
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">
          {t({ ko: "직접 설정하기", en: "Set it up yourself" })}
        </h3>
        <p className="text-muted-foreground text-sm leading-relaxed break-keep">
          {t({
            ko: (
              <>
                모든 프로젝트에서 쓰려면 <C>~/.config/opencode/opencode.json</C>, 한 프로젝트에서만
                쓰려면 그 폴더의 <C>opencode.json</C>에 넣어요. 이미 파일이 있으면 <C>providers</C>{" "}
                안에 <C>modu</C> 항목만 합쳐요.
              </>
            ),
            en: (
              <>
                For every project, put this in <C>~/.config/opencode/opencode.json</C>; for one
                project, use <C>opencode.json</C> in that folder. If the file already exists, merge
                just the <C>modu</C> entry into <C>providers</C>.
              </>
            ),
          })}
        </p>
        <CodeBlock code={opencodeConfig} lang="json" title="~/.config/opencode/opencode.json" />
        <Note>
          {t({
            ko: (
              <>
                OpenCode 2 형식(<C>providers</C>, <C>package</C>, <C>settings</C>)이에요. 옛 설정 (
                <C>provider</C>, <C>npm</C>, <C>options</C>)을 쓰고 있다면 한 provider 안에서 두
                형식을 섞지 마세요.
              </>
            ),
            en: (
              <>
                This is the OpenCode 2 format (<C>providers</C>, <C>package</C>, <C>settings</C>).
                If you use the old format (<C>provider</C>, <C>npm</C>, <C>options</C>), don't mix
                the two within one provider.
              </>
            ),
          })}
        </Note>
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">
          {t({ ko: "선택: 제목 자동 생성 끄기", en: "Optional: turn off auto titles" })}
        </h3>
        <p className="text-muted-foreground text-sm leading-relaxed break-keep">
          {t({
            ko: "OpenCode는 새 대화를 시작할 때 같은 모델로 제목을 만드는 요청을 한 번 더 보내요. 그래서 서비스에도 대화가 하나 더 생겨요. 끄면 다른 모델의 자동 제목도 같이 꺼져요.",
            en: "When you start a chat, OpenCode sends one more request to the same model to write a title, which creates an extra chat on the service. Turning this off also turns off auto titles for your other models.",
          })}
        </p>
        <CodeBlock
          code={opencodeTitle}
          lang="json"
          title={t({ ko: "opencode.json에 추가", en: "Add to opencode.json" })}
        />
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">{t({ ko: "실행", en: "Run it" })}</h3>
        <CodeBlock code={opencodeRun} lang="shell" title={TERMINAL} />
      </div>
    </div>
  );
}

function QwenCode() {
  return (
    <div className="space-y-6">
      <PromptCard client="Qwen Code" prompt={qwenPrompt} />
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">
          {t({ ko: "직접 설정하기", en: "Set it up yourself" })}
        </h3>
        <p className="text-muted-foreground text-sm leading-relaxed break-keep">
          {t({
            ko: (
              <>
                <C>~/.qwen/settings.json</C>에 넣어요. 이미 쓰던 설정이 있으면{" "}
                <C>modelProviders.openai</C> 배열에 세 항목만 추가하고, 기본 모델은 그대로 둔 채{" "}
                <C>/model</C>에서 골라도 돼요. 키는 설정 파일에 저장하지 않고 <C>{KEY_ENV}</C>{" "}
                환경변수에서 읽어요.
              </>
            ),
            en: (
              <>
                Put this in <C>~/.qwen/settings.json</C>. If you already have settings, add just the
                three entries to the <C>modelProviders.openai</C> array; you can keep your default
                model and switch with <C>/model</C>. The key isn't stored in the file; it's read
                from the <C>{KEY_ENV}</C> environment variable.
              </>
            ),
          })}
        </p>
        <CodeBlock code={qwenConfig} lang="json" title="~/.qwen/settings.json" />
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">
          {t({ ko: "선택: 자동 메모리 끄기", en: "Optional: turn off auto memory" })}
        </h3>
        <p className="text-muted-foreground text-sm leading-relaxed break-keep">
          {t({
            ko: "Qwen Code는 답변이 끝날 때마다 같은 모델로 기억할 내용을 정리하는 요청을 한 번 더 보내요. 그래서 서비스에도 대화가 하나 더 생겨요. 끄면 다른 모델의 자동 메모리도 같이 꺼져요.",
            en: "After every answer, Qwen Code sends one more request to the same model to save memories, which creates an extra chat on the service. Turning this off also turns off auto memory for your other models.",
          })}
        </p>
        <CodeBlock
          code={qwenMemory}
          lang="json"
          title={t({ ko: "settings.json에 추가", en: "Add to settings.json" })}
        />
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">{t({ ko: "실행", en: "Run it" })}</h3>
        <CodeBlock code={qwenRun} lang="shell" title={TERMINAL} />
      </div>
    </div>
  );
}

const clients = [
  { value: "opencode", label: "OpenCode", Panel: OpenCode },
  { value: "qwen", label: "Qwen Code", Panel: QwenCode },
] as const;

export default function ApiGuide() {
  return (
    <>
      <style>{themeCss}</style>
      <Header />
      <main className="px-5 pt-32 pb-20">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-4xl leading-tight font-bold tracking-[-0.03em] sm:text-5xl">
            {t({ ko: "OpenAI 호환 API 설정 가이드", en: "OpenAI-compatible API setup guide" })}
          </h1>
          <p className="text-muted-foreground mt-5 text-base leading-relaxed break-keep sm:text-lg">
            {t({
              ko: (
                <>
                  모두다 AI API를 켜면 {services.map((s) => s.name.ko).join("·")}를{" "}
                  <C>{API_BASE}</C>에서 OpenAI Chat Completions 형식으로 부를 수 있어요. 서비스
                  호출은 확장 안에서만 하고, 로그인 쿠키는 브라우저 밖으로 나가지 않아요.
                </>
              ),
              en: (
                <>
                  With the Modu Da AI API turned on, you can call{" "}
                  {services.map((s) => s.name.en).join(", ")} at <C>{API_BASE}</C> in the OpenAI
                  Chat Completions format. The extension makes the service calls itself, and your
                  login cookies never leave the browser.
                </>
              ),
            })}
          </p>
          <div className="mt-6">
            <Note tone="warn">
              {t({
                ko: "공식 API가 아니에요. 요청마다 서비스 계정에 실제 대화가 하나 생겨요. 텍스트만 주고받고 도구 호출은 안 돼서, 코딩 에이전트에서도 파일 수정이나 명령 실행 없이 대화만 할 수 있어요. 웹스토어 버전에는 없고 소스에서 빌드해야 해요(macOS, Linux).",
                en: "This isn't an official API. Every request creates a real chat in your service account. It's text only with no tool calls, so coding agents can chat but can't edit files or run commands. It isn't in the Web Store version; you need to build from source (macOS, Linux).",
              })}
            </Note>
          </div>

          <nav
            aria-label={t({ ko: "목차", en: "Contents" })}
            className="text-muted-foreground mt-8 flex flex-wrap gap-2 text-sm"
          >
            {[
              ["#enable", t({ ko: "API 켜기", en: "Turn on the API" })],
              ["#key", t({ ko: "API 키", en: "API key" })],
              ["#clients", t({ ko: "클라이언트 연결", en: "Connect a client" })],
              ["#models", t({ ko: "모델", en: "Models" })],
              ["#limits", t({ ko: "알아 둘 점", en: "Good to know" })],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="hover:text-foreground border-foreground/10 hover:bg-foreground/5 rounded-lg border px-3 py-1.5"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="mt-14 space-y-16">
            <Step n={1} id="enable" title={t({ ko: "API 켜기", en: "Turn on the API" })}>
              <p className="text-muted-foreground leading-relaxed break-keep">
                {t({ ko: "", en: "You need " })}
                <a
                  href="https://bun.sh"
                  className="text-foreground underline-offset-4 hover:underline"
                >
                  Bun
                </a>
                {t({
                  ko: "과 Chrome 계열 브라우저가 필요해요.",
                  en: " and a Chromium-based browser.",
                })}
              </p>
              <CodeBlock code={setup} lang="shell" title={TERMINAL} />
              <ol className="text-muted-foreground list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed break-keep">
                {t({
                  ko: (
                    <>
                      <li>
                        <C>chrome://extensions</C>에서 개발자 모드를 켜고 <C>dist</C> 폴더를
                        불러와요. 이미 불러왔다면 새로고침해요.
                      </li>
                      <li>같은 Chrome 프로필에서 세 서비스에 로그인해 둬요.</li>
                      <li>
                        확장 화면이 열려 있지 않아도 돼요. API 서버는 브라우저가 켜져 있는 동안만
                        동작해요.
                      </li>
                    </>
                  ),
                  en: (
                    <>
                      <li>
                        Turn on Developer mode at <C>chrome://extensions</C> and load the{" "}
                        <C>dist</C> folder. If it's already loaded, reload it.
                      </li>
                      <li>Sign in to the three services in the same Chrome profile.</li>
                      <li>
                        The extension window doesn't need to be open. The API server runs whenever
                        the browser is open.
                      </li>
                    </>
                  ),
                })}
              </ol>
            </Step>

            <Step
              n={2}
              id="key"
              title={t({
                ko: "API 키를 환경변수에 넣기",
                en: "Put the API key in an environment variable",
              })}
            >
              <p className="text-muted-foreground leading-relaxed break-keep">
                {t({
                  ko: (
                    <>
                      두 클라이언트 모두 설정 파일에 키를 쓰지 않고 <C>{KEY_ENV}</C> 환경변수에서
                      읽게 해요.
                    </>
                  ),
                  en: (
                    <>
                      Both clients read the key from the <C>{KEY_ENV}</C> environment variable
                      instead of a config file.
                    </>
                  ),
                })}
              </p>
              <CodeBlock code={keyEnv} lang="shell" title={TERMINAL} />
              <Note>
                {t({
                  ko: (
                    <>
                      <C>export</C>는 지금 열린 터미널에만 적용돼요. 계속 쓰려면 <C>~/.zshrc</C>{" "}
                      같은 셸 설정 파일에 넣어요. 이때 그 파일에 키가 남아요. 키를 바꾸려면{" "}
                      <C>~/.config/modu-da-ai/api.json</C>을 지우고 <C>bun run api install</C>을
                      다시 실행해요.
                    </>
                  ),
                  en: (
                    <>
                      <C>export</C> only applies to the current terminal. To keep it, add it to a
                      shell config file such as <C>~/.zshrc</C>, which leaves the key in that file.
                      To rotate the key, delete <C>~/.config/modu-da-ai/api.json</C> and run{" "}
                      <C>bun run api install</C> again.
                    </>
                  ),
                })}
              </Note>
            </Step>

            <Step n={3} id="clients" title={t({ ko: "클라이언트 연결", en: "Connect a client" })}>
              <Tabs.Root defaultValue="opencode">
                <Tabs.List
                  aria-label={t({ ko: "클라이언트", en: "Client" })}
                  className="border-foreground/10 bg-foreground/[0.03] relative flex w-fit gap-1 rounded-xl border p-1"
                >
                  {clients.map((c) => (
                    <Tabs.Tab
                      key={c.value}
                      value={c.value}
                      className="text-muted-foreground hover:text-foreground data-[active]:text-foreground relative z-10 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors"
                    >
                      {c.label}
                    </Tabs.Tab>
                  ))}
                  <Tabs.Indicator className="bg-foreground/10 absolute top-1/2 left-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] -translate-y-1/2 rounded-lg transition-all duration-200" />
                </Tabs.List>
                {clients.map(({ value, Panel }) => (
                  <Tabs.Panel key={value} value={value} className="mt-6 outline-none">
                    <Panel />
                  </Tabs.Panel>
                ))}
              </Tabs.Root>
              <div className="space-y-3 pt-4">
                <h3 className="text-lg font-semibold">
                  {t({ ko: "다른 클라이언트", en: "Other clients" })}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed break-keep">
                  {t({
                    ko: (
                      <>
                        OpenAI 호환 주소를 받는 도구라면 Base URL <C>{API_BASE}</C>, API 키, 아래
                        모델 ID만 넣으면 돼요. curl로는 이렇게 불러요.
                      </>
                    ),
                    en: (
                      <>
                        Any tool that takes an OpenAI-compatible endpoint needs just the base URL{" "}
                        <C>{API_BASE}</C>, the API key and a model ID from below. With curl:
                      </>
                    ),
                  })}
                </p>
                <CodeBlock code={curlExample} lang="shell" title={TERMINAL} />
              </div>
            </Step>

            <Step n={4} id="models" title={t({ ko: "모델", en: "Models" })}>
              <div className="border-foreground/10 overflow-hidden rounded-xl border">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground bg-foreground/[0.03] text-xs">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-medium">
                        {t({ ko: "모델 ID", en: "Model ID" })}
                      </th>
                      <th scope="col" className="px-4 py-2.5 font-medium">
                        {t({ ko: "서비스", en: "Service" })}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {apiModels.map((m, i) => (
                      <tr key={m.id} className="border-foreground/10 border-t">
                        <td className="px-4 py-3">
                          <C>{m.id}</C>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="size-2 rounded-full"
                              style={{ background: services[i].hex }}
                            />
                            {m.name}
                            <span className="text-muted-foreground">({m.org})</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed break-keep">
                {t({
                  ko: (
                    <>
                      한글 이름(<C>이음큐브</C> 등)도 받아요. <C>GET /v1/models</C>로 목록을,{" "}
                      <C>GET /health</C>로 확장 연결과 서비스별 로그인 상태를 볼 수 있어요.
                    </>
                  ),
                  en: (
                    <>
                      The Korean service names (such as <C>이음큐브</C>) work as model IDs too.{" "}
                      <C>GET /v1/models</C> lists the models, and <C>GET /health</C> shows the
                      extension connection and the sign-in status for each service.
                    </>
                  ),
                })}
              </p>
            </Step>

            <Step n={5} id="limits" title={t({ ko: "알아 둘 점", en: "Good to know" })}>
              <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-[15px] leading-relaxed break-keep">
                {t({
                  ko: (
                    <>
                      <li>
                        클라이언트가 앞선 대화를 그대로 다시 보내면 새 대화를 만들지 않고, 같은
                        대화방에 마지막 질문만 이어서 보내요.
                      </li>
                      <li>
                        코딩 에이전트는 긴 시스템 프롬프트와 도구 목록을 함께 보내요. 도구 목록은
                        무시하고, 시스템 프롬프트는 첫 질문 앞에 붙여 보내요. 서비스 입력 길이
                        제한에 걸리면 실패할 수 있어요.
                      </li>
                      <li>
                        서비스 오류는 클라이언트가 자동으로 다시 보내지 않도록 424로 돌려줘요.
                        실패하면 브라우저에서 서비스 상태를 확인한 뒤 다시 보내세요.
                      </li>
                      <li>
                        <C>n &gt; 1</C>은 지원하지 않아요. <C>temperature</C> 같은 생성 옵션은
                        무시하고, 토큰 사용량(<C>usage</C>)은 0으로 와요.
                      </li>
                      <li>
                        서비스에 로그인돼 있지 않으면 401 <C>service_login_required</C>가 와요.
                        브라우저에서 로그인한 뒤 다시 보내세요.
                      </li>
                      <li>각 서비스의 이용약관은 직접 확인하고, 대량·자동 호출은 피해 주세요.</li>
                    </>
                  ),
                  en: (
                    <>
                      <li>
                        When a client resends the earlier conversation, no new chat is created; only
                        the latest question goes to the same chat.
                      </li>
                      <li>
                        Coding agents send a long system prompt and a tool list. The tool list is
                        ignored, and the system prompt is sent ahead of the first question. Requests
                        can fail if they exceed a service's input limit.
                      </li>
                      <li>
                        Service errors come back as 424 so clients don't retry automatically. If a
                        request fails, check the service in your browser, then try again.
                      </li>
                      <li>
                        <C>n &gt; 1</C> isn't supported. Generation options like <C>temperature</C>{" "}
                        are ignored, and token <C>usage</C> is always 0.
                      </li>
                      <li>
                        If you're not signed in to a service, you get 401{" "}
                        <C>service_login_required</C>. Sign in in your browser and try again.
                      </li>
                      <li>
                        Check each service's terms of use yourself, and avoid bulk or automated
                        calls.
                      </li>
                    </>
                  ),
                })}
              </ul>
              <p className="text-sm">
                <a
                  href={API_README}
                  className="text-link font-medium underline-offset-4 hover:underline"
                >
                  {t({ ko: "API README", en: "API README (Korean)" })}
                </a>
              </p>
            </Step>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
