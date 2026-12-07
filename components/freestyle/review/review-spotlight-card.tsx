// components/freestyle/review/review-spotlight-card.tsx
"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  Dumbbell,
  Flame,
  Loader2,
  Sparkles,
  Swords,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { UserReviewListItem } from "@/app/actions/get-user-reviews";
import { getAlphaGrade } from "@/lib/freestyle/grades";
import { getFreestyleTutor } from "@/lib/freestyle/tutors";
import { Reveal } from "@/components/ui/misc/reveal";

export const MODE_LABELS: Record<string, string> = {
  ALL: "All Modes",
  FOCUSED: "Spoon Focus",
  BOOK: "Book Talk",
  RANDOM: "Surprise Me",
  SPECIFIC: "Custom",
  ARGUMENTATIVE: "Debate",
};

export interface ModeThemeConfig {
  label: string;
  Icon: LucideIcon;
  pillActive: string;
  badge: string;
  topWash: string;
  watermarkCls: string;
  tutorCardCls: string;
  tutorBadgeCls: string;
  clockIcon: string;
}

export const MODE_THEMES: Record<string, ModeThemeConfig> = {
  ALL: {
    label: "All Modes",
    Icon: Compass,
    pillActive:
      "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs",
    badge:
      "border-b-2 border-blue-800 bg-gradient-to-r from-sky-500 to-blue-600 text-white",
    topWash: "bg-gradient-to-br from-sky-50/60 via-white to-white",
    watermarkCls: "text-sky-200/75",
    tutorCardCls: "border-slate-200/90 bg-slate-50/80",
    tutorBadgeCls: "bg-sky-100 text-sky-800",
    clockIcon: "text-blue-500",
  },
  // 1. Primary Blue / Sky
  FOCUSED: {
    label: "Spoon Focus",
    Icon: Compass,
    pillActive:
      "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs",
    badge:
      "border-b-2 border-blue-800 bg-gradient-to-r from-sky-400 to-blue-600 text-white shadow-2xs",
    topWash: "bg-gradient-to-br from-sky-50/65 via-white to-white",
    watermarkCls: "text-sky-200/80",
    tutorCardCls: "border-sky-200/70 bg-sky-50/40",
    tutorBadgeCls: "bg-sky-100 text-sky-800",
    clockIcon: "text-blue-500",
  },
  // 2. Accent Purple / Violet
  BOOK: {
    label: "Book Talk",
    Icon: BookOpen,
    pillActive:
      "border-b-2 border-purple-900 bg-gradient-to-b from-violet-500 to-purple-700 text-white shadow-2xs",
    badge:
      "border-b-2 border-purple-900 bg-gradient-to-r from-violet-500 to-purple-700 text-white shadow-2xs",
    topWash: "bg-gradient-to-br from-purple-50/60 via-white to-white",
    watermarkCls: "text-purple-200/75",
    tutorCardCls: "border-purple-200/70 bg-purple-50/40",
    tutorBadgeCls: "bg-purple-100 text-purple-800",
    clockIcon: "text-purple-500",
  },
  // 3. Fiery Amber / Orange
  SPECIFIC: {
    label: "Custom",
    Icon: Sparkles,
    pillActive:
      "border-b-2 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 shadow-2xs",
    badge:
      "border-b-2 border-orange-700 bg-gradient-to-r from-amber-300 to-orange-500 text-slate-950 shadow-2xs",
    topWash: "bg-gradient-to-br from-amber-50/65 via-white to-white",
    watermarkCls: "text-amber-200/80",
    tutorCardCls: "border-amber-200/75 bg-amber-50/40",
    tutorBadgeCls: "bg-amber-100 text-amber-900",
    clockIcon: "text-orange-500",
  },
  RANDOM: {
    label: "Surprise Me",
    Icon: Sparkles,
    pillActive:
      "border-b-2 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 shadow-2xs",
    badge:
      "border-b-2 border-orange-700 bg-gradient-to-r from-amber-300 to-orange-500 text-slate-950 shadow-2xs",
    topWash: "bg-gradient-to-br from-amber-50/65 via-white to-white",
    watermarkCls: "text-amber-200/80",
    tutorCardCls: "border-amber-200/75 bg-amber-50/40",
    tutorBadgeCls: "bg-amber-100 text-amber-900",
    clockIcon: "text-orange-500",
  },
  // 4. Secondary Cyan / Teal
  ARGUMENTATIVE: {
    label: "Debate",
    Icon: Swords,
    pillActive:
      "border-b-2 border-teal-800 bg-gradient-to-b from-cyan-400 to-teal-600 text-white shadow-2xs",
    badge:
      "border-b-2 border-teal-800 bg-gradient-to-r from-cyan-400 to-teal-600 text-white shadow-2xs",
    topWash: "bg-gradient-to-br from-cyan-50/65 via-white to-white",
    watermarkCls: "text-cyan-200/80",
    tutorCardCls: "border-cyan-200/75 bg-cyan-50/40",
    tutorBadgeCls: "bg-cyan-100 text-teal-900",
    clockIcon: "text-teal-500",
  },
};

