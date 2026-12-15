import { Tabs } from "@base-ui/react/tabs";
import { ArrowLeft, GithubLogo, Info, Warning } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { CodeBlock, CopyButton } from "@/components/code-block";
import { Footer } from "@/components/footer";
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
import { themeCss } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { REPO, services } from "@/site";

const BASE = import.meta.env.BASE_URL;
const API_README = `${REPO}/blob/main/packages/api/README.md`;

function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3">
      <nav
        aria-label="주요 메뉴"
        className="bg-background/70 border-foreground/10 mx-auto mt-3 flex max-w-5xl items-center gap-2 rounded-2xl border px-3 py-2 backdrop-blur-xl md:px-4"
      >
        <a href={BASE} className="flex items-center gap-2 rounded-lg font-semibold">
          <img src={`${BASE}favicon.svg`} alt="" className="size-7 rounded-lg" />
          <Wordmark />
          <span className="text-muted-foreground hidden text-sm font-normal sm:inline">
            API 가이드
          </span>
        </a>
        <div className="ml-auto flex items-center gap-1.5">
          <a
            href={REPO}
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
            aria-label="GitHub 저장소"
          >
            <GithubLogo className="size-5" />
          </a>
          <a
            href={BASE}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-lg")}
          >
            <ArrowLeft weight="bold" />
            소개 페이지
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
          <p className="font-semibold">AI에게 맡기기</p>
          <p className="text-muted-foreground mt-1 text-sm leading-relaxed break-keep">
            {client}나 Claude Code, Codex 같은 코딩 에이전트에 붙여 넣으면 설정 파일을 고쳐 줘요.
            저장하기 전에 바뀌는 부분을 보여 주고 확인을 받아요.
          </p>
        </div>
        <CopyButton
          text={prompt}
          icon="prompt"
          label="프롬프트 복사"
          done="복사했어요"
          className={cn(buttonVariants(), "shrink-0 gap-1.5 rounded-lg")}
        />
      </div>
      <details className="group mt-4">
        <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-sm select-none">
          프롬프트 내용 보기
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
        <h3 className="text-lg font-semibold">직접 설정하기</h3>
        <p className="text-muted-foreground text-sm leading-relaxed break-keep">
          모든 프로젝트에서 쓰려면 <C>~/.config/opencode/opencode.json</C>, 한 프로젝트에서만 쓰려면
          그 폴더의 <C>opencode.json</C>에 넣어요. 이미 파일이 있으면 <C>providers</C> 안에{" "}
          <C>modu</C> 항목만 합쳐요.
        </p>
        <CodeBlock code={opencodeConfig} lang="json" title="~/.config/opencode/opencode.json" />
        <Note>
          OpenCode 2 형식(<C>providers</C>, <C>package</C>, <C>settings</C>)이에요. 옛 설정 (
          <C>provider</C>, <C>npm</C>, <C>options</C>)을 쓰고 있다면 한 provider 안에서 두 형식을
          섞지 마세요.
        </Note>
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">선택: 제목 자동 생성 끄기</h3>
        <p className="text-muted-foreground text-sm leading-relaxed break-keep">
          OpenCode는 새 대화를 시작할 때 같은 모델로 제목을 만드는 요청을 한 번 더 보내요. 그래서
          서비스에도 대화가 하나 더 생겨요. 끄면 다른 모델의 자동 제목도 같이 꺼져요.
        </p>
        <CodeBlock code={opencodeTitle} lang="json" title="opencode.json에 추가" />
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">실행</h3>
        <CodeBlock code={opencodeRun} lang="shell" title="터미널" />
      </div>
    </div>
  );
}

