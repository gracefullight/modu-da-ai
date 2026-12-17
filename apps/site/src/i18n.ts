import { KOREAN_CHOICE, LOCALE_KEY, type Locale } from "@/site";

const BASE = import.meta.env.BASE_URL;
const root = (l: Locale) => (l === "en" ? `${BASE}en/` : BASE);

/** Each HTML entry declares its language on <html lang>, so the page never changes locale. */
export const locale: Locale = document.documentElement.lang === "en" ? "en" : "ko";

/** Home page of the current locale; append "api/" for the API guide. */
export const home = root(locale);

/** Picks the current locale's value from a `{ ko, en }` pair. */
export function t<T>(pair: Record<Locale, T>): T {
  return pair[locale];
}

/** The current page in `to`, keeping the sub-path, query string and section. */
export function localeHref(to: Locale) {
  const page = location.pathname.startsWith(home) ? location.pathname.slice(home.length) : "";
  return `${root(to)}${page}${location.search}${location.hash}`;
}

/** Adds the one-shot Korean choice flag to `href`, before its hash. */
export function withKoreanChoice(href: string) {
  const at = href.indexOf("#");
  const [path, hash] = at < 0 ? [href, ""] : [href.slice(0, at), href.slice(at)];
  return `${path}${path.includes("?") ? "&" : "?"}${KOREAN_CHOICE}${hash}`;
}

/**
 * Saves the choice and reports whether it stuck. With "en" saved, Korean URLs open under /en/
 * (src/locale-redirect.js); "ko" keeps them Korean. English URLs always show English.
 */
export function rememberLocale(to: Locale): boolean {
  try {
    // Also kept for this tab, for browsers that block localStorage but not sessionStorage.
    if (to === "ko") sessionStorage.setItem(LOCALE_KEY, "ko");
    else sessionStorage.removeItem(LOCALE_KEY);
  } catch {
    // Blocked as well; the flag below still covers the switch.
  }
  try {
    localStorage.setItem(LOCALE_KEY, to);
    return localStorage.getItem(LOCALE_KEY) === to;
  } catch {
    return false; // Private mode or cookies off.
  }
}

/**
 * Saves `to` and returns where the language menu link should go. When 한국어 cannot be saved, the
 * link carries a one-shot flag so the Korean page stays Korean instead of sending the reader
 * back to /en/.
 */
export function chooseLocale(to: Locale) {
  const href = localeHref(to);
  return rememberLocale(to) || to === "en" ? href : withKoreanChoice(href);
}
