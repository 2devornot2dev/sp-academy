// components/freestyle/review/review-table.tsx
"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowRight,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Search,
  Sparkles,
  AlertCircle,
  BookOpen,
  Flame,
  Crown,
  Dumbbell,
  CheckCircle2,
} from "lucide-react";
import type { UserReviewListItem } from "@/app/actions/get-user-reviews";
import { invokeTutorExercise } from "@/app/actions/invoke-tutor-exercise";
import { getAlphaGrade } from "@/lib/freestyle/grades";
import { pusherClient } from "@/lib/pusher-client";

const MODE_LABELS: Record<string, string> = {
  ALL: "All Modes",
  FOCUSED: "Spoon Focus",
  BOOK: "Book Talk",
  RANDOM: "Surprise Me",
  SPECIFIC: "Custom",
  ARGUMENTATIVE: "Debate",
};

const FILTER_MODE_KEYS = [
  "ALL",
  "FOCUSED",
  "BOOK",
  "SPECIFIC",
  "RANDOM",
  "ARGUMENTATIVE",
] as const;

function GradeCell({ value }: { value: number | null }) {
  if (value === null) {
    return <span className="text-xs font-black text-slate-300">—</span>;
  }
  const g = getAlphaGrade(value);
  return (
    <span
      className={`inline-flex min-w-[42px] items-center justify-center rounded-xl border border-b-[3px] px-2.5 py-1 text-xs font-black ${g.pill}`}
    >
      {g.letter}
    </span>
  );
}

