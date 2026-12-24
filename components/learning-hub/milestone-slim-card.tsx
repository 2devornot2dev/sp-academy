// components/learning-hub/milestone-slim-card.tsx
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Crown,
  Flame,
  Lock,
  Map as MapIcon,
  Sparkles,
  Swords,
  X,
} from "lucide-react";
import type {
  CurriculumRoadmapData,
  RoadmapMilestoneItem,
} from "@/lib/curriculum/get-curriculum-roadmap";

const RIGHT_ART_MASK =
  "[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.45)_35%,black_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.45)_35%,black_100%)]";

export function MilestonesSlimCard({
  roadmap,
  isHardView = false,
}: {
  roadmap: CurriculumRoadmapData | null;
  isHardView?: boolean;
}) {
  const [modalOpen, setModalOpen] = useState(false);

  const items = roadmap?.items ?? [];
  const total = roadmap?.totalMilestones ?? items.length;
  const completedCount = isHardView
    ? (roadmap?.hardCompletedCount ?? 0)
    : (roadmap?.standardCompletedCount ?? 0);

  const allCrowned = total > 0 && completedCount >= total;

  const pct =
    total > 0 ? Math.min(100, Math.round((completedCount / total) * 100)) : 0;

  const getStatus = (item: RoadmapMilestoneItem) =>
    isHardView ? item.hardStatus : item.standardStatus;
  const getSpoonsDone = (item: RoadmapMilestoneItem) =>
    isHardView ? item.hardSpoonsDone : item.standardSpoonsDone;
  const getImageUrl = (item: RoadmapMilestoneItem) =>
    isHardView
      ? item.hardImageUrl || item.standardImageUrl
      : item.standardImageUrl;

  const { pivot, previewWindow } = useMemo(() => {
    if (!items.length) {
      return { pivot: 0, previewWindow: [] as RoadmapMilestoneItem[] };
    }
    const activeIdx = items.findIndex(
      (i) => getStatus(i) === "BOSS_READY" || getStatus(i) === "IN_PROGRESS",
    );
    const firstUpcomingIdx = items.findIndex((i) => getStatus(i) === "UPCOMING");
    const resolvedPivot =
      activeIdx !== -1
        ? activeIdx
        : firstUpcomingIdx !== -1
          ? firstUpcomingIdx
          : Math.max(0, items.length - 1);

    const start = Math.max(0, Math.min(resolvedPivot - 1, items.length - 4));
    return {
      pivot: resolvedPivot,
      previewWindow: items.slice(start, start + 4),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, isHardView]);

  if (!roadmap || items.length === 0) return null;

  const currentMilestoneNum = Math.min(total, pivot + 1);
  const currentItemId = !allCrowned ? items[pivot]?.id : null;
  const subtitleText = allCrowned
    ? `All ${total} milestones crowned`
    : `Milestone ${currentMilestoneNum} of ${total}`;

  const renderTile = (item: RoadmapMilestoneItem) => {
    const st = getStatus(item);
    const spoons = getSpoonsDone(item);
    const imgUrl = getImageUrl(item);
    const isCurrentPivot = item.id === currentItemId;
    const isBossReady = st === "BOSS_READY";
    const isActive =
      st === "IN_PROGRESS" || (st === "UPCOMING" && isCurrentPivot);

    if (st === "UPCOMING" && !isActive) {
      return (
        <div
          key={item.id}
          className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-dashed px-2.5 py-2 text-xs ${
            isHardView
              ? "border-zinc-800 bg-zinc-950/60 text-zinc-500"
              : "border-slate-300/80 bg-gradient-to-r from-slate-100/80 via-slate-50 to-indigo-50/40 text-slate-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:bg-none dark:text-zinc-500"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
                isHardView
                  ? "border-zinc-800 bg-zinc-900 text-zinc-500"
                  : "border-slate-200 bg-white text-slate-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500"
              }`}
            >
              <Lock className="h-3 w-3" />
            </span>
            <span className="truncate font-extrabold">{item.topic}</span>
          </div>
          <span
            className={`shrink-0 rounded-lg px-1.5 py-0.5 text-[9px] font-black uppercase ${
              isHardView
                ? "bg-zinc-800 text-zinc-500"
                : "bg-white text-slate-400 ring-1 ring-slate-200 dark:bg-zinc-800 dark:text-zinc-500 dark:ring-zinc-700"
            }`}
          >
            Locked
          </span>
        </div>
      );
    }

    const tileBg = isBossReady
      ? "border-purple-400 border-b-purple-900 bg-gradient-to-r from-violet-600 via-purple-700 to-indigo-900"
      : isActive
        ? isHardView
          ? "border-rose-500 border-b-rose-900 bg-gradient-to-r from-rose-600 via-red-700 to-zinc-950"
          : "border-sky-400 border-b-blue-800 bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-700"
        : isHardView
          ? "border-rose-800/60 border-b-rose-950 bg-gradient-to-r from-rose-700 via-red-800 to-zinc-950"
          : "border-blue-500/50 border-b-indigo-900 bg-gradient-to-r from-blue-600 via-indigo-700 to-slate-900";

    const scrimGradient = isBossReady
      ? "from-violet-600 via-purple-700/70 to-transparent"
      : isHardView
        ? "from-rose-700 via-red-800/70 to-transparent"
        : isActive
          ? "from-sky-500 via-blue-600/65 to-transparent"
          : "from-blue-600 via-indigo-700/70 to-transparent";

    return (
      <div
        key={item.id}
        className={`relative overflow-hidden rounded-2xl border-2 border-b-[3px] px-2.5 py-2 text-xs text-white shadow-xs ${tileBg}`}
      >
        {imgUrl && (
          <div
            className={`pointer-events-none absolute inset-y-0 right-0 w-[58%] overflow-hidden ${RIGHT_ART_MASK}`}
          >
            <img
              src={imgUrl}
              alt={item.topic}
              loading="lazy"
              className="h-full w-full object-cover opacity-85"
            />
            <div
              className={`absolute inset-0 bg-gradient-to-r ${scrimGradient}`}
            />
          </div>
        )}

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-black shadow-2xs ${
                isBossReady || isActive
                  ? "bg-amber-300 text-slate-950"
                  : "bg-emerald-500 text-white"
              }`}
            >
              {isBossReady ? (
                <Swords className="h-3 w-3" />
              ) : isActive ? (
                <Sparkles className="h-3 w-3" />
              ) : (
                <Crown className="h-3 w-3 fill-amber-200 text-amber-200" />
              )}
            </span>
            <span className="truncate font-black drop-shadow-xs">
              {item.topic}
            </span>
          </div>

          <span
            className={`shrink-0 rounded-lg px-1.5 py-0.5 text-[9px] font-black uppercase ${
              isBossReady
                ? "bg-amber-300 text-slate-950"
                : isActive
                  ? "bg-white/20 text-white"
                  : "bg-emerald-500/90 text-white"
            }`}
          >
            {isBossReady
              ? "Boss Ready"
              : isActive
                ? spoons > 0
                  ? `${spoons}/3`
                  : "Active"
                : "Done"}
          </span>
        </div>
      </div>
    );
  };

  return (
    <>
      <div
        className={`rounded-3xl border-2 border-b-[5px] p-4 shadow-sm transition-colors sm:p-5 ${
          isHardView
            ? "border-zinc-800 border-b-zinc-950 bg-zinc-900 text-zinc-100"
            : "border-slate-200/90 border-b-slate-300 bg-white text-slate-900 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-zinc-100"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 text-white shadow-2xs ${
                isHardView
                  ? "border-rose-900 bg-gradient-to-b from-rose-500 to-red-700"
                  : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600"
              }`}
            >
              {isHardView ? (
                <Flame className="h-4 w-4 fill-amber-300 text-amber-300" />
              ) : (
                <MapIcon className="h-4 w-4" />
              )}
            </span>
            <div>
              <h3
                className={`text-xs font-black tracking-wider uppercase ${
                  isHardView
                    ? "text-zinc-100"
                    : "text-slate-900 dark:text-zinc-100"
                }`}
              >
                {isHardView ? "Hard Mode Milestones" : "Course Milestones"}
              </h3>
              <p className="text-[11px] font-bold text-slate-400 dark:text-zinc-500">
                {subtitleText}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
              isHardView
                ? "bg-zinc-800 text-zinc-300"
                : "bg-sky-50 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300"
            }`}
          >
            {pct}%
          </span>
        </div>

        <div
          className={`mt-3 h-2 w-full overflow-hidden rounded-full ${
            isHardView ? "bg-zinc-800" : "bg-slate-100 dark:bg-zinc-800"
          }`}
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isHardView
                ? "bg-gradient-to-r from-rose-500 to-amber-400"
                : "bg-gradient-to-r from-sky-400 to-emerald-500"
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-3 space-y-2">{previewWindow.map(renderTile)}</div>

        <div className="mt-3 flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl border-2 border-b-[3px] py-2 text-xs font-black transition active:translate-y-0.5 active:border-b-0 ${
              isHardView
                ? "border-zinc-700 border-b-zinc-950 bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:bg-white hover:text-blue-600 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-700"
            }`}
          >
            <span>View All {total} Milestones</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <Link
            href="/dashboard#milestones"
            className="hidden rounded-xl px-2.5 py-2 text-[11px] font-extrabold text-slate-400 hover:text-blue-600 sm:inline-block dark:text-zinc-500 dark:hover:text-rose-400"
          >
            Dashboard
          </Link>
        </div>
      </div>

      {/* FULL ILLUSTRATED MILESTONES MODAL */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs dark:bg-black/75"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
                  {isHardView ? "Hard Mode Roadmap" : "Full Course Milestones"}
                </h3>
                <p className="text-xs font-bold text-slate-400 dark:text-zinc-500">
                  {subtitleText}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 overflow-y-auto p-4">
              {items.map(renderTile)}
            </div>
          </div>
        </div>
      )}
    </>
  );
}