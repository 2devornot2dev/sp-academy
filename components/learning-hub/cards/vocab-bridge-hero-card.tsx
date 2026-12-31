"use client";

import Link from "next/link";
import { ArrowRight, Zap } from "lucide-react";
import { vocabWordCount } from "@/lib/utils";
import {
  HERO_BUTTON,
  HERO_BUTTON_THEME,
  IMAGE_PANEL_MASK,
  getStepRoman,
  type HeroLesson,
} from "./hero-card-shared";

type VocabBridgeHeroCardProps = {
  vocabDue: HeroLesson;
  isHardView: boolean;
  displayTitles?: Map<string, string>;
};

export function VocabBridgeHeroCard({
  vocabDue,
  isHardView,
  displayTitles,
}: VocabBridgeHeroCardProps) {
  const bridge = vocabDue.bridge;
  if (!bridge) return null;

  const stepRoman = getStepRoman(vocabDue.orderIndex, isHardView);
  const nextStepRoman = getStepRoman(vocabDue.orderIndex + 1, isHardView);
  const isMilestoneLesson = vocabDue.orderIndex % 3 === 0;
  const unlockTargetText = vocabDue.sheetTouch
    ? `Verb Sheet: ${vocabDue.sheetTouch.verb} (Part ${vocabDue.sheetTouch.touch})`
    : isMilestoneLesson
      ? `${isHardView ? "Hard " : ""}Milestone Boss`
      : `${isHardView ? "Hard " : ""}Spoon ${nextStepRoman}`;

  const words =
    (bridge.vocabMoment as Array<{
      word: string;
      gloss?: string;
    }>) ?? [];

  const bridgeTitle =
    displayTitles?.get(vocabDue.id) ||
    vocabDue.title ||
    `${isHardView ? "Hard " : ""}Spoon ${stepRoman}`;

  return (
    <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-orange-950/40 bg-gradient-to-b from-orange-600 via-orange-600 to-amber-700 text-white shadow-[0_12px_30px_rgba(234,88,12,0.32),inset_0_2px_0_rgba(255,255,255,0.35)] md:bg-gradient-to-br md:from-amber-600 md:via-orange-600 md:to-amber-700">
      <div className="pointer-events-none absolute -top-16 -left-10 hidden h-52 w-52 rounded-full bg-yellow-300/30 blur-3xl md:block" />
      <div className="pointer-events-none absolute -bottom-16 left-20 hidden h-48 w-48 rounded-full bg-amber-300/25 blur-3xl md:block" />

      {/* Mobile clean top banner */}
      {vocabDue.imageUrl && (
        <div className="relative h-44 w-full overflow-hidden md:hidden">
          <img
            src={vocabDue.imageUrl}
            alt={vocabDue.title ?? "Vocab Image"}
            className="h-full w-full object-cover object-[50%_38%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-orange-600 via-orange-600/40 to-transparent" />
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-amber-950/60 px-2.5 py-1 text-[10px] font-black tracking-wide text-amber-100 uppercase backdrop-blur-md">
              <Zap className="h-3 w-3 fill-amber-200 text-amber-200" />
              {isHardView ? "🔥 Hard " : ""}Vocab Bridge {stepRoman}
            </span>
          </div>
        </div>
      )}

      {/* Desktop right-side masked artwork */}
      {vocabDue.imageUrl && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[62%] overflow-hidden md:block ${IMAGE_PANEL_MASK}`}
        >
          <img
            src={vocabDue.imageUrl}
            alt={vocabDue.title ?? "Vocab Image"}
            className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-amber-700/35 via-orange-700/15 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-amber-950/50 via-transparent to-transparent" />
        </div>
      )}

      <div
        className={`relative z-10 flex flex-col justify-between p-4 sm:p-9 ${
          vocabDue.imageUrl ? "pt-1 md:pt-9" : ""
        }`}
      >
        <div className="max-w-xl">
          <div
            className={`${
              vocabDue.imageUrl ? "hidden md:flex" : "flex"
            } flex-wrap items-center gap-2`}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-amber-950/30 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-amber-100 uppercase backdrop-blur-md">
              <Zap className="h-3.5 w-3.5 fill-amber-200 text-amber-200" />
              {isHardView ? "🔥 Hard " : ""}Vocab Bridge {stepRoman} Ready
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-white backdrop-blur-md">
              🔓 Unlocks {unlockTargetText}
            </span>
          </div>

          <h2
            className={`${
              vocabDue.imageUrl ? "mt-1 md:mt-5" : "mt-4 sm:mt-5"
            } text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl`}
          >
            Review: {bridgeTitle}
          </h2>

          <p className="mt-1.5 max-w-lg text-xs sm:mt-2 sm:text-base font-medium leading-relaxed text-amber-50">
            Lock in the {vocabWordCount(bridge.vocabMoment)} core scene
            expressions from {isHardView ? "Hard " : ""}Spoon {stepRoman} to
            unlock{" "}
            <span className="font-black text-amber-200">
              {unlockTargetText}
            </span>
            .
          </p>

          {words.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
              {words.slice(0, 5).map((w, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-amber-950/25 px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-black text-white backdrop-blur-md"
                >
                  <Zap className="h-3 w-3 fill-amber-300 text-amber-300" />
                  <span className="text-amber-200">{w.word}</span>
                  {w.gloss && (
                    <span className="font-semibold text-white/85">
                      • {w.gloss}
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 sm:mt-7 flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-white/25 pt-3.5 sm:pt-5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-50">
            <Zap className="h-4 w-4 text-amber-200" />
            <span>~3 Min Interactive Recall &amp; Pronunciation</span>
          </div>

          <Link
            href={`/foundation/vocab/${bridge.id}`}
            className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.bridge}`}
          >
            <span>
              Start {isHardView ? "Hard " : ""}Bridge {stepRoman}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}