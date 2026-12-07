// components/dashboard/curriculum-roadmap-card.tsx
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Flame,
  Lock,
  Map as MapIcon,
  Shield,
} from "lucide-react";
import type { CurriculumRoadmapData } from "@/lib/curriculum/get-curriculum-roadmap";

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
  const pct =
    total > 0 ? Math.min(100, Math.round((completedCount / total) * 100)) : 0;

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
        <MapIcon className="h-8 w-8 text-slate-300" />
        <p className="mt-2 text-xs font-bold text-slate-500">
          Your course milestones will appear here once your curriculum loads.
        </p>
      </div>
    );
  }

  // Compact scrollable sidebar list (fits inside NewDashboardPage's right column)
  if (variant === "sidebar") {
    return (
      <div id="milestones" className="flex min-h-0 flex-1 flex-col gap-3">
        {/* Progress Summary + Controls */}
        <div className="shrink-0 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-slate-700">
              {completedCount} of {total} topics done
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                track === "HARD"
                  ? "bg-rose-100 text-rose-700"
                  : "bg-sky-100 text-blue-700"
              }`}
            >
              {pct}%
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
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
            <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setTrack("STANDARD")}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black transition ${
                  track === "STANDARD"
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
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
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Flame className="h-3 w-3" />
                <span>Hard</span>
              </button>
            </div>

            <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5">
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
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Vertical Milestones List */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200">
          {visibleItems.length === 0 ? (
            <div className="py-10 text-center text-xs font-bold text-slate-400">
              No milestones in this filter yet.
            </div>
          ) : (
            visibleItems.map((item) => {
              const st =
                track === "HARD" ? item.hardStatus : item.standardStatus;
              const spoons =
                track === "HARD"
                  ? item.hardSpoonsDone
                  : item.standardSpoonsDone;
              const isDone = st === "COMPLETED";
              const isActive = st === "IN_PROGRESS";

              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl border-2 border-b-[3px] px-3 py-2.5 transition ${
                    isActive
                      ? track === "HARD"
                        ? "border-rose-400 bg-rose-50/70"
                        : "border-blue-500 bg-sky-50/80"
                      : isDone
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-slate-200/80 bg-slate-50/60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-[11px] font-black ${
                        isDone
                          ? "bg-emerald-500 text-white"
                          : isActive
                            ? track === "HARD"
                              ? "bg-rose-600 text-white"
                              : "bg-blue-600 text-white"
                            : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                      ) : isActive ? (
                        item.index
                      ) : (
                        <Lock className="h-3 w-3" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <p
                        className={`text-xs font-black leading-snug ${
                          isDone || isActive
                            ? "text-slate-900"
                            : "text-slate-500"
                        }`}
                      >
                        {item.topic}
                      </p>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                        M{item.index} • {item.level}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${
                      isDone
                        ? "bg-emerald-100 text-emerald-700"
                        : isActive
                          ? track === "HARD"
                            ? "bg-rose-600 text-white"
                            : "bg-blue-600 text-white"
                          : "bg-slate-200/80 text-slate-500"
                    }`}
                  >
                    {isDone ? "Done" : isActive ? `${spoons}/3` : "Next"}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Footer CTA */}
        <div className="shrink-0 border-t border-slate-100 pt-2.5">
          <Link
            href="/learning-hub"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border-b-[3px] border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 py-2 text-xs font-black text-white shadow-2xs transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
          >
            <span>Open Learning Hub</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  // Standalone full-width grid variant
  return (
    <section
      id="milestones"
      className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-sm"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-sm">
            <MapIcon className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-slate-900 sm:text-lg">
                Course Milestones
              </h2>
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-black text-blue-700">
                {completedCount}/{total} Done ({pct}%)
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500">
              Every topic in your curriculum — see what you&apos;ve mastered and
              what comes next.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
        {visibleItems.map((item) => {
          const st = track === "HARD" ? item.hardStatus : item.standardStatus;
          const spoons =
            track === "HARD" ? item.hardSpoonsDone : item.standardSpoonsDone;
          const isDone = st === "COMPLETED";
          const isActive = st === "IN_PROGRESS";

          return (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border-2 border-b-4 p-3 ${
                isActive
                  ? "border-blue-500 bg-sky-50/70"
                  : isDone
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-slate-200/80 bg-slate-50/50"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                    isDone
                      ? "bg-emerald-500 text-white"
                      : isActive
                        ? "bg-blue-600 text-white"
                        : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {isDone ? (
                    <Check className="h-4 w-4 stroke-[3.5]" />
                  ) : isActive ? (
                    item.index
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                </span>

                <div className="min-w-0">
                  <p className="truncate text-xs font-black text-slate-900 sm:text-sm">
                    {item.topic}
                  </p>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    Milestone {item.index} • {item.level}
                  </span>
                </div>
              </div>

              <span
                className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${
                  isDone
                    ? "bg-emerald-100 text-emerald-700"
                    : isActive
                      ? "bg-blue-600 text-white"
                      : "bg-slate-200/70 text-slate-500"
                }`}
              >
                {isDone ? "Done" : isActive ? `${spoons}/3` : "Next"}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}