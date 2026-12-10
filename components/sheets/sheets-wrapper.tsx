// components/sheets/sheets-wrapper.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Scroll,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  FileText,
  Loader2,
  BookOpen,
  Trophy,
  Flame,
  Layers,
  Clock,
  Lock,
  Headphones,
  Camera,
} from "lucide-react";
import type { UserSheets } from "@/app/actions/spoon-sheet-actions";

type Props = {
  sheets: UserSheets;
  currentUserId?: string;
};

// Flip to `false` whenever you are ready to open Spoon Sheets to users!
const COMING_SOON_MODE = false;

export function SpoonSheetsWrapper({ sheets, currentUserId }: Props) {
  const [filter, setFilter] = useState<"ALL" | "TODO" | "COMPLETED">("ALL");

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

  const completedCount = useMemo(() => {
    return sheets.filter((s) => isSheetTrulyDone(s)).length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheets, currentUserId]);

  const filteredSheets = useMemo(() => {
    return sheets.filter((sheet) => {
      const isDone = isSheetTrulyDone(sheet);
      if (filter === "TODO") return !isDone;
      if (filter === "COMPLETED") return isDone;
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheets, filter, currentUserId]);

  const featuredSheet = useMemo(() => {
    return (
      sheets.find((s) => s.status === "READY" && !isSheetTrulyDone(s)) ??
      sheets.find((s) => s.status === "READY") ??
      null
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheets, currentUserId]);

  return (
    <div className="min-h-screen bg-slate-100/80 font-sans text-slate-900 selection:bg-indigo-100">
      {/* HEADER */}
      <header className="relative shrink-0 overflow-hidden animate-bg pt-6 pb-20 text-white shadow-lg">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/25 via-slate-950/15 to-slate-950/45 backdrop-blur-[2px]" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[850px] -translate-x-1/2 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/35 px-4 py-1.5 text-xs font-extrabold tracking-wide text-white uppercase shadow-sm backdrop-blur-md">
              <Scroll className="h-4 w-4 text-cyan-300" />
              <span>Weekly Verb &amp; Story Worksheets</span>
            </div>

            {!COMING_SOON_MODE && (
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/40 px-4 py-1.5 text-xs font-black text-white backdrop-blur-md">
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {completedCount} / {sheets.length} Completed
                </span>
              </div>
            )}
          </div>

          <div className="max-w-3xl">
            <h1 className="flex items-center gap-3.5 text-2xl font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(15,23,42,0.22)] sm:text-3xl md:text-4xl">
              <span>Spoon Sheets</span>
              <Scroll
                strokeWidth={2.2}
                className="size-8 text-cyan-200 drop-shadow-md sm:size-10"
              />
            </h1>
            <p className="mt-2 text-sm font-medium text-white/90 drop-shadow-[0_1px_4px_rgba(15,23,42,0.18)] sm:text-base">
              Illustrated 2-page printable &amp; paper-first worksheets paired
              with a live AI voice tutor and handwritten photo grading.
            </p>
          </div>
        </div>
      </header>

      {/* MAIN BODY */}
      <main className="relative z-20 mx-auto -mt-10 sm:-mt-12 max-w-7xl space-y-6 px-4 sm:px-6 pb-20 lg:px-8">
        {COMING_SOON_MODE || sheets.length === 0 ? (
          /* ===============================================================
             COMING SOON SHOWCASE CARD
             =============================================================== */
          <div className="relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white p-8 sm:p-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-b-4 border-indigo-200 bg-indigo-50 text-indigo-600 shadow-xs">
              <Scroll className="h-8 w-8" />
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-[11px] font-black tracking-wider text-amber-900 uppercase ring-1 ring-amber-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              Coming Soon
            </span>

            <h2 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Illustrated Paper Worksheets + Live AI Study Buddy
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm sm:text-base font-medium leading-relaxed text-slate-500">
              We&apos;re putting the final polish on Spoon Sheets—2-page
              illustrated verb &amp; story worksheets designed for real
              pen-and-paper memory retention.
            </p>

            <div className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-4 text-left sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-blue-600">
                  <BookOpen className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  1. 2-Page Visual Sheets
                </h3>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-500">
                  Page 1 teaches clean conjugation tables &amp; story vocab;
                  Page 2 tests you with fill-in-the-blank drills.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <Headphones className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  2. Live Voice Tutor
                </h3>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-500">
                  Ask your Sprite Coach questions out loud while you write your
                  answers on paper or in a notebook.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                  <Camera className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  3. Snap &amp; Grade
                </h3>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-500">
                  Upload a quick photo of your handwritten answers for instant
                  AI vision grading and feedback.
                </p>
              </div>
            </div>

            <div className="mt-8 flex justify-center">
              <Link
                href="/learning-hub"
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-7 py-3.5 text-sm font-black text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              >
                <span>Back to Learning Hub</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* 1. FEATURED WEEKLY SHEET HERO CARD */}
            {featuredSheet && (
              <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-indigo-950/40 bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 p-6 sm:p-8 text-white shadow-[0_12px_30px_rgba(37,99,235,0.28),inset_0_2px_0_rgba(255,255,255,0.3)]">
                <div className="pointer-events-none absolute -top-16 -right-10 h-56 w-56 rounded-full bg-cyan-300/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-16 left-16 h-48 w-48 rounded-full bg-indigo-300/20 blur-3xl" />

                <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="space-y-3 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-white uppercase backdrop-blur-md">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        {isSheetTrulyDone(featuredSheet)
                          ? "Completed Sheet"
                          : "Featured Weekly Sheet"}
                      </span>

                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-cyan-100 backdrop-blur-md">
                        <Layers className="h-3.5 w-3.5 text-cyan-200" />
                        {featuredSheet.pageKeys.length || 2} Illustrated Pages
                      </span>
                    </div>

                    <h2 className="text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-3xl">
                      {featuredSheet.title}
                    </h2>

                    {featuredSheet.targets.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs font-extrabold tracking-wider text-sky-100 uppercase">
                          Targets:
                        </span>
                        {featuredSheet.targets.map((verb) => (
                          <span
                            key={verb}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-slate-950/25 px-3 py-1 text-xs font-black text-amber-200 backdrop-blur-md"
                          >
                            <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                            {verb}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-center gap-3">
                    <Link
                      href={`/sheets/${featuredSheet.id}`}
                      className="inline-flex items-center justify-center gap-2.5 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-300 via-emerald-400 to-teal-500 px-8 py-4 text-sm font-black text-slate-950 shadow-xl shadow-emerald-950/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
                    >
                      <span>
                        {isSheetTrulyDone(featuredSheet)
                          ? "Review Completed Sheet"
                          : "Start Spoon Sheet"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* 2. FILTER TABS */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white p-3 sm:px-5 shadow-xs">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: "ALL", label: `All Sheets (${sheets.length})` },
                    {
                      id: "TODO",
                      label: `To Do (${sheets.length - completedCount})`,
                    },
                    {
                      id: "COMPLETED",
                      label: `Completed (${completedCount})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                      filter === tab.id
                        ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. SHEETS GRID */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredSheets.map((sheet, idx) => {
                const userResult = getUserResult(sheet);
                const isCompleted = isSheetTrulyDone(sheet);
                const isReady = sheet.status === "READY";
                const isPending = sheet.status === "PENDING";
                const pageCount = sheet.pageKeys?.length || 2;

                // Sequential lock: unlocked if it's the first sheet OR the previous sheet is completed
                const prevSheet = idx > 0 ? filteredSheets[idx - 1] : null;
                const isLockedByPrev =
                  prevSheet !== null &&
                  !isSheetTrulyDone(prevSheet) &&
                  !isCompleted;

                const resultObj = (userResult?.result ?? {}) as {
                  photoScore?: number;
                  photoTotal?: number;
                  score?: number;
                  total?: number;
                };
                const dispScore = resultObj.photoScore ?? resultObj.score;
                const dispTotal = resultObj.photoTotal ?? resultObj.total;

                return (
                  <div
                    key={sheet.id}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[6px] bg-white p-6 transition-all duration-200 ${
                      isCompleted
                        ? "border-emerald-300 border-b-emerald-500 shadow-sm hover:-translate-y-0.5"
                        : isReady && !isLockedByPrev
                          ? "border-slate-200 border-b-slate-300 shadow-sm hover:-translate-y-1 hover:border-indigo-300 hover:border-b-indigo-500 hover:shadow-md"
                          : "border-slate-200 border-b-slate-300 opacity-80"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-black tracking-wider text-indigo-700 uppercase">
                          <FileText className="h-3 w-3" />
                          <span>{sheet.type}</span>
                        </span>

                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-black text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Completed</span>
                            {typeof dispScore === "number" &&
                              typeof dispTotal === "number" && (
                                <span className="ml-0.5 text-emerald-800">
                                  ({dispScore}/{dispTotal})
                                </span>
                              )}
                          </span>
                        ) : isPending ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-black text-amber-700">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            <span>Generating...</span>
                          </span>
                        ) : isLockedByPrev ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[11px] font-black text-slate-500">
                            <Lock className="h-3 w-3" />
                            <span>Locked</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-black text-sky-700">
                            <Clock className="h-3 w-3" />
                            <span>To Do</span>
                          </span>
                        )}
                      </div>

                      <div className="mt-4">
                        <span className="text-[11px] font-black tracking-wider text-slate-400 uppercase">
                          Sheet #{idx + 1} • {pageCount} Pages
                        </span>
                        <h3 className="mt-1 text-lg font-black tracking-tight text-slate-900">
                          {sheet.title}
                        </h3>
                      </div>

                      {sheet.targets && sheet.targets.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {sheet.targets.map((target) => (
                            <span
                              key={target}
                              className="inline-flex items-center gap-1 rounded-xl border-2 border-b-4 border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-black text-slate-800"
                            >
                              <span className="text-indigo-500">•</span>
                              {target}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-6 border-t border-slate-100 pt-4">
                      {isLockedByPrev ? (
                        <button
                          type="button"
                          disabled
                          className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border-b-4 border-slate-300 bg-slate-100 px-5 py-3 text-xs sm:text-sm font-black text-slate-400"
                        >
                          <Lock className="h-4 w-4" />
                          <span>Complete Previous Sheet First</span>
                        </button>
                      ) : isReady ? (
                        <Link
                          href={`/sheets/${sheet.id}`}
                          className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3 text-xs sm:text-sm font-black transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 ${
                            isCompleted
                              ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950 shadow-md"
                              : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md"
                          }`}
                        >
                          <span>
                            {isCompleted ? "Review My Sheet" : "Start Sheet"}
                          </span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border-b-4 border-slate-300 bg-slate-100 px-5 py-3 text-xs sm:text-sm font-black text-slate-400"
                        >
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Baking Sheet Pages...</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
