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
  Eye,
  Layers,
  Clock,
} from "lucide-react";
import type { UserSheets } from "@/app/actions/spoon-sheet-actions";

type Props = {
  sheets: UserSheets;
  currentUserId?: string;
};

const MOCK_SHEETS: UserSheets = [
  {
    id: "mock-sheet-1",
    key: "lesson-1:VERBS",
    lessonId: "lesson-1",
    bookId: null,
    title: "Core Auxiliary Verbs: Present Tense Mastery",
    type: "VERBS",
    nativeLanguage: "English",
    targetLanguage: "French",
    targets: ["avoir", "être"],
    status: "READY",
    content: { totalQuestions: 12 },
    pageKeys: ["sheets/fr/avoir-etre-p1.png", "sheets/fr/avoir-etre-p2.png"],
    createdAt: new Date(),
    updatedAt: new Date(),
    results: [],
  },
  {
    id: "mock-sheet-2",
    key: "lesson-4:VERBS",
    lessonId: "lesson-4",
    bookId: null,
    title: "Movement & Action: Everyday Irregulars",
    type: "VERBS",
    nativeLanguage: "English",
    targetLanguage: "French",
    targets: ["aller", "faire", "venir"],
    status: "READY",
    content: { totalQuestions: 15 },
    pageKeys: ["sheets/fr/aller-faire-p1.png", "sheets/fr/aller-faire-p2.png"],
    createdAt: new Date(Date.now() - 86400000 * 4),
    updatedAt: new Date(Date.now() - 86400000 * 4),
    results: [
      {
        id: "mock-result-1",
        userId: "demo-user",
        sheetId: "mock-sheet-2",
        result: { score: 14, total: 15, completedAt: new Date().toISOString() },
        createdAt: new Date(),
        updatedAt: new Date(),
        user: {
          id: "demo-user",
          firstName: "You",
          image: null,
          avatarUrl: null,
          username: "demo",
          displayUsername: "Demo",
        },
      },
    ],
  },
  {
    id: "mock-sheet-3",
    key: "lesson-7:VERBS",
    lessonId: "lesson-7",
    bookId: null,
    title: "Modal Verbs: Expressing Wants & Abilities",
    type: "VERBS",
    nativeLanguage: "English",
    targetLanguage: "French",
    targets: ["pouvoir", "vouloir", "devoir"],
    status: "PENDING",
    content: {},
    pageKeys: ["sheets/fr/modals-p1.png", "sheets/fr/modals-p2.png"],
    createdAt: new Date(Date.now() - 86400000 * 7),
    updatedAt: new Date(Date.now() - 86400000 * 7),
    results: [],
  },
];

