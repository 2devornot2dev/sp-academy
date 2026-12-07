// components/learning-hub/milestones-slim-card.tsx
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  Flame,
  Lock,
  Map as MapIcon,
  X,
} from "lucide-react";
import type {
  CurriculumRoadmapData,
  RoadmapMilestoneItem,
} from "@/lib/curriculum/get-curriculum-roadmap";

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

  const pct = total > 0 ? Math.min(100, Math.round((completedCount / total) * 100)) : 0;

  const getStatus = (item: RoadmapMilestoneItem) =>
    isHardView ? item.hardStatus : item.standardStatus;
  const getSpoonsDone = (item: RoadmapMilestoneItem) =>
    isHardView ? item.hardSpoonsDone : item.standardSpoonsDone;

  // Show a slim 4-item window: last completed -> current active -> next 2 upcoming
  const previewWindow = useMemo(() => {
    if (!items.length) return [];
    const activeIdx = items.findIndex((i) => getStatus(i) === "IN_PROGRESS");
    const firstUpcomingIdx = items.findIndex((i) => getStatus(i) === "UPCOMING");
    const pivot =
      activeIdx !== -1
        ? activeIdx
        : firstUpcomingIdx !== -1
          ? firstUpcomingIdx
          : Math.max(0, items.length - 1);

    const start = Math.max(0, Math.min(pivot - 1, items.length - 4));
    return items.slice(start, start + 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, isHardView]);

  if (!roadmap || items.length === 0) return null;

  return (
    <>
      <div
        className={`rounded-3xl border-2 border-b-[5px] p-4 shadow-sm transition-colors sm:p-5 ${
          isHardView
            ? "border-rose-500/35 border-b-rose-950 bg-slate-950 text-white"
            : "border-slate-200/90 border-b-slate-300 bg-white text-slate-900"
        }`}
      >
        {/* Header */}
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
                  isHardView ? "text-rose-200" : "text-slate-900"
                }`}
              >
                {isHardView ? "Hard Mode Milestones" : "Course Milestones"}
              </h3>
              <p className="text-[11px] font-bold text-slate-400">
                {completedCount} of {total} topics completed
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
              isHardView
                ? "bg-rose-500/20 text-rose-300"
                : "bg-sky-50 text-blue-700"
            }`}
          >
            {pct}%
          </span>
        </div>

        {/* Slim Progress Bar */}
        <div
          className={`mt-3 h-2 w-full overflow-hidden rounded-full ${
            isHardView ? "bg-slate-800" : "bg-slate-100"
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

        {/* Compact 4-Row Topic Window (Last Done -> Current -> Next Up) */}
        <div className="mt-3 space-y-1.5">
          {previewWindow.map((item) => {
            const st = getStatus(item);
            const spoons = getSpoonsDone(item);
            const isDone = st === "COMPLETED";
            const isActive = st === "IN_PROGRESS";

            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs ${
                  isActive
                    ? isHardView
                      ? "border border-rose-500/40 bg-rose-950/50 font-black text-white"
                      : "border border-sky-200 bg-sky-50/90 font-black text-slate-950"
                    : isDone
                      ? isHardView
                        ? "bg-slate-900/70 font-bold text-slate-300"
                        : "bg-slate-50 font-bold text-slate-600"
                      : isHardView
                        ? "bg-slate-900/40 font-semibold text-slate-500"
                        : "bg-slate-50/50 font-semibold text-slate-400"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-lg text-[10px] font-black ${
                      isDone
                        ? "bg-emerald-500 text-white"
                        : isActive
                          ? isHardView
                            ? "bg-rose-500 text-white"
                            : "bg-blue-600 text-white"
                          : isHardView
                            ? "bg-slate-800 text-slate-500"
                            : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {isDone ? (
                      <Check className="h-3 w-3 stroke-[3.5]" />
                    ) : isActive ? (
                      item.index
                    ) : (
                      <Lock className="h-2.5 w-2.5" />
                    )}
                  </span>
                  <span className="truncate">{item.topic}</span>
                </div>

                <span
                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase ${
                    isDone
                      ? "bg-emerald-500/15 text-emerald-600"
                      : isActive
                        ? isHardView
                          ? "bg-amber-400 text-slate-950"
                          : "bg-blue-600 text-white"
                        : isHardView
                          ? "bg-slate-800 text-slate-500"
                          : "bg-slate-200/70 text-slate-500"
                  }`}
                >
                  {isDone ? "Done" : isActive ? `${spoons}/3` : item.level}
                </span>
              </div>
            );
          })}
        </div>

        {/* Footer: Open Full List Modal + Dashboard Link */}
        <div className="mt-3 flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl border-2 border-b-[3px] py-2 text-xs font-black transition active:translate-y-0.5 active:border-b-0 ${
              isHardView
                ? "border-white/15 bg-slate-900 text-white hover:bg-slate-800"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:bg-white hover:text-blue-600"
            }`}
          >
            <span>View All {total} Milestones</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <Link
            href="/dashboard#milestones"
            className="hidden rounded-xl px-2.5 py-2 text-[11px] font-extrabold text-slate-400 hover:text-blue-600 sm:inline-block"
          >
            Dashboard
          </Link>
        </div>
      </div>

      {/* FULL MILESTONES MODAL */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {isHardView ? "Hard Mode Roadmap" : "Full Course Milestones"}
                </h3>
                <p className="text-xs font-bold text-slate-400">
                  {completedCount} of {total} milestones completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 overflow-y-auto px-5 py-2">
              {items.map((item) => {
                const st = getStatus(item);
                const spoons = getSpoonsDone(item);
                const isDone = st === "COMPLETED";
                const isActive = st === "IN_PROGRESS";

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                          isDone
                            ? "bg-emerald-500 text-white"
                            : isActive
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                        ) : (
                          item.index
                        )}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-black ${
                            isDone || isActive
                              ? "text-slate-900"
                              : "text-slate-500"
                          }`}
                        >
                          {item.topic}
                        </p>
                        {item.canDo && (
                          <p className="truncate text-[11px] font-medium text-slate-400">
                            {item.canDo}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-black text-slate-500 uppercase">
                        {item.level}
                      </span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${
                          isDone
                            ? "bg-emerald-100 text-emerald-700"
                            : isActive
                              ? "bg-sky-100 text-blue-700"
                              : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {isDone
                          ? "Done ✓"
                          : isActive
                            ? `Active (${spoons}/3)`
                            : "Upcoming"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}