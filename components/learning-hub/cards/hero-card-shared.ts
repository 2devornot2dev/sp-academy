import type { LearningTrack } from "@/app/actions/get-learning-path";

export type HeroLesson = LearningTrack["lessons"][number];

export const IMAGE_PANEL_MASK =
  "md:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)]";

export const HERO_BUTTON =
  "inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 bg-white px-6 py-3 sm:px-8 sm:py-3.5 text-sm font-black shadow-xl transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 dark:bg-zinc-950/90 dark:ring-1 dark:ring-white/15 dark:hover:bg-zinc-950";

export const HERO_BUTTON_THEME = {
  spoon:
    "border-blue-900 text-blue-700 shadow-blue-950/25 hover:bg-sky-50 dark:border-sky-500/50 dark:text-sky-300 dark:shadow-black/40",
  hard:
    "border-rose-950 text-rose-700 shadow-rose-950/30 hover:bg-rose-50 dark:border-rose-500/60 dark:text-rose-300 dark:shadow-black/40",
  bridge:
    "border-orange-900 text-orange-700 shadow-orange-950/25 hover:bg-orange-50 dark:border-orange-500/70 dark:text-orange-400 dark:shadow-black/40 dark:hover:bg-zinc-950",
  sheet:
    "border-emerald-900 text-teal-700 shadow-emerald-950/25 hover:bg-emerald-50 dark:border-emerald-400/60 dark:text-emerald-300 dark:shadow-black/40",
  boss:
    "border-purple-950 text-purple-700 shadow-purple-950/30 hover:bg-violet-50 dark:border-fuchsia-400/60 dark:text-fuchsia-200 dark:shadow-black/40",
} as const;

export const GRADUATION_CTA =
  "inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-b-4 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 px-5 py-3 sm:px-6 sm:py-3.5 text-sm font-black text-slate-950 shadow-xl shadow-orange-950/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0";

export function getStepRoman(orderIndex: number, isHardView: boolean) {
  const step = ((Math.max(1, orderIndex) - 1) % 3) + 1;
  if (isHardView) {
    return step === 1 ? "IV" : step === 2 ? "V" : "VI";
  }
  return step === 1 ? "I" : step === 2 ? "II" : "III";
}