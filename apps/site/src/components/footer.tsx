import { ArrowSquareOut, Heart } from "@phosphor-icons/react";
import { LangMenu } from "@/components/lang-menu";
import { Wordmark } from "@/components/wordmark";
import { home, t } from "@/i18n";
import { AUTHOR, ISSUES, OFFICIAL, OMA, PRIVACY, REPO, SPONSOR } from "@/site";

const BASE = import.meta.env.BASE_URL;

export function Footer() {
  return (
    <footer className="text-muted-foreground border-foreground/10 border-t px-5 py-12 text-sm">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:justify-between">
        <div className="max-w-md">
          <div className="text-foreground mb-3 flex items-center gap-2 font-semibold">
            <img src={`${BASE}favicon.svg`} alt="" className="size-6 rounded-md" />
            <Wordmark />
          </div>
          <p className="text-xs leading-relaxed">
            {t({
              ko: "개인이 만든 비공식 오픈소스 프로젝트예요. 과학기술정보통신부, '모두의 AI' 및 각 서비스 운영사와 제휴하거나 공식 인증을 받지 않았어요. 서비스 이름과 상표는 각 소유자의 것이에요.",
              en: "An unofficial open-source project by an independent developer. Not affiliated with or endorsed by the Ministry of Science and ICT, the 모두의 AI (AI for All) program, or the service operators. Service names and trademarks belong to their owners.",
            })}
          </p>
          <a
            href={OFFICIAL}
            target="_blank"
            rel="noreferrer"
            className="text-foreground mt-3 inline-flex items-center gap-1 text-xs hover:underline"
          >
            {t({
              ko: "'모두의 AI' 공식 사이트에서 전체 서비스 보기",
              en: "All services on the official 모두의 AI (AI for All) site (Korean)",
            })}{" "}
            <ArrowSquareOut />
          </a>
        </div>
        <div className="flex flex-col gap-4 md:items-end">
          <div className="flex flex-wrap gap-x-6 gap-y-2 md:flex-nowrap">
            <a href={REPO} className="hover:text-foreground">
              GitHub
            </a>
            <a href={`${home}api/`} className="hover:text-foreground">
              {t({ ko: "API 가이드", en: "API guide" })}
            </a>
            <a href={ISSUES} className="hover:text-foreground">
              {t({ ko: "문제 제보", en: "Report an issue" })}
            </a>
            <a href={PRIVACY} className="hover:text-foreground">
              {t({ ko: "개인정보처리방침", en: "Privacy policy" })}
            </a>
            <a href={SPONSOR} className="hover:text-foreground inline-flex items-center gap-1">
              <Heart weight="fill" className="text-pink-400" />{" "}
              {t({ ko: "후원하기", en: "Sponsor" })}
            </a>
          </div>
          <LangMenu
            className="self-start md:self-end"
            menuClassName="bottom-full left-0 mb-1.5 md:right-0 md:left-auto"
          />
        </div>
      </div>
      <div className="border-foreground/5 mx-auto mt-10 flex max-w-6xl flex-col gap-2 border-t pt-6 text-xs md:flex-row md:justify-between">
        <span>
          {t({ ko: "만든 사람", en: "Made by" })}{" "}
          <a href={AUTHOR} className="text-foreground hover:underline">
            gracefullight
          </a>
        </span>
        {t({
          ko: (
            <span>
              <a href={OMA} className="text-foreground hover:underline">
                oh-my-agent
              </a>
              로 만들었어요
            </span>
          ),
          en: (
            <span>
              Built with{" "}
              <a href={OMA} className="text-foreground hover:underline">
                oh-my-agent
              </a>
            </span>
          ),
        })}
      </div>
    </footer>
  );
}
