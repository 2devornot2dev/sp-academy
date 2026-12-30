// components/learning-hub/final-milestone-card.tsx
"use client";

import Link from "next/link";
import {
  ArrowRight,
  Crown,
  Flame,
  GraduationCap,
  Mic,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import {
  MAX_COURSE_MILESTONES,
  MAX_COURSE_SPOONS,
} from "@/lib/foundation/curriculum-limits";

type FinalMilestoneCardProps = {
  isHardView?: boolean;
  hardModeUnlocked?: boolean;
  completedCount: number;
  totalMilestones?: number;
  finalGraduationId?: string | null;
  onSwitchTrack?: (track: "STANDARD" | "HARD") => void;
};

const HERO_CTA_BASE =
  "inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 bg-white px-6 py-3 sm:px-7 sm:py-3.5 text-sm font-black shadow-xl transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 dark:bg-zinc-950/90 dark:ring-1 dark:ring-white/15 dark:hover:bg-zinc-950";

const GRADUATION_CTA =
  "inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-b-4 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 px-5 py-3 sm:px-6 sm:py-3.5 text-sm font-black text-slate-950 shadow-xl shadow-orange-950/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0";

export function FinalMilestoneCard({
  isHardView = false,
  hardModeUnlocked = false,
  completedCount,
  totalMilestones = MAX_COURSE_MILESTONES,
  finalGraduationId = null,
  onSwitchTrack,
}: FinalMilestoneCardProps) {
  const spoonsLabel = completedCount || MAX_COURSE_SPOONS;
  const graduationHref = finalGraduationId
    ? `/foundation/graduation/${finalGraduationId}`
    : null;

  if (isHardView) {
    return (
      <div className="relative overflow-hidden rounded-3xl border-b-[6px] border-rose-950/45 bg-gradient-to-br from-rose-600 via-red-600 to-amber-600 bg-size-[220%_220%] p-5 text-white shadow-[0_12px_32px_rgba(225,29,72,0.34),inset_0_2px_0_rgba(255,255,255,0.3)] animate-[gradient_8s_ease_infinite] motion-reduce:animate-none sm:p-9">
        {/* Subtle brand ambient glows */}
        <div className="pointer-events-none absolute -top-20 -right-12 h-64 w-64 rounded-full bg-amber-300/30 blur-3xl animate-pulse motion-reduce:animate-none" />
        <div
          className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-fuchsia-400/25 blur-3xl animate-pulse motion-reduce:animate-none"
          style={{ animationDelay: "1.2s" }}
        />

        <div className="relative z-10 flex flex-col justify-between gap-5 sm:gap-7">
          <div className="flex items-center justify-between gap-6">
            <div className="max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] font-black tracking-wide text-white uppercase backdrop-blur-md sm:text-xs">
                  <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-200" />
                  Hard Mode Caught Up
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/40 bg-amber-400/20 px-3 py-1 text-[11px] font-extrabold text-amber-100 backdrop-blur-md sm:text-xs">
                  Parts IV–VI
                </span>
              </div>

              <h2 className="mt-4 text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl">
                Every Unlocked Hard Unit Conquered!
              </h2>
              <p className="mt-2 max-w-lg text-xs font-medium leading-relaxed text-white/90 sm:text-base">
                Complete your next milestone on the Standard Track to mirror and
                unlock more Hard Mode Spoons, or stay sharp in a live 3-minute
                AI voice session.
              </p>
            </div>

            {/* Floating Flame Crest (Desktop) */}
            <div
              aria-hidden="true"
              className="relative hidden h-36 w-36 shrink-0 items-center justify-center md:flex"
            >
              <span className="pointer-events-none absolute h-24 w-24 rounded-full bg-amber-300/35 animate-pulse-ring motion-reduce:animate-none" />
              <div className="relative flex h-30 w-30 flex-col items-center justify-center rounded-[2rem] border-2 border-b-[5px] border-amber-200/70 border-b-orange-800 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-xl animate-[float_4.5s_ease-in-out_infinite] motion-reduce:animate-none">
                <Flame className="h-12 w-12 fill-rose-600 text-rose-700 drop-shadow-xs" />
                <span className="mt-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-rose-700 uppercase">
                  IV – VI
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-white/25 pt-4 sm:pt-5">
            <div className="flex items-center gap-2 text-xs font-bold text-white/95">
              <Shield className="h-4 w-4 text-amber-200" />
              <span>Switch tracks anytime from your Learning Hub</span>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
              {graduationHref && (
                <Link href={graduationHref} className={GRADUATION_CTA}>
                  <GraduationCap className="h-4 w-4" />
                  <span>View Final Graduation</span>
                </Link>
              )}

              {onSwitchTrack && (
                <button
                  type="button"
                  onClick={() => onSwitchTrack("STANDARD")}
                  className={`${HERO_CTA_BASE} border-blue-900 text-blue-700 shadow-rose-950/25 hover:bg-sky-50`}
                >
                  <Shield className="h-4 w-4" />
                  <span>Back to Standard Track</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border-b-[6px] border-blue-950/40 bg-gradient-to-br from-sky-500 via-blue-600 to-violet-600 bg-size-[220%_220%] p-5 text-white shadow-[0_14px_34px_rgba(37,99,235,0.32),inset_0_2px_0_rgba(255,255,255,0.32)] animate-[gradient_8s_ease_infinite] motion-reduce:animate-none sm:p-9">
      {/* Subtle brand ambient glows (Secondary Emerald + Accent Amber) */}
      <div className="pointer-events-none absolute -top-20 -right-12 h-64 w-64 rounded-full bg-amber-300/30 blur-3xl animate-pulse motion-reduce:animate-none" />
      <div
        className="pointer-events-none absolute -bottom-24 left-8 h-64 w-64 rounded-full bg-emerald-300/30 blur-3xl animate-pulse motion-reduce:animate-none"
        style={{ animationDelay: "1.4s" }}
      />

      <div className="relative z-10 flex flex-col justify-between gap-5 sm:gap-7">
        <div className="flex items-center justify-between gap-6">
          <div className="max-w-xl">
            {/* Top Pills (Accent Amber + Secondary Emerald) */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-amber-400/25 px-3 py-1 text-[11px] font-black tracking-wide text-amber-100 uppercase backdrop-blur-md sm:text-xs">
                <Trophy className="h-3.5 w-3.5 text-amber-200" />
                Standard Course Complete
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/50 bg-emerald-400/25 px-3 py-1 text-[11px] font-extrabold text-emerald-50 backdrop-blur-md sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 text-emerald-200 animate-shine motion-reduce:animate-none" />
                100% Mastered
              </span>
            </div>

            {/* Clean Headline */}
            <h2 className="mt-4 text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl">
              You Mastered the Standard Track!
            </h2>

            <p className="mt-2 max-w-lg text-xs font-medium leading-relaxed text-white/90 sm:text-base">
              {hardModeUnlocked
                ? "Ready to push to intermediate & fluent speed? Step into Hard Mode to revisit every unit for Parts IV, V, and VI with faster native audio."
                : "Every foundational milestone is crowned. Keep sharpening your speaking fluency in live 3-minute AI voice sessions."}
            </p>

            {/* Brand-colored Achievement Chips */}
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-extrabold text-white backdrop-blur-md sm:text-xs">
                <Crown className="h-3.5 w-3.5 fill-amber-300 text-amber-200" />
                <span>
                  {totalMilestones}/{totalMilestones} Milestones
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/35 bg-emerald-400/20 px-3 py-1.5 text-[11px] font-extrabold text-emerald-50 backdrop-blur-md sm:text-xs">
                <Zap className="h-3.5 w-3.5 fill-emerald-200 text-emerald-200" />
                <span>{spoonsLabel} Spoons Done</span>
              </span>

              {hardModeUnlocked && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/40 bg-amber-400/20 px-3 py-1.5 text-[11px] font-extrabold text-amber-100 backdrop-blur-md sm:text-xs">
                  <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-200" />
                  <span>Parts IV–VI Unlocked</span>
                </span>
              )}
            </div>
          </div>

          {/* Floating 3D Accent Amber Trophy Crest (Desktop) */}
          <div
            aria-hidden="true"
            className="relative hidden h-36 w-36 shrink-0 items-center justify-center md:flex"
          >
            <span className="pointer-events-none absolute h-24 w-24 rounded-full bg-amber-200/40 animate-pulse-ring motion-reduce:animate-none" />

            <Sparkles className="pointer-events-none absolute -top-1 right-1 h-5 w-5 text-amber-200 animate-shine motion-reduce:animate-none" />
            <Sparkles
              className="pointer-events-none absolute bottom-1 -left-1 h-4 w-4 text-emerald-200 animate-shine motion-reduce:animate-none"
              style={{ animationDelay: "0.75s" }}
            />

            <div className="relative flex h-32 w-32 flex-col items-center justify-center rounded-[2rem] border-2 border-b-[6px] border-amber-100/90 border-b-orange-700 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_14px_28px_rgba(180,83,9,0.35),inset_0_2px_0_rgba(255,255,255,0.65)] animate-[float_4.5s_ease-in-out_infinite] motion-reduce:animate-none">
              <Crown className="mb-0.5 h-5 w-5 fill-white text-white drop-shadow-2xs" />
              <Trophy className="h-11 w-11 text-white drop-shadow-[0_3px_8px_rgba(180,83,9,0.45)]" />
              <span className="mt-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-orange-700 uppercase shadow-2xs">
                {totalMilestones} / {totalMilestones}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-white/25 pt-4 sm:pt-5">
          <div className="flex items-center gap-2 text-xs font-bold text-white/95">
            {hardModeUnlocked ? (
              <>
                <Flame className="h-4 w-4 fill-amber-300 text-amber-200" />
                <span>Next Challenge: Hard Mode Gauntlet (Parts IV–VI)</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 text-emerald-200" />
                <span>Daily 3-Min Live AI Speaking Practice</span>
              </>
            )}
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            {graduationHref && (
              <Link href={graduationHref} className={GRADUATION_CTA}>
                <GraduationCap className="h-4 w-4" />
                <span>View Final Graduation</span>
              </Link>
            )}

            {hardModeUnlocked && onSwitchTrack ? (
              <button
                type="button"
                onClick={() => onSwitchTrack("HARD")}
                className={`${HERO_CTA_BASE} border-purple-950 text-purple-700 shadow-purple-950/25 hover:bg-violet-50`}
              >
                <Flame className="h-4 w-4 fill-amber-400 text-rose-500" />
                <span>Enter Hard Mode</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <Link
                href="/conversation"
                className={`${HERO_CTA_BASE} border-emerald-900 text-teal-700 shadow-blue-950/25 hover:bg-emerald-50`}
              >
                <Mic className="h-4 w-4" />
                <span>Start 3-Min AI Chat</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}