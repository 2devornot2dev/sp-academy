// components/dashboard/curriculum-roadmap-card.tsx
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Crown,
  Flame,
  Lock,
  Map as MapIcon,
  Shield,
  Sparkles,
} from "lucide-react";
import type {
  CurriculumRoadmapData,
  RoadmapMilestoneItem,
} from "@/lib/curriculum/get-curriculum-roadmap";

const RIGHT_ART_MASK =
  "[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.45)_35%,black_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.45)_35%,black_100%)]";

function MilestoneVisualTile({
  item,
  track,
  total,
}: {
  item: RoadmapMilestoneItem;
  track: "STANDARD" | "HARD";
  total: number;
}) {
  const isHard = track === "HARD";
  const st = isHard ? item.hardStatus : item.standardStatus;
  const spoons = isHard ? item.hardSpoonsDone : item.standardSpoonsDone;
  const bossPassed = isHard ? item.hardBossPassed : item.standardBossPassed;
  const imageUrl = isHard
    ? item.hardImageUrl || item.standardImageUrl
    : item.standardImageUrl;

  const isDone = st === "COMPLETED";
  const isActive = st === "IN_PROGRESS";
  const isHardModeLandmark = !isHard && item.index === 10;
  const isFinaleLandmark = item.index === total;

  // 1. LOCKED / UPCOMING TILE — Frosted RPG Vault Aesthetic
  if (!isDone && !isActive) {
    return (
      <div className="group relative overflow-hidden rounded-2xl border-2 border-dashed border-slate-300/90 bg-gradient-to-r from-slate-100/90 via-slate-50 to-indigo-50/50 px-3 py-2.5 transition hover:border-indigo-300/80">
        {/* Subtle decorative corner shine */}
        <div className="pointer-events-none absolute -top-6 -right-6 h-16 w-16 rounded-full bg-indigo-200/35 blur-xl" />

        <div className="relative z-10 flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-b-[3px] border-slate-200 border-b-slate-300 bg-white text-slate-400 shadow-2xs">
              <Lock className="h-3.5 w-3.5" />
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="truncate text-xs font-black text-slate-600">
                  {item.topic}
                </p>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-400">
                <span>M{item.index}</span>
                <span>•</span>
                <span className="uppercase">{item.level}</span>
                {isHardModeLandmark && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.2 text-[9px] font-black text-amber-800 uppercase">
                    <Flame className="h-2.5 w-2.5 text-orange-500" />
                    Unlocks Hard
                  </span>
                )}
                {isFinaleLandmark && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-purple-100 px-1.5 py-0.2 text-[9px] font-black text-purple-800 uppercase">
                    <Crown className="h-2.5 w-2.5 text-purple-600" />
                    Finale
                  </span>
                )}
              </div>
            </div>
          </div>

          <span className="shrink-0 rounded-xl border border-slate-200/90 bg-white/90 px-2 py-1 text-[9px] font-black tracking-wider text-slate-500 uppercase shadow-2xs">
            Locked
          </span>
        </div>
      </div>
    );
  }

  // 2. COMPLETED OR ACTIVE TILE — Illustrated 3D Spoon Art + Gradient Overlay
  const cardTheme = isActive
    ? isHard
      ? "border-rose-500 border-b-rose-900 bg-gradient-to-r from-rose-600 via-red-700 to-slate-900 text-white shadow-md shadow-rose-500/20"
      : "border-sky-400 border-b-blue-800 bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-700 text-white shadow-md shadow-blue-500/20"
    : isHard
      ? "border-rose-900/60 border-b-slate-950 bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 text-white shadow-sm"
      : "border-emerald-700/40 border-b-slate-900 bg-gradient-to-r from-slate-900 via-emerald-950 to-teal-950 text-white shadow-sm";

  const scrimGradient = isActive
    ? isHard
      ? "from-rose-700 via-red-800/75 to-transparent"
      : "from-blue-600 via-blue-700/75 to-transparent"
    : isHard
      ? "from-slate-900 via-rose-950/80 to-transparent"
      : "from-slate-900 via-emerald-950/80 to-transparent";

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border-2 border-b-[4px] px-3 py-2.5 transition-all hover:-translate-y-0.5 ${cardTheme}`}
    >
      {/* Spoon 3D Scene Art fading cleanly on the right */}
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
              isActive
                ? "border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                : bossPassed
                  ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                  : "border-teal-800 bg-teal-500 text-white"
            }`}
          >
            {isActive ? (
              <Sparkles className="h-4 w-4" />
            ) : bossPassed ? (
              <Crown className="h-4 w-4 fill-amber-300 text-amber-200" />
            ) : (
              <Check className="h-4 w-4 stroke-[3.5]" />
            )}
          </span>

          <div className="min-w-0">
            <p className="truncate text-xs font-black leading-snug text-white drop-shadow-xs">
              {item.topic}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-extrabold text-white/75">
              <span>M{item.index}</span>
              <span>•</span>
              <span className="uppercase">{item.level}</span>
            </div>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-xl px-2 py-0.5 text-[9px] font-black tracking-wider uppercase shadow-sm backdrop-blur-md ${
            isActive
              ? "border border-amber-300/60 bg-amber-300 text-slate-950"
              : "border border-emerald-400/40 bg-emerald-500/85 text-white"
          }`}
        >
          {isActive ? `${spoons}/3 Active` : "Done ✓"}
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

  if (variant === "sidebar") {
    return (
      <div id="milestones" className="flex min-h-0 flex-1 flex-col gap-3">
        {/* Progress Summary + Track/Filter Controls */}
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

        {/* Scrollable Illustrated Milestones List */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200">
          {visibleItems.length === 0 ? (
            <div className="py-10 text-center text-xs font-bold text-slate-400">
              No milestones in this filter yet.
            </div>
          ) : (
            visibleItems.map((item) => (
              <MilestoneVisualTile
                key={item.id}
                item={item}
                track={track}
                total={total}
              />
            ))
          )}
        </div>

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
        {visibleItems.map((item) => (
          <MilestoneVisualTile
            key={item.id}
            item={item}
            track={track}
            total={total}
          />
        ))}
      </div>
    </section>
  );
}