import { createHighlighter } from "@tanstack/highlight/core";
import { json } from "@tanstack/highlight/languages/json";
import { plaintext } from "@tanstack/highlight/languages/plaintext";
import { shell } from "@tanstack/highlight/languages/shell";
import { createThemeCss } from "@tanstack/highlight/theme";
import { githubDarkTheme } from "@tanstack/highlight/themes/github-dark";

/** Only the languages the guide shows, to keep the page bundle small. */
export const highlighter = createHighlighter({ languages: [json, shell, plaintext] });

/** Token colors for the always-dark site; the block background comes from the page. */
export const themeCss = createThemeCss({ dark: githubDarkTheme, darkSelector: ":root" });
