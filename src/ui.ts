// Shared Tailwind class lists for controls that appear in more than one component.
export const cn = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/** Brand color per service, brightened in dark mode. Order matches `services`. */
export const ink = ["text-[#2263cd]", "text-[#7850cd]", "text-[#a66700]"].map(
  (c) => `${c} dark:brightness-[1.65]`,
);

export const primary = "min-h-[46px] bg-brand text-base font-[650] text-white hover:bg-[#0b459e]";

/** Icon buttons in the composer toolbar (shortcut, attach, voice). */
export const tool =
  "min-w-9 rounded-[9px] p-[9px] text-ink [&_svg]:text-[22px] aria-pressed:bg-[#fff0f1] aria-pressed:text-[#c32938] @max-[531px]:p-1.5 @max-[531px]:[&_svg]:text-xl";

/** Small icon buttons in pane headers and answer toolbars. */
export const mini =
  "rounded-lg p-[7px] text-lg text-muted enabled:hover:bg-faint enabled:hover:text-ink disabled:opacity-35";