export function getModeTheme(mode?: string | null): ModeThemeConfig {
  return MODE_THEMES[String(mode || "").toUpperCase()] || MODE_THEMES.FOCUSED;
}

function getScoreBarColor(score: number | null | undefined): string {
  if (score === null || score === undefined) return "bg-slate-300";
  if (score >= 90) return "bg-gradient-to-r from-emerald-400 to-teal-500";
  if (score >= 80) return "bg-gradient-to-r from-sky-400 to-blue-500";
  if (score >= 70) return "bg-gradient-to-r from-amber-400 to-orange-500";
  return "bg-gradient-to-r from-rose-400 to-pink-500";
}

interface ReviewSpotlightCardProps {
  review: UserReviewListItem;
  exerciseStatus: "BUILDING" | "READY" | "COMPLETED" | "FAILED" | null;
  isPending: boolean;
  isAnotherSessionBuilding: boolean;
  workoutError: string | null;
  onGenerateWorkout: (sessionId: string) => void;
}

export function ReviewSpotlightCard({
  review,
  exerciseStatus,
  isPending,
  isAnotherSessionBuilding,
  workoutError,
  onGenerateWorkout,
}: ReviewSpotlightCardProps) {
  const modeTheme = getModeTheme(review.mode);
  const ModeIcon = modeTheme.Icon;

  const overallGrade = getAlphaGrade(review.overallScore ?? null);
  const skillMetrics = [
    {
      label: "Grammar",
      score: review.grammarScore,
      meta: getAlphaGrade(review.grammarScore ?? null),
    },
    {
      label: "Vocab",
      score: review.vocabScore,
      meta: getAlphaGrade(review.vocabScore ?? null),
    },
    {
      label: "Speech",
      score: review.pronunciationScore,
      meta: getAlphaGrade(review.pronunciationScore ?? null),
    },
    {
      label: "Fluency",
      score: review.fluencyScore,
      meta: getAlphaGrade(review.fluencyScore ?? null),
    },
  ];

  const isMaleTutor = (review.summary || "").toLowerCase().includes("antoine");
  const tutor = getFreestyleTutor(isMaleTutor ? "male" : "female");
  const tutorAvatar =
    (review.overallScore ?? 0) >= 80
      ? tutor.avatars.happy
      : tutor.avatars.default;

  const formattedDate = new Date(review.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const durationMin = Math.max(1, Math.round(review.duration / 60));

  return (
    <Reveal
      key={review.id}
      y={14}
      scale={0.99}
      duration={0.4}
      className="group overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/95 border-b-slate-300 bg-white shadow-xl sm:rounded-[2.25rem]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* =================================================================
            TOP / LEFT HALF (7 cols): Soft Mode Wash + 60% Watermark + Tutor
            ================================================================= */}
        <div
          className={`relative flex flex-col justify-between gap-4 overflow-hidden p-4 sm:p-6 lg:col-span-7 ${modeTheme.topWash}`}
        >
          {/* 60% Opacity Mode Watermark Icon */}
          <ModeIcon
            strokeWidth={1.75}
            className={`pointer-events-none absolute -right-4 -bottom-4 h-36 w-36 -rotate-12 opacity-60 transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-6 sm:h-44 sm:w-44 ${modeTheme.watermarkCls}`}
          />

          <div className="relative z-10 space-y-3.5">
            {/* Row 1: Full-Width Meta Strip */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[10px] font-black tracking-wider uppercase ${modeTheme.badge}`}
              >
                <ModeIcon className="h-3 w-3 shrink-0" />
                <span>
                  {MODE_LABELS[review.mode] || review.mode} • {review.level}
                </span>
              </span>

              <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-600 shadow-2xs sm:text-xs">
                <span suppressHydrationWarning>{formattedDate}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-0.5">
                  <Clock className={`h-3 w-3 ${modeTheme.clockIcon}`} />
                  {durationMin}m
                </span>
              </div>
            </div>

            {/* Row 2: 3D Grade Shield + Session Title + Stat Chips */}
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="relative shrink-0">
                <div
                  className={`flex h-16 w-16 -rotate-2 flex-col items-center justify-center rounded-2xl border-b-[5px] shadow-md transition-transform duration-300 group-hover:rotate-0 sm:h-20 sm:w-20 sm:rounded-3xl sm:border-b-[6px] ${overallGrade.heroEmblem}`}
                >
                  {review.isReady ? (
                    <>
                      <span className="text-2xl font-black leading-none tracking-tight sm:text-3xl">
                        {overallGrade.letter}
                      </span>
                      <span className="mt-0.5 text-[8px] font-black tracking-wider uppercase opacity-90 sm:text-[9px]">
                        {overallGrade.tier}
                      </span>
                    </>
                  ) : (
                    <Loader2 className="h-6 w-6 animate-spin text-amber-500 sm:h-7 sm:w-7" />
                  )}
                </div>
                {review.isReady && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-slate-950 shadow-xs sm:h-6 sm:w-6">
                    <Crown className="h-2.5 w-2.5 fill-current sm:h-3 sm:w-3" />
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <h2 className="text-lg font-black leading-tight tracking-tight text-slate-950 sm:text-2xl">
                  {review.topic || "Live Conversation Practice"}
                </h2>

                {review.isReady ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2 py-0.5 text-[10px] font-black text-slate-700 shadow-2xs">
                      <Wrench className="h-2.5 w-2.5 text-rose-500" />
                      {review.mistakesCount} Fixes
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2 py-0.5 text-[10px] font-black text-slate-700 shadow-2xs">
                      <Sparkles className="h-2.5 w-2.5 text-emerald-500" />
                      {review.vocabUpgradesCount} Upgrades
                    </span>
                  </div>
                ) : (
                  <p className="text-xs font-bold text-amber-600">
                    Baking AI speech report...
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: AI Tutor Character Debrief Card */}
          <div
            className={`relative z-10 flex items-center gap-3 rounded-2xl border-2 border-b-4 p-3 backdrop-blur-md ${modeTheme.tutorCardCls}`}
          >
            <div className="relative shrink-0">
              <img
                src={tutorAvatar}
                alt={tutor.name}
                className="h-12 w-12 rounded-2xl border-2 border-white object-cover object-top shadow-sm sm:h-13 sm:w-13"
              />
              <span className="absolute -right-1 -bottom-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-emerald-400" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-slate-950">
                  {tutor.name}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[9px] font-black tracking-wider uppercase ${modeTheme.tutorBadgeCls}`}
                >
                  AI Tutor
                </span>
              </div>
              <p className="mt-0.5 line-clamp-2 text-xs font-bold leading-snug text-slate-700">
                {review.summary ||
                  (review.isReady
                    ? `Great effort in this session! Open your review to see the ${review.mistakesCount} fixes and ${review.vocabUpgradesCount} upgrades I jotted down for you.`
                    : "Finalizing my notes from our conversation right now...")}
              </p>
            </div>
          </div>
        </div>

        {/* =================================================================
            BOTTOM / RIGHT HALF (5 cols): Soft Slate Dock + Easy-on-Eyes Pills
            Matches the Bookshelf right dock & table grade pills (zero eye-burn!)
            ================================================================= */}
        <div className="flex flex-col justify-between gap-3.5 border-t border-slate-200/90 bg-slate-100/80 p-4 sm:p-6 lg:col-span-5 lg:border-t-0 lg:border-l">
          <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-slate-500 uppercase">
            <span className="flex items-center gap-1.5 text-slate-800">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              Skill Scorecard
            </span>
            <span>4 Core Pillars</span>
          </div>

          {/* 4 White 3D Stat Cards using easy-on-the-eyes `meta.pill` badges */}
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-2 sm:gap-2.5">
            {skillMetrics.map((m) => {
              const pct =
                m.score !== null && m.score !== undefined
                  ? Math.min(100, m.score)
                  : 0;
              return (
                <div
                  key={m.label}
                  className="flex flex-col justify-between gap-1.5 rounded-2xl border-2 border-b-4 border-slate-200/90 border-b-slate-300 bg-white p-2 text-center shadow-2xs sm:p-3 sm:text-left"
                >
                  <div className="flex flex-col items-center justify-between gap-1 sm:flex-row">
                    <span className="text-[9px] font-black tracking-wider text-slate-500 uppercase sm:text-[11px] sm:text-slate-700">
                      {m.label}
                    </span>
                    <span
                      className={`inline-flex min-w-[38px] items-center justify-center rounded-xl border border-b-[3px] px-2 py-0.5 text-xs font-black sm:text-sm ${m.meta.pill}`}
                    >
                      {m.meta.letter}
                    </span>
                  </div>

                  <div className="hidden h-1.5 w-full overflow-hidden rounded-full bg-slate-100 sm:block">
                    <div
                      className={`h-full rounded-full ${getScoreBarColor(m.score)}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {!review.isReady ? (
            <Link
              href={`/conversation/${review.id}`}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-xs font-black text-white shadow-md transition hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:text-sm"
            >
              <span>Check Report Status</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : !review.hasUserReviewed ? (
            <div className="space-y-1.5">
              <Link
                href={`/conversation/${review.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-xs font-black text-white shadow-md transition hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:text-sm"
              >
                <span>Open Interactive AI Review</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="text-center text-[10px] font-bold text-slate-400">
                Complete your AI Review to unlock the 3-Min Workout
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href={`/conversation/${review.id}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-3 py-3 text-xs font-black text-slate-800 shadow-2xs transition hover:border-sky-300 hover:text-blue-600 active:translate-y-0.5 active:border-b-2"
                >
                  <span>Revisit Review</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Link>

                {(exerciseStatus === "READY" ||
                  exerciseStatus === "COMPLETED") &&
                review.tutorExerciseId ? (
                  <Link
                    href={`/conversation/exercise/${review.tutorExerciseId}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-b-4 border-violet-800 bg-gradient-to-b from-violet-500 to-purple-600 px-3 py-3 text-xs font-black text-white shadow-md transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
                  >
                    {exerciseStatus === "COMPLETED" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    ) : (
                      <Dumbbell className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    )}
                    <span className="truncate">
                      {exerciseStatus === "COMPLETED"
                        ? "Replay Workout"
                        : "Start Workout"}
                    </span>
                  </Link>
                ) : exerciseStatus === "BUILDING" ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-3 text-xs font-black text-violet-700"
                  >
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-violet-600" />
                    <span className="truncate">Building...</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isPending || isAnotherSessionBuilding}
                    onClick={() => onGenerateWorkout(review.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-b-4 border-indigo-800 bg-gradient-to-b from-indigo-500 to-violet-600 px-3 py-3 text-xs font-black text-white shadow-md transition hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Dumbbell className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span className="truncate">
                      {isAnotherSessionBuilding
                        ? "Queue Full"
                        : "3-Min Workout"}
                    </span>
                  </button>
                )}
              </div>

              {workoutError && (
                <p className="text-center text-[11px] font-bold text-rose-600">
                  {workoutError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </Reveal>
  );
}