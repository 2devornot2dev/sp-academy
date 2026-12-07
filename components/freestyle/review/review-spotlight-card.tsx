// components/freestyle/review/review-spotlight-card.tsx
"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Crown,
  Dumbbell,
  Flame,
  Loader2,
} from "lucide-react";
import type { UserReviewListItem } from "@/app/actions/get-user-reviews";
import { getAlphaGrade } from "@/lib/freestyle/grades";

export const MODE_LABELS: Record<string, string> = {
  ALL: "All Modes",
  FOCUSED: "Spoon Focus",
  BOOK: "Book Talk",
  RANDOM: "Surprise Me",
  SPECIFIC: "Custom",
  ARGUMENTATIVE: "Debate",
};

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
  const overallGrade = getAlphaGrade(review.overallScore ?? null);
  const gGrade = getAlphaGrade(review.grammarScore ?? null);
  const vGrade = getAlphaGrade(review.vocabScore ?? null);
  const sGrade = getAlphaGrade(review.pronunciationScore ?? null);
  const fGrade = getAlphaGrade(review.fluencyScore ?? null);

  const formattedDate = new Date(review.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const durationMin = Math.max(1, Math.round(review.duration / 60));

  return (
    <div className="group overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-300 border-b-slate-400 bg-white shadow-xl sm:rounded-[2rem]">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* =================================================================
            TOP / LEFT HALF: Structured Mobile-First Summary (ZERO truncation)
            ================================================================= */}
        <div className="flex flex-col justify-between gap-3.5 bg-white p-4 sm:p-7 lg:col-span-7">
          <div className="space-y-3">
            {/* Row 1: Full-Width Meta Strip (Never wraps "• 2m" onto an orphan line) */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-indigo-700 uppercase">
                {MODE_LABELS[review.mode] || review.mode} • {review.level}
              </span>

              <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-extrabold text-slate-500 sm:text-xs">
                <span suppressHydrationWarning>{formattedDate}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-0.5 text-slate-600">
                  <Clock className="h-3 w-3 text-indigo-500" />
                  {durationMin}m
                </span>
              </div>
            </div>

            {/* Row 2: Grade Shield + Full Session Title Lockup */}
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

              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-black leading-snug tracking-tight text-slate-950 sm:text-2xl">
                  {review.topic || "Live Conversation Practice"}
                </h2>
                <p className="mt-0.5 text-[11px] font-bold text-slate-400 sm:text-xs">
                  {review.isReady
                    ? `${overallGrade.tier} • ${review.mistakesCount} Fixes • ${review.vocabUpgradesCount} Upgrades`
                    : "Baking AI speech report..."}
                </p>
              </div>
            </div>

            {/* Row 3: Complete Summary (No line-clamp cutting off mid-phrase) */}
            {/* <p className="text-xs font-bold leading-relaxed text-slate-700 sm:text-sm">
              {review.summary ||
                (review.isReady
                  ? "Open this session to review your grammar fixes and practice your pronunciation."
                  : "Your AI report is currently baking in the background.")}
            </p> */}
          </div>

          {/* Row 4: Full-Text Focus & Upgrade Callout Boxes (Zero truncation) */}
          {review.isReady && (review.topWeakness || review.topUpgrade) && (
            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              {review.topWeakness && (
                <div className="rounded-2xl border-2 border-rose-200/90 bg-rose-50/75 px-3 py-2">
                  <div className="flex items-center gap-1 text-[9px] font-black tracking-wider text-rose-600 uppercase">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span>#1 Focus Pattern</span>
                  </div>
                  <p className="mt-0.5 text-xs font-extrabold leading-snug text-rose-950">
                    {review.topWeakness}
                  </p>
                </div>
              )}

              {review.topUpgrade && (
                <div className="rounded-2xl border-2 border-emerald-200/90 bg-emerald-50/75 px-3 py-2">
                  <div className="flex items-center gap-1 text-[9px] font-black tracking-wider text-emerald-700 uppercase">
                    <BookOpen className="h-3 w-3 shrink-0" />
                    <span>Top Native Upgrade</span>
                  </div>
                  <p className="mt-0.5 text-xs font-extrabold leading-snug text-emerald-950">
                    {review.topUpgrade.original ? (
                      <>
                        <span className="font-bold text-slate-500 line-through">
                          {review.topUpgrade.original}
                        </span>{" "}
                        <span className="text-emerald-600">➜</span>{" "}
                      </>
                    ) : null}
                    <span>{review.topUpgrade.better}</span>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* =================================================================
            BOTTOM / RIGHT HALF: Full-Bleed Dark Indigo Scorecard + CTAs
            ================================================================= */}
        <div className="flex flex-col justify-between gap-3.5 border-t-2 border-indigo-950 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 p-4 text-white sm:p-7 lg:col-span-5 lg:border-t-0 lg:border-l-2">
          <div className="flex items-center justify-between text-[10px] font-black tracking-wider uppercase">
            <span className="flex items-center gap-1.5 text-amber-300">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              Skill Scorecard
            </span>
            <span className="text-sky-200">
              {review.mistakesCount} Fixes • {review.vocabUpgradesCount} Upgrades
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: "Grammar", meta: gGrade },
              { label: "Vocab", meta: vGrade },
              { label: "Speech", meta: sGrade },
              { label: "Fluency", meta: fGrade },
            ].map((m) => (
              <div
                key={m.label}
                className={`rounded-2xl border border-b-[3px] py-2 shadow-sm ${m.meta.tile}`}
              >
                <span className="block text-[8px] font-black tracking-wider uppercase opacity-85 sm:text-[9px]">
                  {m.label}
                </span>
                <span className="mt-0.5 block text-lg font-black leading-tight sm:text-xl">
                  {m.meta.letter}
                </span>
              </div>
            ))}
          </div>

          {!review.isReady ? (
            <Link
              href={`/conversation/${review.id}`}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:text-sm"
            >
              <span>Check Report Status</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : !review.hasUserReviewed ? (
            <div className="space-y-1.5">
              <Link
                href={`/conversation/${review.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:text-sm"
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
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-white/25 bg-white/10 px-3 py-3 text-xs font-black text-white backdrop-blur-md transition hover:bg-white/20 active:translate-y-0.5 active:border-b-2"
                >
                  <span>Revisit Review</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Link>

                {(exerciseStatus === "READY" ||
                  exerciseStatus === "COMPLETED") &&
                review.tutorExerciseId ? (
                  <Link
                    href={`/conversation/exercise/${review.tutorExerciseId}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-b-4 border-violet-900 bg-gradient-to-b from-violet-400 to-purple-600 px-3 py-3 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:translate-y-0.5 active:border-b-0"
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
                    className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-2xl border border-violet-400/30 bg-violet-500/20 px-3 py-3 text-xs font-black text-violet-200"
                  >
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-300" />
                    <span className="truncate">Building...</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isPending || isAnotherSessionBuilding}
                    onClick={() => onGenerateWorkout(review.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-b-4 border-indigo-900 bg-gradient-to-b from-indigo-400 to-violet-600 px-3 py-3 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:translate-y-0.5 active:border-b-0 disabled:cursor-not-allowed disabled:opacity-50"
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
                <p className="text-center text-[11px] font-bold text-rose-300">
                  {workoutError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}