function QwenCode() {
  return (
    <div className="space-y-6">
      <PromptCard client="Qwen Code" prompt={qwenPrompt} />
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">직접 설정하기</h3>
        <p className="text-muted-foreground text-sm leading-relaxed break-keep">
          <C>~/.qwen/settings.json</C>에 넣어요. 이미 쓰던 설정이 있으면{" "}
          <C>modelProviders.openai</C> 배열에 세 항목만 추가하고, 기본 모델은 그대로 둔 채{" "}
          <C>/model</C>에서 골라도 돼요. 키는 설정 파일에 저장하지 않고 <C>{KEY_ENV}</C>{" "}
          환경변수에서 읽어요.
        </p>
        <CodeBlock code={qwenConfig} lang="json" title="~/.qwen/settings.json" />
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">선택: 자동 메모리 끄기</h3>
        <p className="text-muted-foreground text-sm leading-relaxed break-keep">
          Qwen Code는 답변이 끝날 때마다 같은 모델로 기억할 내용을 정리하는 요청을 한 번 더 보내요.
          그래서 서비스에도 대화가 하나 더 생겨요. 끄면 다른 모델의 자동 메모리도 같이 꺼져요.
        </p>
        <CodeBlock code={qwenMemory} lang="json" title="settings.json에 추가" />
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">실행</h3>
        <CodeBlock code={qwenRun} lang="shell" title="터미널" />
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
            OpenAI 호환 API 설정 가이드
          </h1>
          <p className="text-muted-foreground mt-5 text-base leading-relaxed break-keep sm:text-lg">
            모두다 AI API를 켜면 {services.map((s) => s.name).join("·")}를 <C>{API_BASE}</C>에서
            OpenAI Chat Completions 형식으로 부를 수 있어요. 서비스 호출은 확장 안에서만 하고,
            로그인 쿠키는 브라우저 밖으로 나가지 않아요.
          </p>
          <div className="mt-6">
            <Note tone="warn">
              공식 API가 아니에요. 요청마다 서비스 계정에 실제 대화가 하나 생겨요. 텍스트만 주고받고
              도구 호출은 안 돼서, 코딩 에이전트에서도 파일 수정이나 명령 실행 없이 대화만 할 수
              있어요. 웹스토어 버전에는 없고 소스에서 빌드해야 해요(macOS, Linux).
            </Note>
          </div>

          <nav
            aria-label="목차"
            className="text-muted-foreground mt-8 flex flex-wrap gap-2 text-sm"
          >
            {[
              ["#enable", "API 켜기"],
              ["#key", "API 키"],
              ["#clients", "클라이언트 연결"],
              ["#models", "모델"],
              ["#limits", "알아 둘 점"],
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
            <Step n={1} id="enable" title="API 켜기">
              <p className="text-muted-foreground leading-relaxed break-keep">
                <a
                  href="https://bun.sh"
                  className="text-foreground underline-offset-4 hover:underline"
                >
                  Bun
                </a>
                과 Chrome 계열 브라우저가 필요해요.
              </p>
              <CodeBlock code={setup} lang="shell" title="터미널" />
              <ol className="text-muted-foreground list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed break-keep">
                <li>
                  <C>chrome://extensions</C>에서 개발자 모드를 켜고 <C>dist</C> 폴더를 불러와요.
                  이미 불러왔다면 새로고침해요.
                </li>
                <li>같은 Chrome 프로필에서 세 서비스에 로그인해 둬요.</li>
                <li>
                  확장 화면이 열려 있지 않아도 돼요. API 서버는 브라우저가 켜져 있는 동안만
                  동작해요.
                </li>
              </ol>
            </Step>

            <Step n={2} id="key" title="API 키를 환경변수에 넣기">
              <p className="text-muted-foreground leading-relaxed break-keep">
                두 클라이언트 모두 설정 파일에 키를 쓰지 않고 <C>{KEY_ENV}</C> 환경변수에서 읽게
                해요.
              </p>
              <CodeBlock code={keyEnv} lang="shell" title="터미널" />
              <Note>
                <C>export</C>는 지금 열린 터미널에만 적용돼요. 계속 쓰려면 <C>~/.zshrc</C> 같은 셸
                설정 파일에 넣어요. 이때 그 파일에 키가 남아요. 키를 바꾸려면{" "}
                <C>~/.config/modu-da-ai/api.json</C>을 지우고 <C>bun run api install</C>을 다시
                실행해요.
              </Note>
            </Step>

            <Step n={3} id="clients" title="클라이언트 연결">
              <Tabs.Root defaultValue="opencode">
                <Tabs.List
                  aria-label="클라이언트"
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
                <h3 className="text-lg font-semibold">다른 클라이언트</h3>
                <p className="text-muted-foreground text-sm leading-relaxed break-keep">
                  OpenAI 호환 주소를 받는 도구라면 Base URL <C>{API_BASE}</C>, API 키, 아래 모델
                  ID만 넣으면 돼요. curl로는 이렇게 불러요.
                </p>
                <CodeBlock code={curlExample} lang="shell" title="터미널" />
              </div>
            </Step>

            <Step n={4} id="models" title="모델">
              <div className="border-foreground/10 overflow-hidden rounded-xl border">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground bg-foreground/[0.03] text-xs">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-medium">
                        모델 ID
                      </th>
                      <th scope="col" className="px-4 py-2.5 font-medium">
                        서비스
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
                한글 이름(<C>이음큐브</C> 등)도 받아요. <C>GET /v1/models</C>로 목록을,{" "}
                <C>GET /health</C>로 확장 연결과 서비스별 로그인 상태를 볼 수 있어요.
              </p>
            </Step>

            <Step n={5} id="limits" title="알아 둘 점">
              <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-[15px] leading-relaxed break-keep">
                <li>
                  클라이언트가 앞선 대화를 그대로 다시 보내면 새 대화를 만들지 않고, 같은 대화방에
                  마지막 질문만 이어서 보내요.
                </li>
                <li>
                  코딩 에이전트는 긴 시스템 프롬프트와 도구 목록을 함께 보내요. 도구 목록은
                  무시하고, 시스템 프롬프트는 첫 질문 앞에 붙여 보내요. 서비스 입력 길이 제한에
                  걸리면 실패할 수 있어요.
                </li>
                <li>
                  서비스 오류는 클라이언트가 자동으로 다시 보내지 않도록 424로 돌려줘요. 실패하면
                  브라우저에서 서비스 상태를 확인한 뒤 다시 보내세요.
                </li>
                <li>
                  <C>n &gt; 1</C>은 지원하지 않아요. <C>temperature</C> 같은 생성 옵션은 무시하고,
                  토큰 사용량(<C>usage</C>)은 0으로 와요.
                </li>
                <li>
                  서비스에 로그인돼 있지 않으면 401 <C>service_login_required</C>가 와요.
                  브라우저에서 로그인한 뒤 다시 보내세요.
                </li>
                <li>각 서비스의 이용약관은 직접 확인하고, 대량·자동 호출은 피해 주세요.</li>
              </ul>
              <p className="text-sm">
                <a
                  href={API_README}
                  className="text-link font-medium underline-offset-4 hover:underline"
                >
                  API README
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
