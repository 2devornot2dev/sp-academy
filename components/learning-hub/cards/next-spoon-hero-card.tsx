"use client";

import Link from "next/link";
import { ArrowRight, Clock, Flame, Headphones, Mic, Sparkles } from "lucide-react";
import {
  HERO_BUTTON,
  HERO_BUTTON_THEME,
  IMAGE_PANEL_MASK,
  getStepRoman,
  type HeroLesson,
} from "./hero-card-shared";

type NextSpoonHeroCardProps = {
  nextLesson: HeroLesson;
  isHardView: boolean;
  getLessonHref: (id: string) => string;
  displayTitles?: Map<string, string>;
};

export function NextSpoonHeroCard({
  nextLesson,
  isHardView,
  getLessonHref,
  displayTitles,
}: NextSpoonHeroCardProps) {
  const stepInMilestone = ((nextLesson.orderIndex - 1) % 3) + 1;
  const stepRoman = getStepRoman(nextLesson.orderIndex, isHardView);
  const titleToDisplay =
    displayTitles?.get(nextLesson.id) ||
    nextLesson.title ||
    `${isHardView ? "Hard Spoon" : "Spoon"} ${stepRoman}`;

  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border-b-[6px] text-white ${
        isHardView
          ? "border-rose-950/50 bg-gradient-to-b from-red-700 via-red-800 to-slate-900 shadow-[0_12px_30px_rgba(225,29,72,0.35),inset_0_2px_0_rgba(255,255,255,0.28)] md:bg-gradient-to-br md:from-rose-600 md:via-red-700 md:to-slate-900"
          : "border-blue-950/40 bg-gradient-to-b from-blue-600 via-blue-600 to-blue-700 shadow-[0_12px_30px_rgba(37,99,235,0.28),inset_0_2px_0_rgba(255,255,255,0.3)] md:bg-gradient-to-br md:from-sky-500 md:via-blue-600 md:to-blue-700"
      }`}
    >
      <div
        className={`pointer-events-none absolute -top-16 -left-10 hidden h-52 w-52 rounded-full blur-3xl md:block ${
          isHardView ? "bg-amber-400/25" : "bg-sky-300/30"
        }`}
      />
      <div
        className={`pointer-events-none absolute -bottom-16 left-20 hidden h-48 w-48 rounded-full blur-3xl md:block ${
          isHardView ? "bg-rose-400/25" : "bg-cyan-400/25"
        }`}
      />

      {/* Mobile clean top banner */}
      {nextLesson.imageUrl && (
        <div className="relative h-44 w-full overflow-hidden md:hidden">
          <img
            src={nextLesson.imageUrl}
            alt={nextLesson.imageAlt ?? "Spoon Image"}
            className="h-full w-full object-cover object-[50%_38%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t ${
              isHardView
                ? "from-red-700 via-red-700/40 to-transparent"
                : "from-blue-600 via-blue-600/40 to-transparent"
            }`}
          />
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-slate-950/55 px-2.5 py-1 text-[10px] font-black tracking-wide text-white uppercase backdrop-blur-md">
              {isHardView ? (
                <Flame className="h-3 w-3 fill-amber-300 text-amber-300" />
              ) : (
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-300" />
              )}
              {isHardView
                ? `Hard Spoon ${stepRoman}`
                : `Spoon ${stepRoman} • Part ${stepInMilestone}/3`}
            </span>
          </div>
        </div>
      )}

      {/* Desktop right-side masked artwork */}
      {nextLesson.imageUrl && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[62%] overflow-hidden md:block ${IMAGE_PANEL_MASK}`}
        >
          <img
            src={nextLesson.imageUrl}
            alt={nextLesson.imageAlt ?? "Spoon Image"}
            className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
          />
          <div
            className={`absolute inset-0 bg-gradient-to-r ${
              isHardView
                ? "from-rose-900/40 via-red-900/15 to-transparent"
                : "from-blue-700/30 via-blue-700/10 to-transparent"
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
        </div>
      )}

      <div
        className={`relative z-10 flex flex-col justify-between p-4 sm:p-9 ${
          nextLesson.imageUrl ? "pt-1 md:pt-9" : ""
        }`}
      >
        <div className="max-w-xl">
          <div
            className={`${
              nextLesson.imageUrl ? "hidden md:flex" : "flex"
            } flex-wrap items-center gap-2`}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-white uppercase backdrop-blur-md">
              {isHardView ? (
                <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              ) : (
                <span className="h-2 w-2 animate-ping rounded-full bg-emerald-300" />
              )}
              {isHardView
                ? `Hard Spoon ${stepRoman} Ready`
                : `Spoon ${stepRoman} Ready`}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-white backdrop-blur-md">
              <Clock className="h-3.5 w-3.5 text-sky-200" />
              5–7 min session
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-amber-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              {isHardView
                ? `Hard Mode • Part ${stepRoman}`
                : `Part ${stepInMilestone} of 3`}
            </span>
          </div>

          <h2
            className={`${
              nextLesson.imageUrl ? "mt-1 md:mt-5" : "mt-4 sm:mt-5"
            } text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl`}
          >
            {isHardView ? "Hard Spoon" : "Spoon"} {stepRoman}: {titleToDisplay}
          </h2>
          <p className="mt-1.5 max-w-lg text-xs sm:mt-2 sm:text-base font-medium leading-relaxed text-white/90">
            {isHardView
              ? "Tackle longer multi-clause sentences, phrase chunking, and faster native audio in Hard Mode."
              : "Master essential speech patterns, native pronunciation, and interactive listening drills in this bite-sized audio lesson."}
          </p>
        </div>

        <div className="mt-4 sm:mt-8 flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-white/20 pt-3.5 sm:pt-5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-bold text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <Headphones className="h-4 w-4 text-sky-200" />
              Interactive Audio Lesson
            </span>
            <span className="hidden sm:inline text-white/30">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Mic className="h-4 w-4 text-emerald-300" />
              Live Speech Coaching
            </span>
          </div>

          <Link
            href={getLessonHref(nextLesson.id)}
            className={`${HERO_BUTTON} ${isHardView ? HERO_BUTTON_THEME.hard : HERO_BUTTON_THEME.spoon}`}
          >
            <span>
              Start {isHardView ? "Hard Spoon" : "Spoon"} {stepRoman}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}