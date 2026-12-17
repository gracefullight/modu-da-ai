/** Placeholder in index.html and api/index.html where the first-visit script goes. */
export const LOCALE_REDIRECT_MARKER = "<!-- locale-redirect -->";

/**
 * Replaces the placeholder with src/locale-redirect.js as an inline script, minus its comment
 * lines. vite.config.ts runs this on every page; the English pages have no placeholder.
 */
export function inlineLocaleRedirect(html: string, source: string): string {
  if (!html.includes(LOCALE_REDIRECT_MARKER)) return html;
  const code = source
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("//"))
    .join("\n");
  return html.replace(LOCALE_REDIRECT_MARKER, () => `<script>\n${code}\n</script>`);
}
