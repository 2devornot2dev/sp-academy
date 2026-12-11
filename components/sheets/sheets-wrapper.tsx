// components/sheets/sheets-wrapper.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Scroll,
  ArrowRight,
  Sparkles,
  BookOpen,
  Trophy,
  ChevronRight,
} from "lucide-react";
import type { UserSheets } from "@/app/actions/spoon-sheet-actions";
import {
  SheetPrimaryHero,
  formatOneWordCategory,
} from "./sheet-primary-hero";
import { SheetCard } from "./sheet-card";

type Props = {
  sheets: UserSheets;
  currentUserId?: string;
};

const COMING_SOON_MODE = false;

const VERB_CATEGORIES = [
  "Core",
  "Motion",
  "Action",
  "Intent",
  "Social",
  "Mind",
  "Senses",
] as const;

export function SpoonSheetsWrapper({ sheets, currentUserId }: Props) {
  const [typeFilter, setTypeFilter] = useState<"ALL" | "VERBS" | "BOOK">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [showEmptyCategories, setShowEmptyCategories] = useState(false);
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

  const indexedSheets = useMemo(() => {
    const countByType: Record<string, number> = {};
    const prevDoneByType: Record<string, boolean> = {};

    return sheets.map((sheet) => {
      const t = sheet.type === "BOOK" ? "BOOK" : "VERBS";
      const stepNumber = (countByType[t] || 0) + 1;
      countByType[t] = stepNumber;

      const isDone = isSheetTrulyDone(sheet);
      const isLockedByPrev =
        stepNumber > 1 && prevDoneByType[t] === false && !isDone;
      prevDoneByType[t] = isDone;

      return {
        sheet,
        stepNumber,
        category: formatOneWordCategory(sheet),
        isDone,
        isLockedByPrev,
        userResult: getUserResult(sheet),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheets, currentUserId]);

  const defaultSelected = useMemo(() => {
    return (
      indexedSheets.find(
        (i) => i.sheet.status === "READY" && !i.isDone && !i.isLockedByPrev,
      ) ??
      indexedSheets[0] ??
      null
    );
  }, [indexedSheets]);

  const [selectedSheetId, setSelectedSheetId] = useState<string | null>(
    defaultSelected?.sheet.id ?? null,
  );

  const selectedItem = useMemo(() => {
    return (
      indexedSheets.find((i) => i.sheet.id === selectedSheetId) ??
      defaultSelected
    );
  }, [indexedSheets, selectedSheetId, defaultSelected]);

  const completedCount = useMemo(
    () => indexedSheets.filter((i) => i.isDone).length,
    [indexedSheets],
  );

  const verbsCount = useMemo(
    () => indexedSheets.filter((i) => i.sheet.type === "VERBS").length,
    [indexedSheets],
  );
  const booksCount = useMemo(
    () => indexedSheets.filter((i) => i.sheet.type === "BOOK").length,
    [indexedSheets],
  );

  const { populatedCategories, emptyCategories } = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    if (typeFilter !== "BOOK") {
      VERB_CATEGORIES.forEach((c) => map.set(c, { total: 0, done: 0 }));
    }
    indexedSheets.forEach((item) => {
      if (typeFilter !== "ALL" && item.sheet.type !== typeFilter) return;
      const prev = map.get(item.category) || { total: 0, done: 0 };
      map.set(item.category, {
        total: prev.total + 1,
        done: prev.done + (item.isDone ? 1 : 0),
      });
    });

    const entries = Array.from(map.entries());
    return {
      populatedCategories: entries.filter(([, stats]) => stats.total > 0),
      emptyCategories: entries.filter(([, stats]) => stats.total === 0),
    };
  }, [indexedSheets, typeFilter]);

  const filteredItems = useMemo(() => {
    return indexedSheets.filter((item) => {
      if (typeFilter !== "ALL" && item.sheet.type !== typeFilter) return false;
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter === "TODO" && item.isDone) return false;
      if (statusFilter === "COMPLETED" && !item.isDone) return false;
      return true;
    });
  }, [indexedSheets, typeFilter, categoryFilter, statusFilter]);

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
          <div className="relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white p-8 sm:p-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-b-4 border-indigo-200 bg-indigo-50 text-indigo-600 shadow-xs">
              <Scroll className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Illustrated Paper Worksheets + Live AI Study Buddy
            </h2>
            <div className="mt-8 flex justify-center">
              <Link
                href="/learning-hub"
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-7 py-3.5 text-sm font-black text-white shadow-lg"
              >
                <span>Back to Learning Hub</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* 1. PRIMARY SHEET HERO CARD */}
            {selectedItem && (
              <SheetPrimaryHero
                sheet={selectedItem.sheet}
                stepNumber={selectedItem.stepNumber}
                userResult={selectedItem.userResult}
                isCompleted={selectedItem.isDone}
              />
            )}

            {/* 2. FILTER BAR: Verbs vs Books + Collapsible Categories + Status */}
            <div className="space-y-3 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white p-3.5 sm:px-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Left: Verbs & Books Tabs */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("ALL");
                      setCategoryFilter("ALL");
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                      typeFilter === "ALL"
                        ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    }`}
                  >
                    All Sheets ({sheets.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("VERBS");
                      setCategoryFilter("ALL");
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                      typeFilter === "VERBS"
                        ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Verbs ({verbsCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("BOOK");
                      setCategoryFilter("ALL");
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                      typeFilter === "BOOK"
                        ? "border-b-2 border-purple-900 bg-gradient-to-b from-purple-500 to-indigo-600 text-white shadow-2xs"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Books ({booksCount})</span>
                  </button>
                </div>

                {/* Right: Status Filter */}
                <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-black">
                  {(
                    [
                      { id: "ALL", label: `All (${sheets.length})` },
                      {
                        id: "TODO",
                        label: `To Do (${sheets.length - completedCount})`,
                      },
                      {
                        id: "COMPLETED",
                        label: `Completed (${completedCount})`,
                      },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        statusFilter === st.id
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Second Row: Only Populated Categories + Smooth CSS Expand Toggle for Upcoming Categories */}
              <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                <span className="mr-1 text-[10px] font-black tracking-wider text-slate-400 uppercase">
                  Category:
                </span>

                <button
                  type="button"
                  onClick={() => setCategoryFilter("ALL")}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                    categoryFilter === "ALL"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  All
                </button>

                {populatedCategories.map(([cat, stats]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                      categoryFilter === cat
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`rounded px-1 text-[10px] ${
                        categoryFilter === cat
                          ? "bg-white/20 text-white"
                          : "bg-white text-slate-600"
                      }`}
                    >
                      {stats.done}/{stats.total}
                    </span>
                  </button>
                ))}

                {/* Smoothly Expandable Upcoming Categories */}
                {emptyCategories.length > 0 && (
                  <div className="inline-flex items-center gap-1.5">
                    <div
                      className={`inline-flex items-center gap-1.5 overflow-hidden transition-all duration-300 ease-out ${
                        showEmptyCategories
                          ? "max-w-[700px] opacity-100"
                          : "max-w-0 opacity-0"
                      }`}
                    >
                      {emptyCategories.map(([cat, stats]) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                            categoryFilter === cat
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                          }`}
                        >
                          <span>{cat}</span>
                          <span className="text-[10px] opacity-75">
                            {stats.done}/{stats.total}
                          </span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowEmptyCategories((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                      <span>
                        {showEmptyCategories
                          ? "Less"
                          : `+${emptyCategories.length} More`}
                      </span>
                      <ChevronRight
                        className={`h-3 w-3 transition-transform duration-300 ${
                          showEmptyCategories ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 3. SHEETS SELECTOR GRID */}
            {filteredItems.length === 0 ? (
              <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
                <p className="text-sm font-black text-slate-700">
                  No sheets in this category yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTypeFilter("ALL");
                    setCategoryFilter("ALL");
                    setStatusFilter("ALL");
                  }}
                  className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-black text-white"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((item, idx) => (
                  <SheetCard
                    key={item.sheet.id}
                    sheet={item.sheet}
                    stepNumber={item.stepNumber}
                    userResult={item.userResult}
                    isCompleted={item.isDone}
                    isLockedByPrev={item.isLockedByPrev}
                    isSelected={selectedItem?.sheet.id === item.sheet.id}
                    onSelect={() => setSelectedSheetId(item.sheet.id)}
                    delay={0.05 * (idx + 1)}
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