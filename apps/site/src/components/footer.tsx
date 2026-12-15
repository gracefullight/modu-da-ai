import { ArrowSquareOut, Heart } from "@phosphor-icons/react";
import { Wordmark } from "@/components/wordmark";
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
            개인이 만든 비공식 오픈소스 프로젝트예요. 과학기술정보통신부, '모두의 AI' 및 각 서비스
            운영사와 제휴하거나 공식 인증을 받지 않았어요. 서비스 이름과 상표는 각 소유자의
            것이에요.
          </p>
          <a
            href={OFFICIAL}
            target="_blank"
            rel="noreferrer"
            className="text-foreground mt-3 inline-flex items-center gap-1 text-xs hover:underline"
          >
            '모두의 AI' 공식 사이트에서 전체 서비스 보기 <ArrowSquareOut />
          </a>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 md:flex-nowrap md:self-start">
          <a href={REPO} className="hover:text-foreground">
            GitHub
          </a>
          <a href={`${BASE}api/`} className="hover:text-foreground">
            API 가이드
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
      <div className="border-foreground/5 mx-auto mt-10 flex max-w-6xl flex-col gap-2 border-t pt-6 text-xs md:flex-row md:justify-between">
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
          로 만들었어요
        </span>
      </div>
    </footer>
  );
}
