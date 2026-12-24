// components/learning-hub/ladder/vocab-ladder-hub-card.tsx
"use client";

import Link from "next/link";
import { ArrowRight, Check, Lock, Sparkles, TrendingUp } from "lucide-react";
import type { LadderOverviewData } from "@/app/actions/ladder-actions";

export function VocabLadderHubCard({
  ladder,
}: {
  ladder: LadderOverviewData | null;
}) {
  if (!ladder) return null;

  const unlockPct = Math.min(
    100,
    Math.round((ladder.completedSpoonsCount / ladder.unlockThreshold) * 100),
  );

  // Locked State (Spoons 1–14)
  if (!ladder.isUnlocked) {
    return (
      <div className="flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white p-4 shadow-sm sm:p-5 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-amber-700 bg-gradient-to-b from-amber-400 to-orange-500 text-white shadow-2xs">
              <TrendingUp className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-xs font-black tracking-wider text-slate-900 uppercase dark:text-zinc-100">
                Vocab Ladder
              </h3>
              <p className="text-[11px] font-bold text-slate-400 dark:text-zinc-500">
                Unlocks at Spoon {ladder.unlockThreshold}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-black text-slate-500 dark:bg-zinc-800 dark:text-zinc-400">
            <Lock className="h-3 w-3" /> {ladder.completedSpoonsCount}/
            {ladder.unlockThreshold}
          </span>
        </div>

        <div className="my-3 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-3.5 dark:border-zinc-700 dark:bg-zinc-950/60">
          <p className="text-xs font-black text-slate-900 dark:text-zinc-100">
            Colors, Opposites &amp; Verbs
          </p>
          <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-slate-500 dark:text-zinc-400">
            Finish{" "}
            <strong className="text-slate-700 dark:text-zinc-200">
              {Math.max(0, ladder.unlockThreshold - ladder.completedSpoonsCount)}{" "}
              more Spoons
            </strong>{" "}
            to unlock 10 quick Vocab Packs.
          </p>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-500"
              style={{ width: `${Math.max(6, unlockPct)}%` }}
            />
          </div>
        </div>

        <Link
          href="/learning-hub/ladder"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-slate-50 py-2 text-xs font-black text-slate-700 transition hover:border-slate-300 hover:bg-white hover:text-slate-900 active:translate-y-0.5 active:border-b-0 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-700 dark:hover:text-white"
        >
          <span>Preview Vocab Ladder</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  // Unlocked State (Spoon 15+): Calm, slim single-pack card
  const activeRung = ladder.activeRung;
  const currentPack =
    activeRung ??
    ladder.rungs.find((r) => r.status === "ACTIVE") ??
    ladder.rungs[ladder.rungs.length - 1] ??
    null;

  const isDone = currentPack?.status === "COMPLETED";
  const isActive = currentPack?.status === "ACTIVE";
  const totalPacks = ladder.totalCount || 10;

  return (
    <div className="flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white p-4 shadow-sm sm:p-5 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-amber-700 bg-gradient-to-b from-amber-400 to-orange-500 text-white shadow-2xs">
            <TrendingUp className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-xs font-black tracking-wider text-slate-900 uppercase dark:text-zinc-100">
              Vocab Ladder
            </h3>
            <p className="text-[11px] font-bold text-slate-400 dark:text-zinc-500">
              {ladder.completedCount} of {totalPacks} packs done
            </p>
          </div>
        </div>

        <Link
          href="/learning-hub/ladder"
          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-black text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 dark:hover:text-white"
        >
          All {totalPacks} →
        </Link>
      </div>

      {/* Single Current Pack Preview */}
      <div className="my-3">
        {!currentPack ? (
          <p className="py-2 text-center text-xs font-bold text-slate-400 dark:text-zinc-500">
            No vocab packs published yet.
          </p>
        ) : (
          <div
            className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 ${
              isActive
                ? "border-sky-200/90 bg-sky-50/50 dark:border-sky-500/30 dark:bg-sky-500/10"
                : isDone
                  ? "border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10"
                  : "border-slate-200/80 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-950/60"
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-black ${
                  isDone
                    ? "border-b-2 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                    : "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                }`}
              >
                {isDone ? (
                  <Check className="h-4 w-4 stroke-[3.5]" />
                ) : (
                  <span>{currentPack.icon}</span>
                )}
              </span>
              <div className="min-w-0">
                <span className="block text-[9px] font-black tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                  Pack {currentPack.rungOrder}
                </span>
                <span className="block truncate text-xs font-black text-slate-900 dark:text-zinc-100">
                  {currentPack.title}
                </span>
              </div>
            </div>

            {isActive ? (
              <span className="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-[9px] font-black text-sky-700 uppercase dark:bg-sky-500/20 dark:text-sky-300">
                Active
              </span>
            ) : isDone ? (
              <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black text-emerald-700 uppercase dark:bg-emerald-500/20 dark:text-emerald-300">
                Done
              </span>
            ) : null}
          </div>
        )}
      </div>

      {activeRung ? (
        <Link
          href={`/learning-hub/ladder/${activeRung.slug}`}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-slate-50 py-2 text-xs font-black text-slate-700 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-900 active:translate-y-0.5 active:border-b-0 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-amber-500/50 dark:hover:bg-amber-500/10 dark:hover:text-amber-300"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span className="truncate">
            {activeRung.status === "COMPLETED"
              ? "View All Packs"
              : `Start ${activeRung.title}`}
          </span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </Link>
      ) : (
        <Link
          href="/learning-hub/ladder"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-slate-50 py-2 text-xs font-black text-slate-700 transition hover:border-slate-300 hover:bg-white hover:text-slate-900 active:translate-y-0.5 active:border-b-0 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-700 dark:hover:text-white"
        >
          <span>Open Vocab Ladder</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}