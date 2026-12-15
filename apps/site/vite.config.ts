import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { faqs } from "#src/content.ts";
import { AUTHOR, DOWNLOAD, REPO, STORE } from "#src/site.ts";

// Served from https://moduda-ai.gracefullight.dev/, the GitHub Pages custom domain of this repository.
const SITE = "https://moduda-ai.gracefullight.dev/";
const extension = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));

const GUIDE = `${SITE}api/`;
const author = {
  "@type": "Person",
  "@id": `${AUTHOR}#person`,
  name: "gracefullight",
  url: AUTHOR,
};

/** Structured data, generated from the same FAQ and links the page renders. */
function jsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE}#website`,
        url: SITE,
        name: "모두다 AI",
        alternateName: ["모두다아이", "모두다AI", "Modu Da AI"],
        inLanguage: "ko-KR",
        publisher: author,
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE}#app`,
        name: "모두다 AI (모두다아이)",
        alternateName: "Modu Da AI",
        description:
          "'모두의 AI' 이음큐브·에이닷올·톡톡박사에 같은 질문을 한 번에 보내고 세 답변을 한 화면에서 비교하는 Chrome 확장 프로그램.",
        applicationCategory: "BrowserApplication",
        applicationSubCategory: "Chrome Extension",
        operatingSystem: "Chrome",
        softwareVersion: extension.version,
        inLanguage: "ko-KR",
        url: SITE,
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
        "@id": `${SITE}#faq`,
        inLanguage: "ko-KR",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

/** Structured data for the API setup guide page. */
function guideLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${GUIDE}#article`,
        url: GUIDE,
        headline: "OpenAI 호환 API 설정 가이드",
        description:
          "모두다 AI 로컬 API로 이음큐브·에이닷올·톡톡박사를 OpenCode, Qwen Code 같은 OpenAI 호환 클라이언트에 연결하는 방법.",
        inLanguage: "ko-KR",
        author,
        isPartOf: { "@id": `${SITE}#website` },
        about: { "@id": `${SITE}#app` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "모두다 AI", item: SITE },
          { "@type": "ListItem", position: 2, name: "API 설정 가이드", item: GUIDE },
        ],
      },
    ],
  };
}

function seo(): Plugin {
  return {
    name: "modu-seo",
    transformIndexHtml: {
      order: "post",
      handler: (_html, ctx) => [
        {
          tag: "script",
          attrs: { type: "application/ld+json" },
          children: JSON.stringify(ctx.path.startsWith("/api/") ? guideLd() : jsonLd()).replaceAll(
            "<",
            "\\u003c",
          ),
          injectTo: "head",
        },
      ],
    },
    generateBundle() {
      const lastmod = new Date().toISOString().slice(0, 10);
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>
  <url>
    <loc>${GUIDE}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>
</urlset>
`,
      });
    },
  };
}

export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss(), seo()],
  build: {
    chunkSizeWarningLimit: 1400,
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        api: fileURLToPath(new URL("./api/index.html", import.meta.url)),
      },
    },
  },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
