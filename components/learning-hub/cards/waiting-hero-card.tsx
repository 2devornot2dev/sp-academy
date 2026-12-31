"use client";

import { Loader2 } from "lucide-react";
import { getStepRoman, type HeroLesson } from "./hero-card-shared";

type WaitingHeroCardProps = {
  waitingOnSpoon: boolean;
  waitingOnVocab: boolean;
  waitingOnBoss: boolean;
  nextLesson?: HeroLesson;
  vocabDue?: HeroLesson;
  bossDue?: HeroLesson;
  displayTitles?: Map<string, string>;
  isHardView: boolean;
};

export function WaitingHeroCard({
  waitingOnSpoon,
  waitingOnVocab,
  waitingOnBoss,
  nextLesson,
  vocabDue,
  bossDue,
  displayTitles,
  isHardView,
}: WaitingHeroCardProps) {
  const spoonNum =
    nextLesson?.orderIndex ??
    vocabDue?.orderIndex ??
    bossDue?.orderIndex ??
    1;
  const stepRoman = getStepRoman(spoonNum, isHardView);

  const spoonPrefix = isHardView ? "Hard Spoon" : "Spoon";
  const bridgePrefix = isHardView ? "Hard Vocab Bridge" : "Vocab Bridge";
  const bossPrefix = isHardView ? "Hard Boss Arena" : "Boss Arena";

  const waitingSpoonTitle = nextLesson
    ? displayTitles?.get(nextLesson.id) ||
      nextLesson.title ||
      `${spoonPrefix} ${stepRoman}`
    : `${spoonPrefix} ${stepRoman}`;

  const waitingGradient = waitingOnBoss
    ? "border-purple-950/40 bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700 shadow-[0_12px_30px_rgba(147,51,234,0.3),inset_0_2px_0_rgba(255,255,255,0.3)]"
    : waitingOnVocab
      ? "border-orange-950/40 bg-gradient-to-br from-amber-600 via-orange-600 to-amber-700 shadow-[0_12px_30px_rgba(234,88,12,0.3),inset_0_2px_0_rgba(255,255,255,0.3)]"
      : isHardView
        ? "border-rose-950/50 bg-gradient-to-br from-rose-600 via-red-700 to-slate-900 shadow-[0_12px_30px_rgba(225,29,72,0.32),inset_0_2px_0_rgba(255,255,255,0.25)]"
        : "border-blue-950/40 bg-gradient-to-br from-sky-500 via-blue-600 to-blue-700 shadow-[0_12px_30px_rgba(37,99,235,0.28),inset_0_2px_0_rgba(255,255,255,0.3)]";

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border-b-[6px] p-5 text-white sm:p-8 ${waitingGradient}`}
    >
      <div className="pointer-events-none absolute -top-16 -left-10 h-52 w-52 rounded-full bg-white/20 blur-3xl animate-pulse" />
      <div
        className="pointer-events-none absolute -bottom-16 right-4 h-56 w-56 rounded-full bg-white/15 blur-3xl animate-pulse"
        style={{ animationDelay: "0.8s" }}
      />

      <div className="relative z-10">
        <div className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-black tracking-wide text-white uppercase backdrop-blur-md">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-200" />
          {waitingOnSpoon
            ? `Crafting ${waitingSpoonTitle}`
            : waitingOnBoss
              ? `Building ${bossPrefix}`
              : `Building ${bridgePrefix} ${stepRoman}`}
        </div>

        <h3 className="mt-4 text-xl font-black tracking-tight text-white drop-shadow-xs sm:text-3xl">
          {waitingOnSpoon
            ? `Personalizing ${waitingSpoonTitle} for you...`
            : waitingOnBoss
              ? `Designing Your ${bossPrefix} Scenario...`
              : `Synthesizing Your ${bridgePrefix}...`}
        </h3>

        <p className="mt-2 max-w-xl text-xs sm:text-sm font-medium leading-relaxed text-white/90">
          {waitingOnSpoon
            ? "Our language engine is generating your custom audio, speaking drills, and visual scene. This takes about 20–30 seconds."
            : "Preparing your interactive checkpoint. Ready in just a moment..."}
        </p>

        <div className="mt-5 sm:mt-6 flex items-center gap-3 border-t border-white/20 pt-4 sm:pt-5">
          <div className="h-2.5 w-40 sm:w-48 overflow-hidden rounded-full bg-white/20 p-0.5">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-amber-200 to-white" />
          </div>
          <span className="text-xs font-extrabold text-amber-100">
            Auto-updating when ready...
          </span>
        </div>
      </div>
    </div>
  );
}