// components/sheets/sheets-wrapper.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Scroll,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  BookOpen,
  Trophy,
  Headphones,
  Camera,
  FileText,
  MessageSquare,
  Lock,
} from "lucide-react";
import type { UserSheets } from "@/app/actions/spoon-sheet-actions";
import { Reveal } from "@/components/ui/misc/reveal";
import { SheetCard, type EnrichedSheetItem } from "./sheet-card";

type Props = {
  sheets: UserSheets;
  currentUserId?: string;
};

type SheetTrackFilter =
  | "ALL"
  | "VERBS"
  | "BOOK"
  | "VOCAB"
  | "REFERENCE"
  | "SPEAKING";

const TRACK_TABS: Array<{
  id: SheetTrackFilter;
  label: string;
  icon: React.ComponentType<any>;
}> = [
  { id: "ALL", label: "All Tracks", icon: Scroll },
  { id: "VERBS", label: "Verbs", icon: Sparkles },
  { id: "BOOK", label: "Story Books", icon: BookOpen },
  { id: "VOCAB", label: "Vocabulary", icon: FileText },
  { id: "REFERENCE", label: "Reference", icon: FileText },
  { id: "SPEAKING", label: "Speaking", icon: MessageSquare },
];

const COMING_SOON_MODE = false;

export function SpoonSheetsWrapper({ sheets, currentUserId }: Props) {
  const [trackFilter, setTrackFilter] = useState<SheetTrackFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "TODO" | "COMPLETED"
  >("ALL");

  const getUserResult = (sheet: UserSheets[number]) => {
    if (!sheet.results || sheet.results.length === 0) return null;
    if (currentUserId) {
      return sheet.results.find((r) => r.userId === currentUserId) ?? null;
    }
    return sheet.results[0] ?? null;
  };

  const isSheetTrulyDone = (sheet: UserSheets[number]) => {
    const r = getUserResult(sheet);
    if (!r) return false;
    if (typeof (r as any).isCompleted === "boolean") {
      return Boolean((r as any).isCompleted);
    }
    const resJson = (r.result ?? {}) as Record<string, unknown>;
    return Boolean(resJson.photoVerified || resJson.completedAt);
  };

  const completedCount = useMemo(
    () => sheets.filter((s) => isSheetTrulyDone(s)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sheets, currentUserId],
  );

  // Count how many sheets exist per track type
  const trackCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: sheets.length };
    for (const s of sheets) {
      const t = (s.type || "VERBS").toUpperCase();
      counts[t] = (counts[t] || 0) + 1;
    }
    return counts;
  }, [sheets]);

  // Pre-calculate true sequential step index & lock status per track so filtering doesn't break locks
  const indexedSheets = useMemo(() => {
    const stepCounterByType: Record<string, number> = {};
    const prevDoneByType: Record<string, boolean> = {};

    return (sheets as EnrichedSheetItem[]).map((sheet) => {
      const t = (sheet.type || "VERBS").toUpperCase();
      const stepNumber = (stepCounterByType[t] || 0) + 1;
      stepCounterByType[t] = stepNumber;

      const isDone = isSheetTrulyDone(sheet);
      const isLockedByPrev =
        stepNumber > 1 && prevDoneByType[t] === false && !isDone;

      prevDoneByType[t] = isDone;

      return {
        sheet,
        trackType: t,
        stepNumber,
        isDone,
        isLockedByPrev,
        userResult: getUserResult(sheet),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheets, currentUserId]);

  const filteredItems = useMemo(() => {
    return indexedSheets.filter((item) => {
      if (trackFilter !== "ALL" && item.trackType !== trackFilter) {
        return false;
      }
      if (statusFilter === "TODO" && item.isDone) return false;
      if (statusFilter === "COMPLETED" && !item.isDone) return false;
      return true;
    });
  }, [indexedSheets, trackFilter, statusFilter]);

  // Current active sheet in the path (first uncompleted ready sheet, or most recent)
  const activePathItem = useMemo(() => {
    return (
      indexedSheets.find(
        (i) => i.sheet.status === "READY" && !i.isDone && !i.isLockedByPrev,
      ) ??
      indexedSheets[indexedSheets.length - 1] ??
      null
    );
  }, [indexedSheets]);

  return (
    <div className="min-h-screen bg-slate-100/80 font-sans text-slate-900 selection:bg-indigo-100">
      {/* HEADER */}
      <header className="relative shrink-0 overflow-hidden animate-bg pt-6 pb-16 text-white shadow-lg">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/25 via-slate-950/15 to-slate-950/45 backdrop-blur-[2px]" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal
            y={-14}
            duration={0.45}
            className="mb-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/35 px-4 py-1.5 text-xs font-extrabold tracking-wide text-white uppercase backdrop-blur-md">
              <Scroll className="h-4 w-4 text-cyan-300" />
              <span>Guided Worksheet Path</span>
            </div>

            {!COMING_SOON_MODE && (
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/40 px-4 py-1.5 text-xs font-black text-white backdrop-blur-md">
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {completedCount} / {sheets.length} Steps Completed
                </span>
              </div>
            )}
          </Reveal>

          <Reveal y={14} duration={0.5} className="max-w-3xl">
            <h1 className="flex items-center gap-3 text-2xl font-black tracking-tight text-white sm:text-3xl md:text-4xl">
              <span>Spoon Sheets</span>
            </h1>
            <p className="mt-1.5 text-sm font-medium text-white/90 sm:text-base">
              Step-by-step printable &amp; interactive worksheets across Verbs,
              Story Books, Vocab, and Speaking—paired with your live AI coach
              and paper photo verification.
            </p>
          </Reveal>
        </div>
      </header>

      {/* MAIN BODY */}
      <main className="relative z-20 mx-auto -mt-8 max-w-7xl space-y-6 px-4 pb-20 sm:px-6 lg:px-8">
        {COMING_SOON_MODE || sheets.length === 0 ? (
          <Reveal
            y={20}
            className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Scroll className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-2xl font-black tracking-tight text-slate-900">
              No Worksheets in Your Path Yet
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm font-medium text-slate-500">
              Your guided Verb, Story Book, and Vocabulary worksheets will
              appear here as you progress through the Learning Hub.
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/learning-hub"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-black text-white shadow-sm hover:bg-blue-700"
              >
                <span>Go to Learning Hub</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        ) : (
          <>
            {/* 1. COMPACT PATH PROGRESSION BAR (Replaces the redundant giant blue banner) */}
            <Reveal
              y={16}
              delay={0.05}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs lg:flex-row lg:items-center sm:px-6"
            >
              {/* Left: Step-by-Step Path Nodes */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold tracking-widest text-indigo-600 uppercase">
                  Your Active Learning Ladder
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {indexedSheets.map((item, i) => {
                    const label =
                      item.sheet.targets?.join(" & ") || item.sheet.title;
                    return (
                      <React.Fragment key={item.sheet.id}>
                        <Link
                          href={
                            item.isLockedByPrev
                              ? "#"
                              : `/sheets/${item.sheet.id}`
                          }
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                            item.isDone
                              ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                              : item.isLockedByPrev
                                ? "cursor-not-allowed bg-slate-100 text-slate-400"
                                : "bg-indigo-50 text-indigo-900 ring-1 ring-indigo-300"
                          }`}
                        >
                          {item.isDone ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          ) : item.isLockedByPrev ? (
                            <Lock className="h-3 w-3 text-slate-400" />
                          ) : (
                            <span className="h-2 w-2 rounded-full bg-indigo-600" />
                          )}
                          <span className="text-[11px] font-black text-slate-400">
                            0{item.stepNumber}
                          </span>
                          <span className="font-serif italic font-black">
                            {label}
                          </span>
                        </Link>
                        {i < indexedSheets.length - 1 && (
                          <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Right: Quick Resume CTA for Current Step */}
              {activePathItem && (
                <div className="flex items-center gap-3 border-t border-slate-100 pt-3 lg:border-t-0 lg:border-l lg:border-slate-200 lg:pt-0 lg:pl-6">
                  <div className="text-left lg:text-right">
                    <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      {activePathItem.isDone ? "Up to Date" : "Up Next in Path"}
                    </span>
                    <span className="text-xs font-black text-slate-800">
                      Step 0{activePathItem.stepNumber}:{" "}
                      {activePathItem.sheet.targets?.join(" & ") ||
                        activePathItem.sheet.title}
                    </span>
                  </div>
                  <Link
                    href={`/sheets/${activePathItem.sheet.id}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-black text-white transition hover:bg-blue-600"
                  >
                    <span>
                      {activePathItem.isDone ? "Review Step" : "Continue"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </Reveal>

            {/* 2. TRACK & STATUS FILTER BAR (Shows all 5 Sheet Types + To Do / Completed) */}
            <Reveal
              y={16}
              delay={0.1}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-2xs"
            >
              {/* Left: Sheet Type / Track Tabs */}
              <div className="flex flex-wrap items-center gap-1">
                {TRACK_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const count = trackCounts[tab.id] || 0;
                  const isActive = trackFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTrackFilter(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        isActive
                          ? "bg-slate-900 text-white shadow-2xs"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right: Completion Status Segmented Control */}
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
                {(
                  [
                    { id: "ALL", label: `All (${sheets.length})` },
                    {
                      id: "TODO",
                      label: `To Do (${sheets.length - completedCount})`,
                    },
                    {
                      id: "COMPLETED",
                      label: `Done (${completedCount})`,
                    },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(st.id)}
                    className={`rounded-lg px-3 py-1 transition ${
                      statusFilter === st.id
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </Reveal>

            {/* 3. SHEETS GRID */}
            {filteredItems.length === 0 ? (
              <Reveal
                y={16}
                className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-10 text-center"
              >
                <p className="text-sm font-black text-slate-700">
                  No worksheets in the &ldquo;{trackFilter}&rdquo; track match
                  this filter yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTrackFilter("ALL");
                    setStatusFilter("ALL");
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  <span>Reset Filters</span>
                </button>
              </Reveal>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((item, idx) => (
                  <SheetCard
                    key={item.sheet.id}
                    sheet={item.sheet}
                    stepNumber={item.stepNumber}
                    userResult={item.userResult}
                    isCompleted={item.isDone}
                    isLockedByPrev={item.isLockedByPrev}
                    delay={0.06 * (idx + 1)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}