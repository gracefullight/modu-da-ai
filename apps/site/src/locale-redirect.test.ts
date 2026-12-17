import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { withKoreanChoice } from "@/i18n";
import { inlineLocaleRedirect, LOCALE_REDIRECT_MARKER } from "@/inline-locale-redirect";
import { KOREAN_CHOICE, LOCALE_KEY } from "@/site";

const ORIGIN = "https://moduda-ai.gracefullight.dev";
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
// The exact file vite.config.ts inlines into the Korean pages.
const source = read("./locale-redirect.js");

type Store = Map<string, string> | "blocked";

interface Visit {
  url: string;
  local?: Store;
  session?: Store;
  languages?: string[];
  language?: string;
  referrer?: string;
}

function storage(store: Map<string, string>) {
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

/** Runs the head script against a fake window; returns the redirect target and URL rewrite. */
function visit({ url, local, session, languages, language = "", referrer = "" }: Visit) {
  const at = new URL(url, ORIGIN);
  const replace = vi.fn();
  const replaceState = vi.fn();
  const win = {
    location: {
      pathname: at.pathname,
      search: at.search,
      hash: at.hash,
      origin: at.origin,
      replace,
    },
    history: { state: null, replaceState },
    document: { referrer },
    navigator: { languages: languages ?? (language ? [language] : []), language },
  };
  // A blocked store throws as soon as it is touched, like Safari with cookies off.
  for (const [name, store] of [
    ["localStorage", local ?? new Map()],
    ["sessionStorage", session ?? new Map()],
  ] as const) {
    Object.defineProperty(win, name, {
      get: () => {
        if (store === "blocked") throw new DOMException("blocked", "SecurityError");
        return storage(store);
      },
    });
  }
  new Function("window", source)(win);
  return {
    redirect: (replace.mock.calls[0]?.[0] as string | undefined) ?? null,
    rewrite: (replaceState.mock.calls[0]?.[2] as string | undefined) ?? null,
  };
}

const saved = (value: string) => new Map([[LOCALE_KEY, value]]);

describe("first-visit language", () => {
  it("shares the storage key and choice flag with the app", () => {
    expect(source).toContain(`"${LOCALE_KEY}"`);
    expect(source).toContain(`"${KOREAN_CHOICE}"`);
  });

  it.each(["ko", "ko-KR", "KO-kr", "ko-Kore-KR"])("keeps Korean for browser language %s", (l) => {
    expect(visit({ url: "/", language: l }).redirect).toBeNull();
  });

  it.each(["en-US", "ja", "fr", "kok", "", "en"])("sends browser language %j to /en/", (l) => {
    expect(visit({ url: "/", language: l }).redirect).toBe("/en/");
  });

  it("reads the first preferred language", () => {
    expect(visit({ url: "/", languages: ["ko-KR", "en-US"] }).redirect).toBeNull();
    expect(visit({ url: "/", languages: ["en-US", "ko-KR"] }).redirect).toBe("/en/");
  });

  it("falls back to navigator.language without navigator.languages", () => {
    expect(visit({ url: "/", languages: [], language: "ko" }).redirect).toBeNull();
  });

  it("puts a saved choice before the browser language", () => {
    expect(visit({ url: "/", local: saved("ko"), language: "en-US" }).redirect).toBeNull();
    expect(visit({ url: "/", local: saved("en"), language: "ko-KR" }).redirect).toBe("/en/");
  });

  it("puts a saved English choice before a same-site referrer", () => {
    const referrer = `${ORIGIN}/en/api/`;
    expect(visit({ url: "/", local: saved("en"), language: "ko-KR", referrer }).redirect).toBe(
      "/en/",
    );
    expect(
      visit({ url: "/api/?tab=1#opencode", local: saved("en"), session: saved("ko"), referrer })
        .redirect,
    ).toBe("/en/api/?tab=1#opencode");
  });

  it("keeps the sub-path, query string and hash", () => {
    expect(visit({ url: "/?ref=abc#faq", language: "en-US" }).redirect).toBe("/en/?ref=abc#faq");
    expect(visit({ url: "/api/?tab=1#opencode", language: "fr" }).redirect).toBe(
      "/en/api/?tab=1#opencode",
    );
  });

  it("never redirects English URLs", () => {
    for (const url of ["/en/", "/en/api/?tab=1#opencode", "/en"]) {
      expect(visit({ url, local: saved("ko"), language: "ko-KR" }).redirect).toBeNull();
    }
  });

  it("uses the browser language when storage is blocked", () => {
    const blocked = { local: "blocked", session: "blocked" } as const;
    expect(visit({ url: "/", ...blocked, language: "en-US" }).redirect).toBe("/en/");
    expect(visit({ url: "/", ...blocked, language: "ko-KR" }).redirect).toBeNull();
  });

  it("keeps a reader on Korean pages they reached from this site", () => {
    const referrer = `${ORIGIN}/en/?ref=abc`;
    expect(visit({ url: "/api/", language: "en-US", referrer }).redirect).toBeNull();
    expect(visit({ url: "/", language: "en-US", referrer: "https://example.com/" }).redirect).toBe(
      "/en/",
    );
  });
});

describe("picking 한국어 with storage blocked", () => {
  const blocked = { local: "blocked", language: "en-US" } as const;

  it("adds the flag before the hash and keeps the query", () => {
    expect(withKoreanChoice("/?ref=abc#faq")).toBe(`/?ref=abc&${KOREAN_CHOICE}#faq`);
    expect(withKoreanChoice("/api/#opencode")).toBe(`/api/?${KOREAN_CHOICE}#opencode`);
    expect(withKoreanChoice("/")).toBe(`/?${KOREAN_CHOICE}`);
  });

  it("lands and stays on the Korean page with no redirect loop", () => {
    const session = new Map<string, string>();
    // 1. First visit with an English browser: / opens /en/.
    expect(visit({ url: "/?ref=abc#faq", ...blocked, session }).redirect).toBe("/en/?ref=abc#faq");

    // 2. 한국어 in the menu on /en/: localStorage is blocked, so the link carries the flag.
    const picked = withKoreanChoice("/?ref=abc#faq");
    const landed = visit({ url: picked, ...blocked, session, referrer: `${ORIGIN}/en/?ref=abc` });
    expect(landed.redirect).toBeNull();
    expect(landed.rewrite).toBe("/?ref=abc#faq");

    // 3. Reload, and later pages of the Korean site, stay Korean.
    const referrer = `${ORIGIN}/en/?ref=abc`;
    expect(visit({ url: "/?ref=abc#faq", ...blocked, session, referrer }).redirect).toBeNull();
    expect(visit({ url: "/?ref=abc#faq", ...blocked, session }).redirect).toBeNull();
    expect(
      visit({ url: "/api/", ...blocked, session: "blocked", referrer: `${ORIGIN}/` }).redirect,
    ).toBeNull();
  });

  it("stays Korean with every store blocked and no referrer", () => {
    const landed = visit({
      url: `/api/?tab=1&${KOREAN_CHOICE}#opencode`,
      local: "blocked",
      session: "blocked",
      language: "en-US",
    });
    expect(landed.redirect).toBeNull();
    expect(landed.rewrite).toBe("/api/?tab=1#opencode");
  });

  it("beats a stale saved English choice that can no longer be overwritten", () => {
    const landed = visit({ url: `/?${KOREAN_CHOICE}`, local: saved("en"), language: "en-US" });
    expect(landed.redirect).toBeNull();
    expect(landed.rewrite).toBe("/");
  });
});

describe("head script injection", () => {
  it("goes into the Korean pages only", () => {
    for (const page of ["../index.html", "../api/index.html"]) {
      const html = inlineLocaleRedirect(read(page), source);
      expect(html).not.toContain(LOCALE_REDIRECT_MARKER);
      expect(html).toContain(`<script>\n((w) => {`);
      expect(html).toContain(`const CHOICE = "${KOREAN_CHOICE}";`);
      expect(html).toContain("loc.replace(");
    }
    for (const page of ["../en/index.html", "../en/api/index.html"]) {
      const html = read(page);
      expect(inlineLocaleRedirect(html, source)).toBe(html);
    }
  });

  it("drops comment lines", () => {
    expect(inlineLocaleRedirect(LOCALE_REDIRECT_MARKER, "// note\n  run();\n")).toBe(
      "<script>\nrun();\n</script>",
    );
  });
});
