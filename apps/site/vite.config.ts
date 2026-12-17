import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { faqs } from "#src/content.ts";
import { inlineLocaleRedirect } from "#src/inline-locale-redirect.ts";
import { AUTHOR, DOWNLOAD, type Locale, REPO, STORE } from "#src/site.ts";

// Served from https://moduda-ai.gracefullight.dev/, the GitHub Pages custom domain of this repository.
const SITE = "https://moduda-ai.gracefullight.dev/";
const extension = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
const localeRedirect = readFileSync(new URL("./src/locale-redirect.js", import.meta.url), "utf8");

const author = {
  "@type": "Person",
  "@id": `${AUTHOR}#person`,
  name: "gracefullight",
  url: AUTHOR,
};

/** Page URLs per locale: Korean at /, English under /en/. */
const home = (l: Locale) => (l === "en" ? `${SITE}en/` : SITE);
const guide = (l: Locale) => `${home(l)}api/`;
const LANG = { ko: "ko-KR", en: "en" } as const;

/** Structured data, generated from the same FAQ and links the page renders. */
function jsonLd(l: Locale) {
  const url = home(l);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE}#website`,
        url: SITE,
        name: "모두다 AI",
        alternateName: ["모두다아이", "모두다AI", "Modu Da AI"],
        inLanguage: [LANG.ko, LANG.en],
        publisher: author,
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE}#app`,
        name: l === "en" ? "Modu Da AI" : "모두다 AI (모두다아이)",
        alternateName: l === "en" ? "모두다 AI" : "Modu Da AI",
        description:
          l === "en"
            ? "A Chrome extension that sends one question to EeumCube, A.ll and Dr. TalkTalk, the three services in Korea's 모두의 AI (AI for All) program, and compares their answers on one screen."
            : "'모두의 AI' 이음큐브·에이닷올·톡톡박사에 같은 질문을 한 번에 보내고 세 답변을 한 화면에서 비교하는 Chrome 확장 프로그램.",
        applicationCategory: "BrowserApplication",
        applicationSubCategory: "Chrome Extension",
        operatingSystem: "Chrome",
        softwareVersion: extension.version,
        // The extension's interface comes in Korean and English.
        inLanguage: [LANG.ko, LANG.en],
        url,
        downloadUrl: STORE ?? DOWNLOAD,
        installUrl: STORE ?? DOWNLOAD,
        codeRepository: REPO,
        image: `${SITE}icons/icon-512.png`,
        screenshot: `${SITE}compare-dark.jpg`,
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
        author,
        mainEntityOfPage: { "@id": `${SITE}#website` },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        url,
        inLanguage: LANG[l],
        mainEntity: faqs[l].map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

/** Structured data for the API setup guide page. */
function guideLd(l: Locale) {
  const url = guide(l);
  const en = l === "en";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${url}#article`,
        url,
        headline: en ? "OpenAI-compatible API setup guide" : "OpenAI 호환 API 설정 가이드",
        description: en
          ? "How to connect EeumCube, A.ll and Dr. TalkTalk to OpenAI-compatible clients like OpenCode and Qwen Code through the Modu Da AI local API."
          : "모두다 AI 로컬 API로 이음큐브·에이닷올·톡톡박사를 OpenCode, Qwen Code 같은 OpenAI 호환 클라이언트에 연결하는 방법.",
        inLanguage: LANG[l],
        author,
        isPartOf: { "@id": `${SITE}#website` },
        about: { "@id": `${SITE}#app` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: en ? "Modu Da AI" : "모두다 AI",
            item: home(l),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: en ? "API setup guide" : "API 설정 가이드",
            item: url,
          },
        ],
      },
    ],
  };
}

/** One sitemap entry per page, each listing both language versions. */
function sitemapUrl(page: (l: Locale) => string, l: Locale, lastmod: string) {
  return `  <url>
    <loc>${page(l)}</loc>
    <lastmod>${lastmod}</lastmod>
    <xhtml:link rel="alternate" hreflang="ko" href="${page("ko")}" />
    <xhtml:link rel="alternate" hreflang="en" href="${page("en")}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${page("ko")}" />
  </url>`;
}

function seo(): Plugin {
  return {
    name: "modu-seo",
    transformIndexHtml: {
      order: "post",
      handler: (_html, ctx) => {
        // ctx.path is "/index.html", "/api/index.html", "/en/index.html" or "/en/api/index.html".
        const l: Locale = ctx.path.startsWith("/en/") ? "en" : "ko";
        const data = ctx.path.includes("/api/") ? guideLd(l) : jsonLd(l);
        return [
          {
            tag: "script",
            attrs: { type: "application/ld+json" },
            children: JSON.stringify(data).replaceAll("<", "\\u003c"),
            injectTo: "head",
          },
        ];
      },
    },
    generateBundle() {
      const lastmod = new Date().toISOString().slice(0, 10);
      const urls = [home, guide].flatMap((page) =>
        (["ko", "en"] as const).map((l) => sitemapUrl(page, l, lastmod)),
      );
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`,
      });
    },
  };
}

/** Inlines the first-visit language script into the <head> of the Korean pages. */
function firstVisitLocale(): Plugin {
  return {
    name: "modu-locale-redirect",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => inlineLocaleRedirect(html, localeRedirect),
    },
  };
}

export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss(), firstVisitLocale(), seo()],
  build: {
    chunkSizeWarningLimit: 1400,
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        api: fileURLToPath(new URL("./api/index.html", import.meta.url)),
        en: fileURLToPath(new URL("./en/index.html", import.meta.url)),
        "en-api": fileURLToPath(new URL("./en/api/index.html", import.meta.url)),
      },
    },
  },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
