import { locale } from "@/i18n";

/** Landing brand name: "모두다 AI" with the Korean reading a little smaller beside it. */
export function Wordmark() {
  if (locale === "en") return <span>Modu Da AI</span>;
  return (
    <span>
      모두다 AI <span className="text-muted-foreground text-[0.8em] font-medium">(모두다아이)</span>
    </span>
  );
}
