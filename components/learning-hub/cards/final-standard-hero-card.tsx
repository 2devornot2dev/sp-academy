"use client";

import Link from "next/link";
import {
  ArrowRight,
  Crown,
  Flame,
  GraduationCap,
  Mic,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import {
  MAX_COURSE_MILESTONES,
  MAX_COURSE_SPOONS,
} from "@/lib/foundation/curriculum-limits";
import {
  GRADUATION_CTA,
  HERO_BUTTON,
  IMAGE_PANEL_MASK,
} from "./hero-card-shared";

type FinalStandardHeroCardProps = {
  hardModeUnlocked?: boolean;
  completedCount: number;
  totalMilestones?: number;
  finalGraduationId?: string | null;
  imageUrl?: string | null;
  onSwitchTrack?: (track: "STANDARD" | "HARD") => void;
};

export function FinalStandardHeroCard({
  hardModeUnlocked = false,
  completedCount,
  totalMilestones = MAX_COURSE_MILESTONES,
  finalGraduationId = null,
  imageUrl = null,
  onSwitchTrack,
}: FinalStandardHeroCardProps) {
  const spoonsLabel = completedCount || MAX_COURSE_SPOONS;
  const graduationHref = finalGraduationId
    ? `/foundation/graduation/${finalGraduationId}`
    : null;

  return (
    <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-blue-950/40 bg-gradient-to-b from-blue-600 via-blue-600 to-violet-600 text-white shadow-[0_14px_34px_rgba(37,99,235,0.32),inset_0_2px_0_rgba(255,255,255,0.32)] md:bg-gradient-to-br md:from-sky-500 md:via-blue-600 md:to-violet-600">
      {/* Ambient glows */}
      <div className="pointer-events-none absolute -top-20 -right-12 hidden h-64 w-64 rounded-full bg-amber-300/30 blur-3xl animate-pulse motion-reduce:animate-none md:block" />
      <div
        className="pointer-events-none absolute -bottom-24 left-8 hidden h-64 w-64 rounded-full bg-emerald-300/30 blur-3xl animate-pulse motion-reduce:animate-none md:block"
        style={{ animationDelay: "1.4s" }}
      />

      {/* Mobile clean top banner (when imageUrl is set) */}
      {imageUrl && (
        <div className="relative h-44 w-full overflow-hidden md:hidden">
          <img
            src={imageUrl}
            alt="Standard Course Complete"
            className="h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-blue-600 via-blue-600/40 to-transparent" />
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-slate-950/55 px-2.5 py-1 text-[10px] font-black tracking-wide text-amber-100 uppercase backdrop-blur-md">
            <Trophy className="h-3 w-3 text-amber-200" />
            Standard Course Complete
          </span>
        </div>
      )}

      {/* Desktop right-side masked artwork (when imageUrl is set) */}
      {imageUrl && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[60%] overflow-hidden md:block ${IMAGE_PANEL_MASK}`}
        >
          <img
            src={imageUrl}
            alt="Standard Course Complete"
            className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-blue-700/40 via-blue-700/15 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />
        </div>
      )}

      <div
        className={`relative z-10 flex flex-col justify-between gap-5 p-5 sm:gap-7 sm:p-9 ${
          imageUrl ? "pt-2 md:pt-9" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-6">
          <div className="max-w-xl">
            <div
              className={`${
                imageUrl ? "hidden md:flex" : "flex"
              } flex-wrap items-center gap-2`}
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-amber-400/25 px-3 py-1 text-[11px] font-black tracking-wide text-amber-100 uppercase backdrop-blur-md sm:text-xs">
                <Trophy className="h-3.5 w-3.5 text-amber-200" />
                Standard Course Complete
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/50 bg-emerald-400/25 px-3 py-1 text-[11px] font-extrabold text-emerald-50 backdrop-blur-md sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 text-emerald-200 animate-shine motion-reduce:animate-none" />
                100% Mastered
              </span>
            </div>

            <h2
              className={`${
                imageUrl ? "mt-1 md:mt-4" : "mt-4"
              } text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl`}
            >
              You Mastered the Standard Track!
            </h2>

            <p className="mt-2 max-w-lg text-xs font-medium leading-relaxed text-white/90 sm:text-base">
              {hardModeUnlocked
                ? "Ready to push to intermediate & fluent speed? Step into Hard Mode to revisit every unit for Parts IV, V, and VI with faster native audio."
                : "Every foundational milestone is crowned. Keep sharpening your speaking fluency in live 3-minute AI voice sessions."}
            </p>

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

          {/* Fallback Trophy Crest (shown only when imageUrl is not set) */}
          {!imageUrl && (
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
          )}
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
                className={`${HERO_BUTTON} border-purple-950 text-purple-700 shadow-purple-950/25 hover:bg-violet-50`}
              >
                <Flame className="h-4 w-4 fill-amber-400 text-rose-500" />
                <span>Enter Hard Mode</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <Link
                href="/conversation"
                className={`${HERO_BUTTON} border-emerald-900 text-teal-700 shadow-blue-950/25 hover:bg-emerald-50`}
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