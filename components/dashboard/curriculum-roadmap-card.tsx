// components/dashboard/curriculum-roadmap-card.tsx
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Crown,
  Flame,
  Lock,
  Map as MapIcon,
  Shield,
  Sparkles,
  Swords,
} from "lucide-react";
import type {
  CurriculumRoadmapData,
  RoadmapMilestoneItem,
} from "@/lib/curriculum/get-curriculum-roadmap";

const RIGHT_ART_MASK =
  "[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.45)_35%,black_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.45)_35%,black_100%)]";

function RomanStepPips({
  spoonsDone,
  isHard = false,
}: {
  spoonsDone: number;
  isHard?: boolean;
}) {
  const labels = isHard
    ? (["IV", "V", "VI"] as const)
    : (["I", "II", "III"] as const);
  return (
    <div className="mt-1 flex items-center gap-1">
      {labels.map((roman, idx) => {
        const done = idx < spoonsDone;
        return (
          <span
            key={roman}
            className={`inline-flex h-4 min-w-[20px] items-center justify-center rounded px-1 text-[9px] font-black ${
              done
                ? "bg-emerald-400 text-slate-950"
                : "bg-white/20 text-white/80"
            }`}
          >
            {roman}
          </span>
        );
      })}
    </div>
  );
}

function MilestoneVisualTile({
  item,
  track,
  isCurrentPivot = false,
}: {
  item: RoadmapMilestoneItem;
  track: "STANDARD" | "HARD";
  isCurrentPivot?: boolean;
}) {
  const isHard = track === "HARD";
  const st = isHard ? item.hardStatus : item.standardStatus;
  const spoons = isHard ? item.hardSpoonsDone : item.standardSpoonsDone;
  const imageUrl = isHard
    ? item.hardImageUrl || item.standardImageUrl
    : item.standardImageUrl;

  const isBossReady = st === "BOSS_READY";
  const isActive =
    st === "IN_PROGRESS" || (st === "UPCOMING" && isCurrentPivot);

  // 1. UPCOMING / LOCKED TILE
  if (st === "UPCOMING" && !isActive) {
    return (
      <div className="group relative overflow-hidden rounded-2xl border-2 border-dashed border-slate-300/90 bg-gradient-to-r from-slate-100/90 via-slate-50 to-indigo-50/40 px-3 py-2.5 transition hover:border-indigo-300/80 dark:border-zinc-700/80 dark:from-zinc-900 dark:via-zinc-950 dark:to-zinc-900 dark:hover:border-rose-500/40">
        <div className="relative z-10 flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-b-[3px] border-slate-200 border-b-slate-300 bg-white text-slate-400 shadow-2xs dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-500">
              <Lock className="h-3.5 w-3.5" />
            </span>

            <div className="min-w-0">
              <p className="truncate text-xs font-black text-slate-600 dark:text-zinc-300">
                {item.topic}
              </p>
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500">
                Milestone {item.index} • 3 Spoons
              </span>
            </div>
          </div>

          <span className="shrink-0 rounded-xl border border-slate-200/90 bg-white/90 px-2 py-1 text-[9px] font-black tracking-wider text-slate-500 uppercase shadow-2xs dark:border-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-400">
            Locked
          </span>
        </div>
      </div>
    );
  }

  // 2. COMPLETED (Crown), BOSS READY (Purple Swords), OR ACTIVE / IN PROGRESS
  const cardTheme = isBossReady
    ? "border-purple-400 border-b-purple-900 bg-gradient-to-r from-violet-600 via-purple-700 to-indigo-900 text-white shadow-md shadow-purple-500/20"
    : isActive
      ? isHard
        ? "border-rose-500 border-b-rose-900 bg-gradient-to-r from-rose-600 via-red-700 to-slate-900 text-white shadow-md shadow-rose-500/20"
        : "border-sky-400 border-b-blue-800 bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-700 text-white shadow-md shadow-blue-500/20"
      : isHard
        ? "border-rose-800/60 border-b-rose-950 bg-gradient-to-r from-rose-700 via-red-800 to-slate-900 text-white shadow-sm"
        : "border-blue-500/50 border-b-indigo-900 bg-gradient-to-r from-blue-600 via-indigo-700 to-slate-900 text-white shadow-sm";

  const scrimGradient = isBossReady
    ? "from-violet-600 via-purple-700/70 to-transparent"
    : isActive
      ? isHard
        ? "from-rose-700 via-red-800/65 to-transparent"
        : "from-sky-500 via-blue-600/65 to-transparent"
      : isHard
        ? "from-rose-700 via-red-800/70 to-transparent"
        : "from-blue-600 via-indigo-700/70 to-transparent";

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border-2 border-b-[4px] px-3 py-2.5 transition-all hover:-translate-y-0.5 ${cardTheme}`}
    >
      {imageUrl && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 w-[62%] overflow-hidden ${RIGHT_ART_MASK}`}
        >
          <img
            src={imageUrl}
            alt={item.topic}
            loading="lazy"
            className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
          />
          <div
            className={`absolute inset-0 bg-gradient-to-r ${scrimGradient}`}
          />
        </div>
      )}

      <div className="relative z-10 flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 text-xs font-black shadow-sm ${
              isBossReady
                ? "border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                : isActive
                  ? "border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                  : "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
            }`}
          >
            {isBossReady ? (
              <Swords className="h-4 w-4" />
            ) : isActive ? (
              <Sparkles className="h-4 w-4" />
            ) : (
              <Crown className="h-4 w-4 fill-amber-300 text-amber-200" />
            )}
          </span>

          <div className="min-w-0">
            <p className="truncate text-xs font-black leading-snug text-white drop-shadow-xs">
              {item.topic}
            </p>
            {isActive ? (
              <RomanStepPips spoonsDone={spoons} isHard={isHard} />
            ) : (
              <span className="mt-0.5 block text-[10px] font-extrabold text-white/75">
                Milestone {item.index} •{" "}
                {isBossReady
                  ? isHard
                    ? "Parts IV • V • VI Done"
                    : "Parts I • II • III Done"
                  : "Boss Crowned"}
              </span>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 rounded-xl px-2 py-0.5 text-[9px] font-black tracking-wider uppercase shadow-sm backdrop-blur-md ${
            isBossReady
              ? "border border-amber-300/80 bg-amber-300 text-slate-950"
              : isActive
                ? "border border-white/30 bg-white/20 text-white"
                : "border border-emerald-400/40 bg-emerald-500/90 text-white"
          }`}
        >
          {isBossReady
            ? "Boss Ready"
            : isActive
              ? spoons > 0
                ? `${spoons}/3 Spoons`
                : "Active"
              : "Done ✓"}
        </span>
      </div>
    </div>
  );
}

