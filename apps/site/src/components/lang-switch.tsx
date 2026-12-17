import { locale as current, localeHref, rememberLocale, t } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Locale } from "@/site";

const options: [Locale, string][] = [
  ["ko", "한국어"],
  ["en", "English"],
];

/** 한국어 / English toggle. Plain links, so they also work in a new tab and without storage. */
export function LangSwitch({ className }: { className?: string }) {
  return (
    <nav
      aria-label={t({ ko: "언어", en: "Language" })}
      className={cn(
        "border-foreground/10 bg-foreground/[0.03] inline-flex shrink-0 rounded-lg border p-0.5 text-xs font-medium",
        className,
      )}
    >
      {options.map(([l, label]) => (
        <a
          key={l}
          href={localeHref(l)}
          lang={l}
          hrefLang={l}
          aria-current={l === current ? "true" : undefined}
          onClick={(e) => {
            rememberLocale(l);
            // Pick up the section the reader scrolled to since this rendered.
            e.currentTarget.href = localeHref(l);
          }}
          className={cn(
            "rounded-md px-2.5 py-1.5 whitespace-nowrap transition-colors",
            l === current
              ? "bg-foreground/10 text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