export function SpoonSheetsWrapper({ sheets, currentUserId }: Props) {
  const [filter, setFilter] = useState<"ALL" | "TODO" | "COMPLETED">("ALL");
  const [useMockPreview, setUseMockPreview] = useState(false);

  const activeSheets = useMockPreview ? MOCK_SHEETS : sheets;
  const effectiveUserId = useMockPreview ? "demo-user" : currentUserId;

  // Helper to check if the current user (or any result if currentUserId isn't wired yet) completed a sheet
  const getUserResult = (sheet: UserSheets[number]) => {
    if (!sheet.results || sheet.results.length === 0) return null;
    if (effectiveUserId) {
      return sheet.results.find((r) => r.userId === effectiveUserId) ?? null;
    }
    // Fallback if auth ID isn't passed yet: check first result
    return sheet.results[0] ?? null;
  };

  const completedCount = useMemo(() => {
    return activeSheets.filter((s) => Boolean(getUserResult(s))).length;
  }, [activeSheets, effectiveUserId]);

  const filteredSheets = useMemo(() => {
    return activeSheets.filter((sheet) => {
      const isDone = Boolean(getUserResult(sheet));
      if (filter === "TODO") return !isDone;
      if (filter === "COMPLETED") return isDone;
      return true;
    });
  }, [activeSheets, filter, effectiveUserId]);

  // Featured sheet: pick the first READY uncompleted sheet, or fallback to latest READY sheet
  const featuredSheet = useMemo(() => {
    return (
      activeSheets.find(
        (s) => s.status === "READY" && !Boolean(getUserResult(s)),
      ) ??
      activeSheets.find((s) => s.status === "READY") ??
      null
    );
  }, [activeSheets, effectiveUserId]);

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
              <span>Weekly Verb Worksheets • French</span>
            </div>

            {/* QUICK PROGRESS PILL IN HEADER */}
            <div className="flex items-center gap-2">
              {sheets.length === 0 && (
                <button
                  type="button"
                  onClick={() => setUseMockPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/20 px-3.5 py-1.5 text-xs font-black text-amber-200 backdrop-blur-md transition hover:bg-amber-400/30"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>
                    {useMockPreview ? "Hide Demo Preview" : "Preview Mock UI"}
                  </span>
                </button>
              )}

              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/40 px-4 py-1.5 text-xs font-black text-white backdrop-blur-md">
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {completedCount} / {activeSheets.length} Completed
                </span>
              </div>
            </div>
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
              Illustrated 2-page French verb sheets. Practice conjugations,
              complete interactive drills, and lock in your weekly grammar
              targets!
            </p>
          </div>
        </div>
      </header>

      {/* MAIN BODY (Overlaps header with -mt-10 just like FoundationHubPage) */}
      <main className="relative z-20 mx-auto -mt-10 sm:-mt-12 max-w-7xl space-y-6 px-4 sm:px-6 pb-20 lg:px-8">
        {activeSheets.length === 0 ? (
          /* ===============================================================
             EMPTY DB STATE
             =============================================================== */
          <div className="relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white p-8 sm:p-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-b-4 border-indigo-200 bg-indigo-50 text-indigo-600 shadow-xs">
              <Scroll className="h-8 w-8" />
            </div>

            <span className="mt-4 inline-block rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-black tracking-wider text-indigo-600 uppercase">
              Coming Soon
            </span>

            <h2 className="mt-2 text-xl sm:text-2xl font-black text-slate-900">
              No Spoon Sheets in the database yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm font-medium leading-relaxed text-slate-500">
              Your Kling v4 illustrated 2-page French verb sheets will appear
              right here as soon as they are generated.
            </p>

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setUseMockPreview(true)}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-600 px-6 py-3.5 text-sm font-black text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              >
                <Eye className="h-4 w-4" />
                <span>Preview Layout with Mock Sheets</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* ===============================================================
                1. FEATURED WEEKLY SHEET HERO CARD
               =============================================================== */}
            {featuredSheet && (
              <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-indigo-950/40 bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 p-6 sm:p-8 text-white shadow-[0_12px_30px_rgba(37,99,235,0.28),inset_0_2px_0_rgba(255,255,255,0.3)]">
                <div className="pointer-events-none absolute -top-16 -right-10 h-56 w-56 rounded-full bg-cyan-300/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-16 left-16 h-48 w-48 rounded-full bg-indigo-300/20 blur-3xl" />

                <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="space-y-3 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-white uppercase backdrop-blur-md">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        {getUserResult(featuredSheet)
                          ? "Completed Sheet"
                          : "Featured Weekly Sheet"}
                      </span>

                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-cyan-100 backdrop-blur-md">
                        <Layers className="h-3.5 w-3.5 text-cyan-200" />
                        {featuredSheet.pageKeys.length || 2} Illustrated Pages
                      </span>

                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-amber-200 backdrop-blur-md">
                        🇫🇷 French {featuredSheet.type}
                      </span>
                    </div>

                    <h2 className="text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-3xl">
                      {featuredSheet.title}
                    </h2>

                    {/* TARGET VERB PILLS */}
                    {featuredSheet.targets.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs font-extrabold tracking-wider text-sky-100 uppercase">
                          Target Verbs:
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
                        {getUserResult(featuredSheet)
                          ? "Review Completed Sheet"
                          : "Start Spoon Sheet"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* ===============================================================
                2. FILTER TABS & SUMMARY BAR
               =============================================================== */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white p-3 sm:px-5 shadow-xs">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: "ALL", label: `All Sheets (${activeSheets.length})` },
                    {
                      id: "TODO",
                      label: `To Do (${activeSheets.length - completedCount})`,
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

              <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-slate-500">
                <BookOpen className="h-4 w-4 text-indigo-500" />
                <span>2-Page Kling v4 Illustrated Verb Drills</span>
              </div>
            </div>

            {/* ===============================================================
                3. SHEETS GRID
               =============================================================== */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredSheets.map((sheet, idx) => {
                const userResult = getUserResult(sheet);
                const isCompleted = Boolean(userResult);
                const isReady = sheet.status === "READY";
                const isPending = sheet.status === "PENDING";
                const pageCount = sheet.pageKeys?.length || 2;

                // Optional score extraction from `result` Json if present
                const resultObj = (userResult?.result ?? {}) as {
                  score?: number;
                  total?: number;
                };

                return (
                  <div
                    key={sheet.id}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[6px] bg-white p-6 transition-all duration-200 ${
                      isCompleted
                        ? "border-emerald-300 border-b-emerald-500 shadow-sm hover:-translate-y-0.5"
                        : isReady
                          ? "border-slate-200 border-b-slate-300 shadow-sm hover:-translate-y-1 hover:border-indigo-300 hover:border-b-indigo-500 hover:shadow-md"
                          : "border-slate-200 border-b-slate-300 opacity-80"
                    }`}
                  >
                    {/* TOP ROW: STATUS & TYPE BADGES */}
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black tracking-wider uppercase ${
                            sheet.type === "VERBS"
                              ? "border border-indigo-200 bg-indigo-50 text-indigo-700"
                              : "border border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          <FileText className="h-3 w-3" />
                          <span>
                            {sheet.type === "VERBS"
                              ? "French Verbs"
                              : "Reference"}
                          </span>
                        </span>

                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-black text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Completed</span>
                            {typeof resultObj.score === "number" &&
                              typeof resultObj.total === "number" && (
                                <span className="ml-0.5 text-emerald-800">
                                  ({resultObj.score}/{resultObj.total})
                                </span>
                              )}
                          </span>
                        ) : isPending ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-black text-amber-700">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            <span>Generating...</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-black text-sky-700">
                            <Clock className="h-3 w-3" />
                            <span>To Do</span>
                          </span>
                        )}
                      </div>

                      {/* SHEET NUMBER & TITLE */}
                      <div className="mt-4">
                        <span className="text-[11px] font-black tracking-wider text-slate-400 uppercase">
                          Sheet #{activeSheets.length - idx} • {pageCount} Pages
                        </span>
                        <h3 className="mt-1 text-lg font-black tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {sheet.title}
                        </h3>
                      </div>

                      {/* TARGET VERBS CHIPS */}
                      {sheet.targets && sheet.targets.length > 0 && (
                        <div className="mt-4">
                          <span className="block text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                            Target Verbs
                          </span>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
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
                        </div>
                      )}
                    </div>

                    {/* FOOTER: COMMUNITY COMPLETIONS + CTA BUTTON */}
                    <div className="mt-6 border-t border-slate-100 pt-4 space-y-3">
                      {/* Show mini stack of users who completed this sheet if any */}
                      {sheet.results.length > 0 && (
                        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                          <div className="flex -space-x-2 overflow-hidden">
                            {sheet.results.slice(0, 4).map((r) => {
                              const avatar =
                                r.user?.avatarUrl || r.user?.image || null;
                              const name =
                                r.user?.firstName ||
                                r.user?.displayUsername ||
                                r.user?.username ||
                                "Student";
                              return avatar ? (
                                <img
                                  key={r.id}
                                  src={avatar}
                                  alt={name}
                                  title={`${name} completed this sheet`}
                                  className="inline-block h-6 w-6 rounded-full ring-2 ring-white object-cover"
                                />
                              ) : (
                                <div
                                  key={r.id}
                                  title={`${name} completed this sheet`}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-black text-indigo-700 ring-2 ring-white"
                                >
                                  {name.charAt(0).toUpperCase()}
                                </div>
                              );
                            })}
                          </div>
                          <span className="text-[11px] font-extrabold text-slate-400">
                            {sheet.results.length}{" "}
                            {sheet.results.length === 1
                              ? "student finished"
                              : "students finished"}
                          </span>
                        </div>
                      )}

                      {isReady ? (
                        <Link
                          href={`/sheets/${sheet.id}`}
                          className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3 text-xs sm:text-sm font-black transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 ${
                            isCompleted
                              ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/15"
                              : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md shadow-blue-500/20"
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