export function ReviewTable({ reviews }: { reviews: UserReviewListItem[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState<string>(reviews[0]?.id ?? "");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [modeFilter, setModeFilter] = useState<string>("ALL");

  // Track optimistic building state by sessionId
  const [localBuildingSessionId, setLocalBuildingSessionId] = useState<
    string | null
  >(null);
  const [workoutError, setWorkoutError] = useState<string | null>(null);

  const activeBuildingSessionId = useMemo(() => {
    if (localBuildingSessionId) return localBuildingSessionId;
    const found = reviews.find((r) => r.tutorExerciseStatus === "BUILDING");
    return found?.id ?? null;
  }, [reviews, localBuildingSessionId]);

  useEffect(() => {
    if (!localBuildingSessionId) return;
    const match = reviews.find((r) => r.id === localBuildingSessionId);
    if (
      match?.tutorExerciseStatus === "READY" ||
      match?.tutorExerciseStatus === "COMPLETED" ||
      match?.tutorExerciseStatus === "FAILED"
    ) {
      setLocalBuildingSessionId(null);
    }
  }, [reviews, localBuildingSessionId]);

  useEffect(() => {
    if (!activeBuildingSessionId) return;

    const channelName = `session-${activeBuildingSessionId}`;
    const channel = pusherClient.subscribe(channelName);

    const onCompleted = () => {
      setLocalBuildingSessionId(null);
      router.refresh();
    };

    channel.bind("tutor-exercise:completed", onCompleted);

    return () => {
      channel.unbind("tutor-exercise:completed", onCompleted);
      pusherClient.unsubscribe(channelName);
    };
  }, [activeBuildingSessionId, router]);

  const handleGenerateWorkout = (sessionId: string) => {
    setWorkoutError(null);
    setLocalBuildingSessionId(sessionId);
    startTransition(async () => {
      const res = await invokeTutorExercise({ sessionId });
      if (!res.ok) {
        setLocalBuildingSessionId(null);
        setWorkoutError(res.error);
        return;
      }
      router.refresh();
    });
  };

  const filteredByMode = useMemo(() => {
    if (modeFilter === "ALL") return reviews;
    return reviews.filter((r) => r.mode === modeFilter);
  }, [reviews, modeFilter]);

  // Filtered list used by both the mobile single-item deck and the desktop table
  const mobileDeckList = useMemo(() => {
    const q = globalFilter.trim().toLowerCase();
    if (!q) return filteredByMode;
    return filteredByMode.filter(
      (r) =>
        (r.topic || "").toLowerCase().includes(q) ||
        (r.mode || "").toLowerCase().includes(q) ||
        (r.topWeakness || "").toLowerCase().includes(q),
    );
  }, [filteredByMode, globalFilter]);

  // Keep selectedId in sync with active filters
  useEffect(() => {
    if (mobileDeckList.length === 0) return;
    if (!mobileDeckList.some((r) => r.id === selectedId)) {
      setSelectedId(mobileDeckList[0].id);
    }
  }, [mobileDeckList, selectedId]);

  const selectedDeckIndex = useMemo(() => {
    const idx = mobileDeckList.findIndex((r) => r.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [mobileDeckList, selectedId]);

  const selectedReview = useMemo(
    () =>
      mobileDeckList[selectedDeckIndex] ??
      reviews.find((r) => r.id === selectedId) ??
      reviews[0] ??
      null,
    [mobileDeckList, selectedDeckIndex, reviews, selectedId],
  );

  const handleStepMobileDeck = (delta: -1 | 1) => {
    if (mobileDeckList.length <= 1) return;
    const nextIdx = Math.max(
      0,
      Math.min(mobileDeckList.length - 1, selectedDeckIndex + delta),
    );
    setSelectedId(mobileDeckList[nextIdx].id);
  };

  const columns = useMemo<ColumnDef<UserReviewListItem>[]>(
    () => [
      {
        accessorKey: "topic",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-slate-500 uppercase hover:text-slate-900"
          >
            <span>Session</span>
            <ArrowUpDown className="h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => {
          const item = row.original;
          const dateStr = new Date(item.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });
          return (
            <div className="min-w-[210px] py-0.5">
              <div className="text-sm font-black text-slate-900">
                {item.topic || "Live Conversation Practice"}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-400">
                <span className="rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-black text-indigo-700 uppercase">
                  {MODE_LABELS[item.mode] || item.mode}
                </span>
                <span>•</span>
                <span suppressHydrationWarning>{dateStr}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-0.5">
                  <Clock className="h-3 w-3" />
                  {Math.max(1, Math.round(item.duration / 60))}m
                </span>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "overallScore",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-slate-500 uppercase hover:text-slate-900"
          >
            <span>Overall</span>
            <ArrowUpDown className="h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => {
          const item = row.original;
          if (!item.isReady) {
            return (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-black text-amber-700">
                <Loader2 className="h-3 w-3 animate-spin" />
                Baking
              </span>
            );
          }
          const g = getAlphaGrade(item.overallScore);
          return (
            <span
              className={`inline-flex min-w-[48px] items-center justify-center rounded-xl border border-b-[3px] px-3 py-1 text-sm font-black ${g.pill}`}
            >
              {g.letter}
            </span>
          );
        },
      },
      {
        accessorKey: "grammarScore",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-slate-500 uppercase hover:text-slate-900"
          >
            <span>Grammar</span>
            <ArrowUpDown className="h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => <GradeCell value={row.original.grammarScore} />,
      },
      {
        accessorKey: "vocabScore",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-slate-500 uppercase hover:text-slate-900"
          >
            <span>Vocab</span>
            <ArrowUpDown className="h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => <GradeCell value={row.original.vocabScore} />,
      },
      {
        accessorKey: "pronunciationScore",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-slate-500 uppercase hover:text-slate-900"
          >
            <span>Speech</span>
            <ArrowUpDown className="h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => (
          <GradeCell value={row.original.pronunciationScore} />
        ),
      },
      {
        accessorKey: "fluencyScore",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-slate-500 uppercase hover:text-slate-900"
          >
            <span>Fluency</span>
            <ArrowUpDown className="h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => <GradeCell value={row.original.fluencyScore} />,
      },
      {
        accessorKey: "topWeakness",
        header: () => (
          <span className="text-[11px] font-black tracking-wider text-slate-500 uppercase">
            Key Focus &amp; Fixes
          </span>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="max-w-[230px]">
              <p className="truncate text-xs font-bold text-slate-700">
                {item.topWeakness ||
                  (item.isReady ? "Solid overall structure" : "Analyzing...")}
              </p>
              {item.isReady && (
                <p className="mt-0.5 text-[11px] font-semibold text-slate-400">
                  {item.mistakesCount} fixes • {item.vocabUpgradesCount}{" "}
                  upgrades
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Open</span>,
        cell: ({ row }) => {
          const item = row.original;
          const isThisBuilding =
            item.tutorExerciseStatus === "BUILDING" ||
            localBuildingSessionId === item.id;

          return (
            <div className="flex items-center justify-end gap-2">
              {isThisBuilding && (
                <span className="inline-flex items-center gap-1 rounded-xl border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[10px] font-black text-violet-700">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Workout</span>
                </span>
              )}
              {(item.tutorExerciseStatus === "READY" ||
                item.tutorExerciseStatus === "COMPLETED") &&
                item.tutorExerciseId && (
                  <Link
                    href={`/conversation/exercise/${item.tutorExerciseId}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 rounded-xl border border-b-[3px] border-violet-700 bg-gradient-to-b from-violet-500 to-purple-600 px-2.5 py-1.5 text-[11px] font-black text-white shadow-2xs transition hover:brightness-105"
                  >
                    <Dumbbell className="h-3 w-3" />
                    <span>
                      {item.tutorExerciseStatus === "COMPLETED"
                        ? "Done"
                        : "Play"}
                    </span>
                  </Link>
                )}

              <Link
                href={`/conversation/${item.id}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 rounded-xl border-b-[3px] border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-3.5 py-2 text-xs font-black text-white shadow-2xs transition hover:brightness-105 active:translate-y-0.5 active:border-b-0 whitespace-nowrap"
              >
                <span>{item.isReady ? "Open" : "Status"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          );
        },
      },
    ],
    [localBuildingSessionId],
  );

  const table = useReactTable({
    data: filteredByMode,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, filterValue) => {
      const q = String(filterValue).toLowerCase();
      const r = row.original;
      return (
        (r.topic || "").toLowerCase().includes(q) ||
        (r.mode || "").toLowerCase().includes(q) ||
        (r.topWeakness || "").toLowerCase().includes(q)
      );
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 8,
      },
    },
  });

  if (reviews.length === 0) {
    return (
      <div className="rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md">
          <Sparkles className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-black text-slate-900 sm:text-2xl">
          No Conversation Reviews Yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-xs font-medium text-slate-500 sm:text-sm">
          Complete your first 3-minute live AI conversation to unlock a full
          grammar, vocabulary, and pronunciation breakdown!
        </p>
        <Link
          href="/conversation"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-7 py-3.5 text-sm font-black text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-105"
        >
          <span>Start 3-Minute Conversation</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const selectedGrade = getAlphaGrade(selectedReview?.overallScore ?? null);
  const gGrade = getAlphaGrade(selectedReview?.grammarScore ?? null);
  const vGrade = getAlphaGrade(selectedReview?.vocabScore ?? null);
  const sGrade = getAlphaGrade(selectedReview?.pronunciationScore ?? null);
  const fGrade = getAlphaGrade(selectedReview?.fluencyScore ?? null);

  const selectedExerciseStatus =
    selectedReview && localBuildingSessionId === selectedReview.id
      ? "BUILDING"
      : (selectedReview?.tutorExerciseStatus ?? null);

  const isAnotherSessionBuilding = Boolean(
    activeBuildingSessionId &&
      selectedReview &&
      activeBuildingSessionId !== selectedReview.id,
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* =====================================================================
          MOBILE SINGLE-SESSION DECK BAR (md:hidden)
          Lets mobile users filter & step through sessions 1-by-1 in place
          ===================================================================== */}
      <div className="space-y-2.5 rounded-2xl border-2 border-b-4 border-slate-200/90 border-b-slate-300 bg-white p-3 shadow-sm md:hidden">
        {/* Horizontal Scrollable Mode Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FILTER_MODE_KEYS.map((modeKey) => {
            const active = modeFilter === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                onClick={() => setModeFilter(modeKey)}
                className={`shrink-0 rounded-xl px-3 py-1 text-[11px] font-black whitespace-nowrap transition ${
                  active
                    ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                    : "border border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {MODE_LABELS[modeKey]}
              </button>
            );
          })}
        </div>

        {/* Prev / Session X of Y / Next Stepper */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
          <button
            type="button"
            onClick={() => handleStepMobileDeck(-1)}
            disabled={selectedDeckIndex <= 0}
            className="inline-flex items-center gap-1 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-700 transition active:translate-y-0.5 active:border-b-0 disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Newer</span>
          </button>

          <div className="text-center">
            <span className="block text-[10px] font-black tracking-wider text-blue-600 uppercase">
              Session {mobileDeckList.length > 0 ? selectedDeckIndex + 1 : 0} of{" "}
              {mobileDeckList.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleStepMobileDeck(1)}
            disabled={selectedDeckIndex >= mobileDeckList.length - 1}
            className="inline-flex items-center gap-1 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-700 transition active:translate-y-0.5 active:border-b-0 disabled:opacity-35"
          >
            <span>Older</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* =====================================================================
          1. BRIGHT, HIGH-CONTRAST 3D SPOTLIGHT CARD
          ===================================================================== */}
      {selectedReview ? (
        <div className="group relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/95 border-b-slate-300 bg-white shadow-xl sm:rounded-[2rem]">
          {/* Vibrant Top Accent Ribbon */}
          <div className="h-2 w-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-600" />

          <div className="p-4 sm:p-8">
            <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12 lg:gap-8">
              {/* Left Showcase (7 cols) */}
              <div className="space-y-3.5 sm:space-y-4 lg:col-span-7">
                {/* Side-by-side Grade Shield + Title (No empty gap on mobile!) */}
                <div className="flex items-center gap-3.5 sm:gap-5">
                  <div className="relative shrink-0">
                    <div
                      className={`flex h-16 w-16 -rotate-2 flex-col items-center justify-center rounded-2xl border-b-[5px] shadow-md transition-transform duration-300 group-hover:rotate-0 sm:h-24 sm:w-24 sm:rounded-3xl sm:border-b-[6px] ${selectedGrade.heroEmblem}`}
                    >
                      {selectedReview.isReady ? (
                        <>
                          <span className="text-2xl font-black leading-none tracking-tight sm:text-4xl">
                            {selectedGrade.letter}
                          </span>
                          <span className="mt-0.5 text-[8px] font-black tracking-wider uppercase opacity-90 sm:mt-1 sm:text-[10px]">
                            {selectedGrade.tier}
                          </span>
                        </>
                      ) : (
                        <Loader2 className="h-6 w-6 animate-spin text-amber-500 sm:h-8 sm:w-8" />
                      )}
                    </div>
                    {selectedReview.isReady && (
                      <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-slate-950 shadow-xs sm:h-7 sm:w-7">
                        <Crown className="h-2.5 w-2.5 fill-current sm:h-3.5 sm:w-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-black tracking-wider text-indigo-700 uppercase">
                        {MODE_LABELS[selectedReview.mode] || selectedReview.mode}{" "}
                        • {selectedReview.level}
                      </span>

                      <span
                        suppressHydrationWarning
                        className="text-[11px] font-bold text-slate-400 sm:text-xs"
                      >
                        {new Date(selectedReview.createdAt).toLocaleDateString(
                          "en-US",
                          { month: "short", day: "numeric", year: "numeric" },
                        )}
                      </span>

                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-slate-400">
                        • <Clock className="h-3 w-3" />
                        {Math.max(1, Math.round(selectedReview.duration / 60))}m
                      </span>
                    </div>

                    <h2 className="line-clamp-2 text-lg font-black tracking-tight text-slate-900 sm:text-2xl md:text-3xl">
                      {selectedReview.topic || "Live Conversation Practice"}
                    </h2>
                  </div>
                </div>

                {/* Summary */}
                <p className="line-clamp-3 text-xs font-semibold leading-relaxed text-slate-600 sm:text-sm">
                  {selectedReview.summary ||
                    (selectedReview.isReady
                      ? "Open this session to review your grammar fixes and practice your pronunciation."
                      : "Your AI report is currently baking in the background.")}
                </p>

                {/* Highlight Chips */}
                {selectedReview.isReady &&
                  (selectedReview.topWeakness || selectedReview.topUpgrade) && (
                    <div className="flex flex-wrap gap-2">
                      {selectedReview.topWeakness && (
                        <div className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-extrabold text-rose-800 sm:text-xs">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                          <span className="truncate">
                            Focus: {selectedReview.topWeakness}
                          </span>
                        </div>
                      )}

                      {selectedReview.topUpgrade && (
                        <div className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800 sm:text-xs">
                          <BookOpen className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span className="truncate">
                            Upgrade: {selectedReview.topUpgrade.better}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
              </div>

              {/* Right 3D Grade Board & Action (5 cols — compact on mobile!) */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-slate-200/80 bg-slate-50/90 p-3.5 sm:gap-4 sm:rounded-3xl sm:p-5 lg:col-span-5">
                <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-slate-500 uppercase">
                  <span className="flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-amber-500" />
                    Skill Scorecard
                  </span>
                  <span className="text-slate-600">
                    {selectedReview.mistakesCount} Fixes •{" "}
                    {selectedReview.vocabUpgradesCount} Upgrades
                  </span>
                </div>

                {/* Compact 4-Column Sub-Grade Strip */}
                <div className="grid grid-cols-4 gap-1.5 text-center sm:gap-2.5">
                  {[
                    { label: "Grammar", meta: gGrade },
                    { label: "Vocab", meta: vGrade },
                    { label: "Speech", meta: sGrade },
                    { label: "Fluency", meta: fGrade },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className={`rounded-xl border border-b-[3px] px-1.5 py-1.5 sm:rounded-2xl sm:py-2.5 ${m.meta.pill}`}
                    >
                      <span className="block text-[8px] font-black tracking-wider uppercase opacity-80 sm:text-[9px]">
                        {m.label}
                      </span>
                      <span className="mt-0.5 block text-base font-black leading-tight sm:text-xl">
                        {m.meta.letter}
                      </span>
                    </div>
                  ))}
                </div>

                {!selectedReview.isReady ? (
                  <Link
                    href={`/conversation/${selectedReview.id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-xs font-black text-white shadow-md shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:py-3.5 sm:text-sm"
                  >
                    <span>Check Report Status</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : !selectedReview.hasUserReviewed ? (
                  <div className="space-y-1.5">
                    <Link
                      href={`/conversation/${selectedReview.id}`}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-xs font-black text-white shadow-md shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:py-3.5 sm:text-sm"
                    >
                      <span>Open Interactive AI Review</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <p className="text-center text-[10px] font-bold text-slate-400 sm:text-[11px]">
                      Complete your AI Review to unlock the 3-Min Workout
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(selectedExerciseStatus === "READY" ||
                      selectedExerciseStatus === "COMPLETED") &&
                    selectedReview.tutorExerciseId ? (
                      <Link
                        href={`/conversation/exercise/${selectedReview.tutorExerciseId}`}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-violet-800 bg-gradient-to-b from-violet-500 to-purple-600 px-5 py-3 text-xs font-black text-white shadow-md shadow-violet-500/25 transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:py-3.5 sm:text-sm"
                      >
                        {selectedExerciseStatus === "COMPLETED" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                        ) : (
                          <Dumbbell className="h-4 w-4 text-amber-300" />
                        )}
                        <span>
                          {selectedExerciseStatus === "COMPLETED"
                            ? "Replay 3-Min AI Workout"
                            : "Start 3-Min AI Workout"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    ) : selectedExerciseStatus === "BUILDING" ? (
                      <button
                        type="button"
                        disabled
                        className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-3 text-xs font-black text-violet-700 sm:py-3.5 sm:text-sm"
                      >
                        <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
                        <span>Building 3-Min AI Workout...</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isPending || isAnotherSessionBuilding}
                        onClick={() => handleGenerateWorkout(selectedReview.id)}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-gradient-to-b from-indigo-500 to-violet-600 px-5 py-3 text-xs font-black text-white shadow-md shadow-indigo-500/25 transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 disabled:cursor-not-allowed disabled:opacity-50 sm:py-3.5 sm:text-sm"
                      >
                        <Dumbbell className="h-4 w-4 text-amber-300" />
                        <span>
                          {isAnotherSessionBuilding
                            ? "Another Workout is Building..."
                            : "Generate 3-Min AI Workout"}
                        </span>
                      </button>
                    )}

                    {workoutError && (
                      <p className="text-center text-[11px] font-bold text-rose-600">
                        {workoutError}
                      </p>
                    )}

                    <Link
                      href={`/conversation/${selectedReview.id}`}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white py-2 text-xs font-black text-slate-700 transition hover:border-sky-300 hover:text-blue-600"
                    >
                      <span>Revisit AI Review</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border-2 border-b-4 border-slate-200 bg-white p-8 text-center text-sm font-bold text-slate-500">
          No sessions match this mode filter.
        </div>
      )}

      {/* =====================================================================
          2. DESKTOP TANSTACK TABLE CARD (hidden on mobile; md:block)
          ===================================================================== */}
      <div className="hidden overflow-hidden rounded-[2rem] border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white shadow-md md:block">
        {/* Table Toolbar */}
        <div className="flex flex-col justify-between gap-4 border-b-2 border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {FILTER_MODE_KEYS.map((modeKey) => {
              const active = modeFilter === modeKey;
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => setModeFilter(modeKey)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                    active
                      ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {MODE_LABELS[modeKey]}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search topic or grammar focus..."
              className="w-full rounded-2xl border-2 border-slate-200 bg-white py-2 pr-4 pl-10 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="border-b-2 border-slate-200/80 bg-slate-100/80"
                >
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-5 py-3.5">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody className="divide-y divide-slate-200/60">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-6 py-10 text-center text-sm font-bold text-slate-400"
                  >
                    No sessions match your filter.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row, idx) => {
                  const isSelected = row.original.id === selectedReview?.id;
                  const isEvenRow = idx % 2 === 1;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedId(row.original.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-sky-100/70 ring-2 ring-inset ring-sky-400/50"
                          : isEvenRow
                            ? "bg-slate-100/75 hover:bg-sky-50/60"
                            : "bg-white hover:bg-sky-50/60"
                      }`}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-5 py-4 align-middle">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-slate-100 bg-slate-50 px-6 py-4">
          <span className="text-xs font-bold text-slate-500">
            Showing{" "}
            <strong className="font-black text-slate-900">
              {table.getRowModel().rows.length}
            </strong>{" "}
            of{" "}
            <strong className="font-black text-slate-900">
              {table.getFilteredRowModel().rows.length}
            </strong>{" "}
            sessions • Click any row to spotlight above
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>

            <span className="px-2 text-xs font-black text-slate-600">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {Math.max(1, table.getPageCount())}
            </span>

            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}