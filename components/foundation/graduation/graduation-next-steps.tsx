// components/foundation/graduation/graduation-next-steps.tsx
"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Flame, Mic, Sparkles, Trophy } from "lucide-react";
import type { GraduationData } from "@/lib/graduation/schemas";
import { MAX_COURSE_MILESTONES } from "@/lib/foundation/curriculum-limits";

interface GraduationNextStepsProps {
  gradData: GraduationData;
  isTrial: boolean;
  onLeavePage: () => void;
}

export function GraduationNextSteps({
  gradData,
  isTrial,
  onLeavePage,
}: GraduationNextStepsProps) {
  const isFinalMilestone = gradData.milestoneIndex >= MAX_COURSE_MILESTONES;

  const ctaLabel = isFinalMilestone
    ? "Back to Learning Hub"
    : isTrial && gradData.milestoneIndex === 1
      ? "Unlock M2"
      : `Continue to Milestone ${gradData.milestoneIndex + 1}`;

  const upNextText = isFinalMilestone
    ? `All ${MAX_COURSE_MILESTONES} Standard Milestones mastered — Hard Mode awaits!`
    : gradData.nextMilestoneTeaser;

  return (
    <section className="shrink-0 rounded-2xl sm:rounded-3xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white p-3 shadow-lg sm:p-4">
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-center md:gap-3">
        {/* Story Books Shortcut (3 cols) */}
        <Link
          href="/books"
          onClick={onLeavePage}
          className="group flex items-center justify-between gap-2.5 rounded-2xl border-2 border-b-4 border-amber-200 border-b-amber-300 bg-gradient-to-b from-amber-50/80 to-orange-50/40 px-3.5 py-2.5 transition hover:-translate-y-0.5 hover:border-amber-400 md:col-span-3"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-xs font-black text-slate-900">
                Story Books
              </h3>
              <p className="truncate text-[10px] font-semibold text-slate-500">
                5-min story
              </p>
            </div>
          </div>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-amber-700 transition-transform group-hover:translate-x-0.5" />
        </Link>

        {/* 3-Min AI Chat Shortcut (3 cols) */}
        <Link
          href="/conversation"
          onClick={onLeavePage}
          className="group flex items-center justify-between gap-2.5 rounded-2xl border-2 border-b-4 border-purple-200 border-b-purple-300 bg-gradient-to-b from-purple-50/80 to-indigo-50/40 px-3.5 py-2.5 transition hover:-translate-y-0.5 hover:border-purple-400 md:col-span-3"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-purple-900 bg-gradient-to-b from-violet-500 to-purple-700 text-white">
              <Mic className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-xs font-black text-slate-900">
                3-Min AI Chat
              </h3>
              <p className="truncate text-[10px] font-semibold text-slate-500">
                Live practice
              </p>
            </div>
          </div>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-purple-700 transition-transform group-hover:translate-x-0.5" />
        </Link>

        {/* Primary Continue / Course Complete CTA (6 cols) */}
        <div
          className={`flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-2xl px-3.5 py-2 ring-1 md:col-span-6 ${
            isFinalMilestone
              ? "bg-emerald-50/70 ring-emerald-200/90"
              : "bg-slate-50 ring-slate-200/80"
          }`}
        >
          <div className="min-w-0 flex-1">
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-black tracking-wider uppercase ${
                isFinalMilestone ? "text-emerald-700" : "text-blue-700"
              }`}
            >
              {isFinalMilestone ? (
                <>
                  <Trophy className="h-3 w-3 text-amber-500" />
                  <span>Course Complete</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3" />
                  <span>Up Next</span>
                </>
              )}
            </span>
            <p className="line-clamp-2 text-[11px] font-bold leading-snug text-slate-600">
              {upNextText}
            </p>
          </div>

          <Link
            href="/learning-hub"
            onClick={onLeavePage}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border-b-4 px-5 py-2.5 text-xs sm:text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 ${
              isFinalMilestone
                ? "border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 shadow-emerald-500/20"
                : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 shadow-blue-500/20"
            }`}
          >
            {isFinalMilestone && (
              <Flame className="h-4 w-4 fill-amber-300 text-amber-200" />
            )}
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}