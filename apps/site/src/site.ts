export const REPO = "https://github.com/gracefullight/modu-da-ai";
export const DOWNLOAD = `${REPO}/releases/latest`;
export const ISSUES = `${REPO}/issues/new/choose`;
export const SPONSOR = "https://github.com/sponsors/gracefullight";
export const AUTHOR = "https://github.com/gracefullight";
export const OMA = "https://github.com/first-fluke/oh-my-agent";
export const PRIVACY = `${REPO}/blob/main/PRIVACY.md`;
// Set once the Chrome Web Store review is approved.
export const STORE: string | null = null;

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
