import { type Locale, STORE } from "#src/site.ts";

type Faq = { q: string; a: string };

// Shared by the page and the JSON-LD written into each locale's HTML at build time.
export const faqs: Record<Locale, Faq[]> = {
  ko: [
    {
      q: "무료인가요?",
      a: "네, 무료예요. 소스 코드도 GitHub에 모두 공개돼 있어요. 세 서비스 이용 조건은 각 서비스 정책을 따라요.",
    },
    {
      q: "'모두의 AI' 공식 앱인가요?",
      a: "아니요. 모두다 AI는 개인이 만든 비공식 오픈소스 프로젝트예요. 과학기술정보통신부, '모두의 AI' 및 각 서비스 운영사와 제휴하거나 공식 인증을 받지 않았어요.",
    },
    {
      q: "왜 세 서비스에 각각 로그인해야 하나요?",
      a: "모두다 AI는 내 계정으로 각 서비스에 질문을 보내요. 같은 Chrome에서 로그인돼 있으면 브라우저가 로그인 상태를 붙여 주기 때문에 따로 API 키를 넣을 필요가 없어요. 오른쪽 위 '연결 관리'에서 연결 상태를 확인할 수 있어요.",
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
  ],
  en: [
    {
      q: "Is it free?",
      a: "Yes. The full source code is on GitHub. Using the three services is subject to each service's own terms.",
    },
    {
      q: "Is this an official 모두의 AI (AI for All) app?",
      a: "No. Modu Da AI is an unofficial open-source project built by one developer. It isn't affiliated with or endorsed by the Ministry of Science and ICT, the 모두의 AI (AI for All) program, or any of the service operators.",
    },
    {
      q: "Why do I need to sign in to each service?",
      a: "Modu Da AI sends your questions from your own accounts. If you're signed in to the services in the same Chrome profile, the browser attaches your session, so there's no API key to set up. You can check each connection under '연결 관리' (Connections) in the top-right corner.",
    },
    {
      q: "Does it collect my login details?",
      a: "No. It never reads or stores your login cookies or passwords. There's no developer server and no analytics or tracking. For Dr. TalkTalk, the access token the service issues is kept in memory only and sent back to that same service.",
    },
    {
      q: "Is it on the Chrome Web Store?",
      a: STORE
        ? "Yes. You can add it straight from the Chrome Web Store."
        : "The listing is still in review. Until then, download the ZIP from GitHub Releases and load it in developer mode.",
    },
    {
      q: "Is the extension available in English?",
      a: "Yes. It follows your Chrome language, and you can pick 한국어 or English in Settings. Your questions and the AI answers are never translated.",
    },
    {
      q: "What happens if a service changes its site?",
      a: "If a service changes its API, sending or receiving can fail. Failed questions aren't resent automatically. If something breaks, please open a GitHub issue.",
    },
    {
      q: "Can I attach files?",
      a: "Yes. You can attach JPG/JPEG, PNG, PDF, DOCX, HWP and HWPX files, up to 24 MiB in total. Questions with files open the service in a background tab to upload them.",
    },
  ],
};
