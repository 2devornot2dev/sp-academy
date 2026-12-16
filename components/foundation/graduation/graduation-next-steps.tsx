// components/foundation/graduation/graduation-next-steps.tsx
"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Mic, Sparkles } from "lucide-react";
import type { GraduationData } from "@/lib/graduation/schemas";

interface GraduationNextStepsProps {
  gradData: GraduationData;
  isTrial: boolean;
  showVoiceCloneTeaser?: boolean;
  onLeavePage: () => void;
}

export function GraduationNextSteps({
  gradData,
  isTrial,
  showVoiceCloneTeaser = false,
  onLeavePage,
}: GraduationNextStepsProps) {
  return (
    <section className="mx-auto w-full max-w-4xl rounded-3xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white p-4 shadow-lg sm:p-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT (7 Cols): Use It Before You Lose It */}
        <div className="flex flex-col justify-between space-y-3 lg:col-span-7">
          <div>
            <h2 className="text-xs font-black tracking-tight text-slate-900 uppercase sm:text-sm">
              Use It Before You Lose It
            </h2>
            <p className="text-xs font-semibold text-slate-500">
              Lock in{" "}
              <span className="font-extrabold text-slate-700">
                {gradData.milestoneTheme}
              </span>{" "}
              right now:
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/books"
              onClick={onLeavePage}
              className="group flex flex-col justify-between rounded-2xl border-2 border-b-4 border-amber-200 border-b-amber-300 bg-gradient-to-b from-amber-50/80 to-orange-50/40 p-3.5 transition hover:-translate-y-0.5 hover:border-amber-400 active:translate-y-0.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 shadow-2xs">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <h3 className="text-xs font-black leading-tight text-slate-900 sm:text-sm">
                    Story Books
                  </h3>
                </div>
                <p className="mt-2 line-clamp-2 text-[11px] leading-snug font-semibold text-slate-600">
                  Spot your new phrases inside a real 5-min story.
                </p>
              </div>

              <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-black text-amber-800">
                <span>Read Now</span>
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              href="/conversation"
              onClick={onLeavePage}
              className="group flex flex-col justify-between rounded-2xl border-2 border-b-4 border-purple-200 border-b-purple-300 bg-gradient-to-b from-purple-50/80 to-indigo-50/40 p-3.5 transition hover:-translate-y-0.5 hover:border-purple-400 active:translate-y-0.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-purple-900 bg-gradient-to-b from-violet-500 to-purple-700 text-white shadow-2xs">
                    <Mic className="h-4 w-4" />
                  </div>
                  <h3 className="text-xs font-black leading-tight text-slate-900 sm:text-sm">
                    3-Min AI Chat
                  </h3>
                </div>
                <p className="mt-2 line-clamp-2 text-[11px] leading-snug font-semibold text-slate-600">
                  Live voice practice on {gradData.milestoneTheme}.
                </p>
              </div>

              <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-black text-purple-800">
                <span>Start Chat</span>
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>

          {showVoiceCloneTeaser && (
            <div className="rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/60 p-3">
              <p className="text-xs font-black text-indigo-900">
                Voice Cloning (Phase 0.5)
              </p>
            </div>
          )}
        </div>

        {/* RIGHT (5 Cols): Up Next Teaser + Main Continue CTA */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 lg:col-span-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-blue-700 uppercase">
              <Sparkles className="h-3 w-3" />
              Up Next
            </span>
            <p className="text-xs leading-relaxed font-bold text-slate-700 sm:text-sm">
              {gradData.nextMilestoneTeaser}
            </p>
          </div>

          <Link
            href="/learning-hub"
            onClick={onLeavePage}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-3.5 text-sm font-black text-white shadow-lg shadow-blue-500/20 transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
          >
            <span>
              {isTrial && gradData.milestoneIndex === 1
                ? "Unlock Milestone 2"
                : `Continue to Milestone ${gradData.milestoneIndex + 1}`}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}