export const REPO = "https://github.com/gracefullight/modu-da-ai";
export const DOWNLOAD = `${REPO}/releases/latest`;
export const ISSUES = `${REPO}/issues/new/choose`;
export const SPONSOR = "https://github.com/sponsors/gracefullight";
export const AUTHOR = "https://github.com/gracefullight";
export const OMA = "https://github.com/first-fluke/oh-my-agent";
export const PRIVACY = `${REPO}/blob/main/PRIVACY.md`;
export const CONTACT = "gracefullight.dev@gmail.com";
export const AD_INQUIRY = {
  ko: `mailto:${CONTACT}?subject=${encodeURIComponent("[모두다 AI] 광고 문의")}`,
  en: `mailto:${CONTACT}?subject=${encodeURIComponent("[Modu Da AI] Ad inquiry")}`,
};
// Set once the Chrome Web Store review is approved.
export const STORE: string | null =
  "https://chromewebstore.google.com/detail/moaelgiajabphkngafcjpmicoifhocha";

/** Korean pages live at /, English pages under /en/ (see en/index.html and en/api/index.html). */
export type Locale = "ko" | "en";
/**
 * localStorage key for the language picked in the language menu. The first-visit script
 * (src/locale-redirect.js, inlined into the Korean pages) reads the same key before the first paint.
 */
export const LOCALE_KEY = "modu-site-locale";
/**
 * One-shot query flag for picking 한국어 when storage is blocked. The first-visit script stays on
 * the Korean page and removes the flag from the address bar.
 */
export const KOREAN_CHOICE = "modu-locale=ko";

// English service names follow Korean English-language press coverage of the launch.
export const services = [
  {
    name: { ko: "이음큐브", en: "EeumCube" },
    org: { ko: "KT", en: "KT" },
    color: "var(--eum)",
    hex: "#3b82ff",
    url: "https://ai.daum.net/moai?w=ai",
  },
  {
    name: { ko: "에이닷올", en: "A.ll" },
    org: { ko: "SKT", en: "SKT" },
    color: "var(--adot)",
    hex: "#8b5cf6",
    url: "https://all.adot.ai",
  },
  {
    name: { ko: "톡톡박사", en: "Dr. TalkTalk" },
    org: { ko: "카카오", en: "Kakao" },
    color: "var(--kakao)",
    hex: "#ffc21a",
    url: "https://ai4all.kakao.com",
  },
] as const;

/** The official '모두의 AI' service list, run by the Ministry of Science and ICT. */
export const OFFICIAL = "https://ai4all.go.kr/page/service/all";
