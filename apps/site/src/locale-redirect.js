// First-visit language for the Korean pages (/ and /api/). vite.config.ts inlines this file into
// their <head>, so it runs before the first paint. English URLs never load it and never redirect.
//
// The site is GitHub Pages behind Cloudflare: neither puts the visitor's country into the page,
// so the browser language decides. Order, first match wins:
//   1. ?modu-locale=ko: 한국어 was just picked in the language menu while storage was blocked
//   2. a saved "ko" in localStorage (key "modu-site-locale", see src/site.ts) stays
//   3. a saved "en" -> /en/, even when arriving from another page of this site
//   4. nothing saved: 한국어 picked earlier in this tab, or arriving from another page of this
//      site, stays (covers reloads and later pages when storage is blocked)
//   5. browser language: ko, ko-KR, ... stay; anything else -> /en/
// The /en/ redirect keeps the sub-path, query string and hash.
((w) => {
  const KEY = "modu-site-locale";
  const CHOICE = "modu-locale=ko";
  const loc = w.location;
  if (/^\/en(\/|$)/.test(loc.pathname)) return;
  const read = (store) => {
    try {
      return w[store].getItem(KEY);
    } catch {
      return null; // Storage blocked (private mode, cookies off).
    }
  };

  const params = loc.search.slice(1).split("&");
  if (params.includes(CHOICE)) {
    const rest = params.filter((p) => p !== CHOICE).join("&");
    try {
      w.sessionStorage.setItem(KEY, "ko");
    } catch {
      // Blocked too; the same-site referrer below keeps Korean on reload and later pages.
    }
    try {
      w.history.replaceState(
        w.history.state,
        "",
        loc.pathname + (rest ? `?${rest}` : "") + loc.hash,
      );
    } catch {
      // The flag stays in the address bar; the page is still right.
    }
    return;
  }

  const toEnglish = () => loc.replace(`/en${loc.pathname}${loc.search}${loc.hash}`);
  const saved = read("localStorage");
  if (saved === "ko") return;
  if (saved === "en") return toEnglish();

  let fromSite = false;
  try {
    fromSite = new URL(w.document.referrer).origin === loc.origin;
  } catch {
    // No referrer: typed URL, bookmark, or a link that hides it.
  }
  if (fromSite || read("sessionStorage") === "ko") return;
  const nav = w.navigator;
  const first = nav.languages?.[0] || nav.language || "";
  if (!/^ko(-|$)/i.test(first)) toEnglish();
})(window);