export function CurriculumRoadmapCard({
  roadmap,
  variant = "sidebar",
}: {
  roadmap?: CurriculumRoadmapData | null;
  variant?: "sidebar" | "full";
}) {
  const [track, setTrack] = useState<"STANDARD" | "HARD">("STANDARD");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "COMPLETED" | "UPCOMING"
  >("ALL");

  const items = roadmap?.items ?? [];
  const total = roadmap?.totalMilestones ?? items.length;
  const completedCount =
    track === "HARD"
      ? (roadmap?.hardCompletedCount ?? 0)
      : (roadmap?.standardCompletedCount ?? 0);
  const allCrowned = total > 0 && completedCount >= total;
  const pct =
    total > 0 ? Math.min(100, Math.round((completedCount / total) * 100)) : 0;

  const currentPivotIdx = useMemo(() => {
    if (!items.length) return 0;
    const getSt = (i: RoadmapMilestoneItem) =>
      track === "HARD" ? i.hardStatus : i.standardStatus;
    const activeIdx = items.findIndex(
      (i) => getSt(i) === "BOSS_READY" || getSt(i) === "IN_PROGRESS",
    );
    const firstUpcomingIdx = items.findIndex((i) => getSt(i) === "UPCOMING");
    return activeIdx !== -1
      ? activeIdx
      : firstUpcomingIdx !== -1
        ? firstUpcomingIdx
        : Math.max(0, items.length - 1);
  }, [items, track]);

  const currentMilestoneNum = Math.min(total, currentPivotIdx + 1);
  const currentItemId = !allCrowned ? items[currentPivotIdx]?.id : null;
  const progressLabel = allCrowned
    ? `All ${total} milestones crowned`
    : `Milestone ${currentMilestoneNum} of ${total}`;

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      const st = track === "HARD" ? item.hardStatus : item.standardStatus;
      if (statusFilter === "COMPLETED") return st === "COMPLETED";
      if (statusFilter === "UPCOMING") return st !== "COMPLETED";
      return true;
    });
  }, [items, track, statusFilter]);

  if (!roadmap || items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <MapIcon className="h-8 w-8 text-slate-300 dark:text-zinc-600" />
        <p className="mt-2 text-xs font-bold text-slate-500 dark:text-zinc-400">
          Your course milestones will appear here once your curriculum loads.
        </p>
      </div>
    );
  }

  if (variant === "sidebar") {
    return (
      <div id="milestones" className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="shrink-0 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-slate-700 dark:text-zinc-200">
              {progressLabel}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                track === "HARD"
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                  : "bg-sky-100 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300"
              }`}
            >
              {pct}%
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                track === "HARD"
                  ? "bg-gradient-to-r from-rose-500 to-amber-400"
                  : "bg-gradient-to-r from-sky-400 to-emerald-500"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5 dark:bg-zinc-950">
              <button
                type="button"
                onClick={() => setTrack("STANDARD")}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black transition ${
                  track === "STANDARD"
                    ? "bg-white text-blue-700 shadow-2xs dark:bg-zinc-800 dark:text-sky-300"
                    : "text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                <Shield className="h-3 w-3" />
                <span>Standard</span>
              </button>
              <button
                type="button"
                onClick={() => setTrack("HARD")}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black transition ${
                  track === "HARD"
                    ? "bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-2xs"
                    : "text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                <Flame className="h-3 w-3" />
                <span>Hard</span>
              </button>
            </div>

            <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5 dark:bg-zinc-950">
              {(
                [
                  { id: "ALL", label: "All" },
                  { id: "COMPLETED", label: "Done" },
                  { id: "UPCOMING", label: "Left" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-black transition ${
                    statusFilter === f.id
                      ? "bg-white text-slate-900 shadow-2xs dark:bg-zinc-800 dark:text-white"
                      : "text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:[&::-webkit-scrollbar-thumb]:bg-zinc-700">
          {visibleItems.length === 0 ? (
            <div className="py-10 text-center text-xs font-bold text-slate-400 dark:text-zinc-500">
              No milestones in this filter yet.
            </div>
          ) : (
            visibleItems.map((item) => (
              <MilestoneVisualTile
                key={item.id}
                item={item}
                track={track}
                isCurrentPivot={item.id === currentItemId}
              />
            ))
          )}
        </div>

        <div className="shrink-0 border-t border-slate-100 pt-2.5 dark:border-zinc-800">
          <Link
            href="/learning-hub"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border-b-[3px] border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 py-2 text-xs font-black text-white shadow-2xs transition hover:brightness-105 active:translate-y-0.5 active:border-b-0 dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
          >
            <span>Open Learning Hub</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section
      id="milestones"
      className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-sm dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:p-6 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-sm dark:border-rose-950 dark:from-rose-500 dark:to-red-700">
            <MapIcon className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-slate-900 sm:text-lg dark:text-zinc-100">
                Course Milestones
              </h2>
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-black text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
                {progressLabel} ({pct}%)
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Every topic in your curriculum — see what you&apos;ve mastered and
              what comes next.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
        {visibleItems.map((item) => (
          <MilestoneVisualTile
            key={item.id}
            item={item}
            track={track}
            isCurrentPivot={item.id === currentItemId}
          />
        ))}
      </div>
    </section>
  );
}