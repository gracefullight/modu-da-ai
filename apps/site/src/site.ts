export const REPO = "https://github.com/gracefullight/modu-da-ai";
export const DOWNLOAD = `${REPO}/releases/latest`;
export const ISSUES = `${REPO}/issues/new/choose`;
export const SPONSOR = "https://github.com/sponsors/gracefullight";
export const AUTHOR = "https://github.com/gracefullight";
export const OMA = "https://github.com/first-fluke/oh-my-agent";
export const PRIVACY = `${REPO}/blob/main/PRIVACY.md`;
export const CONTACT = "gracefullight.dev@gmail.com";
export const AD_INQUIRY = `mailto:${CONTACT}?subject=${encodeURIComponent("[모두다 AI] 광고 문의")}`;
// Set once the Chrome Web Store review is approved.
export const STORE: string | null =
  "https://chromewebstore.google.com/detail/moaelgiajabphkngafcjpmicoifhocha";

export const services = [
  {
    name: "이음큐브",
    org: "KT",
    color: "var(--eum)",
    hex: "#3b82ff",
    url: "https://ai.daum.net/moai?w=ai",
  },
  {
    name: "에이닷올",
    org: "SKT",
    color: "var(--adot)",
    hex: "#8b5cf6",
    url: "https://all.adot.ai",
  },
  {
    name: "톡톡박사",
    org: "카카오",
    color: "var(--kakao)",
    hex: "#ffc21a",
    url: "https://ai4all.kakao.com",
  },
] as const;

/** The official '모두의 AI' service list, run by the Ministry of Science and ICT. */
export const OFFICIAL = "https://ai4all.go.kr/page/service/all";
