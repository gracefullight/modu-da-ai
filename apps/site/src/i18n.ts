import { LOCALE_KEY, type Locale } from "@/site";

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

/** The current page (same sub-path and section) in `to`. */
export function localeHref(to: Locale) {
  const page = location.pathname.startsWith(home) ? location.pathname.slice(home.length) : "";
  return `${root(to)}${page}${location.hash}`;
}

/**
 * Saves the choice. With "en" saved, Korean URLs redirect to /en/ (inline script in the Korean
 * HTML entries); saving "ko" clears that. English URLs always show English, so shared links work.
 */
export function rememberLocale(to: Locale) {
  try {
    localStorage.setItem(LOCALE_KEY, to);
  } catch {
    // Storage can be blocked (private mode, disabled cookies); the link still switches the page.
  }
}
