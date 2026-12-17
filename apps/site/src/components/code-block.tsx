import { Check, Copy, Sparkle } from "@phosphor-icons/react";
import { createHighlightedCodeBlockProps } from "@tanstack/highlight/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { t } from "@/i18n";
import { highlighter } from "@/lib/highlight";
import { cn } from "@/lib/utils";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API needs a secure context and focus; fall back to a hidden textarea.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

/** Copies `text` and reports it for a moment, also to screen readers. */
export function CopyButton({
  text,
  label = t({ ko: "복사", en: "Copy" }),
  done = t({ ko: "복사했어요", en: "Copied" }),
  icon = "copy",
  className,
}: {
  text: string;
  label?: string;
  done?: string;
  icon?: "copy" | "prompt";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const Icon = copied ? Check : icon === "prompt" ? Sparkle : Copy;
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        if (!(await copyText(text))) return;
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1800);
      }}
    >
      <Icon weight={icon === "prompt" ? "fill" : "bold"} className="size-4" />
      <span aria-live="polite">{copied ? done : label}</span>
    </button>
  );
}

export function CodeBlock({
  code,
  lang,
  title,
  className,
}: {
  code: string;
  lang: "json" | "shell" | "plaintext";
  title?: string;
  className?: string;
}) {
  // The markup comes only from the highlighter, which escapes the source text.
  const block = useMemo(
    () => createHighlightedCodeBlockProps({ highlighter, code, lang, title }),
    [code, lang, title],
  );
  return (
    <figure
      className={cn(
        "border-foreground/10 bg-surface overflow-hidden rounded-xl border text-left",
        className,
      )}
    >
      <figcaption className="border-foreground/10 flex items-center gap-2 border-b py-1.5 pr-1.5 pl-4 text-xs">
        <span className="text-muted-foreground truncate font-mono">{title ?? lang}</span>
        <CopyButton
          text={block.copyText}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "text-muted-foreground hover:text-foreground ml-auto h-7 gap-1.5 px-2 text-xs",
          )}
        />
      </figcaption>
      <div
        className="text-[13px] leading-relaxed [&_pre]:bg-transparent! [&_pre]:px-4 [&_pre]:py-3.5 [&_pre]:font-mono"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: escaped highlighter output
        dangerouslySetInnerHTML={{ __html: block.htmlMarkup }}
      />
    </figure>
  );
}
