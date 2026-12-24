// components/sheets/sheet-card.tsx
"use client";

import React from "react";
import {
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Headphones,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import type { UserSheets } from "@/app/actions/spoon-sheet-actions";
import { Reveal } from "@/components/ui/misc/reveal";
import {
  extractSheetDisplayInfo,
  formatOneWordCategory,
} from "./sheet-primary-hero";

export type EnrichedSheetItem = UserSheets[number];

export function SheetCard({
  sheet,
  userResult,
  isCompleted,
  isLockedByPrev,
  isSelected,
  onSelect,
  delay = 0,
}: {
  sheet: EnrichedSheetItem;
  userResult: any;
  isCompleted: boolean;
  isLockedByPrev: boolean;
  isSelected: boolean;
  onSelect: () => void;
  delay?: number;
}) {
  const isBook = sheet.type === "BOOK";
  const isPending = sheet.status === "PENDING";

  const category = formatOneWordCategory(sheet);
  const { tense, headline, meanings } = extractSheetDisplayInfo(sheet);

  const resJson = (userResult?.result ?? {}) as {
    answers?: Record<string, string>;
    aiShared?: boolean;
    photoVerified?: boolean;
    photoScore?: number;
    photoTotal?: number;
    digitalScore?: number;
    digitalTotal?: number;
    score?: number;
    total?: number;
  };

  const dispScore =
    resJson.photoScore ?? resJson.digitalScore ?? resJson.score;
  const dispTotal =
    resJson.photoTotal ?? resJson.digitalTotal ?? resJson.total;

  const drillsDone = Boolean(
    userResult?.drillsCompleted ||
      resJson.aiShared ||
      Object.keys(resJson.answers || {}).length > 0 ||
      isCompleted,
  );
  const aiDone = Boolean(
    userResult?.aiReviewCompleted || resJson.aiShared || isCompleted,
  );
  const photoDone = Boolean(
    userResult?.photoVerified || resJson.photoVerified,
  );

  const access = (sheet as any).sheetAccess as
    | {
        isPathLocked: boolean;
        touch1Done: boolean;
        touch2Done: boolean;
        milestoneIndex: number;
      }
    | undefined;
  const touch1Done = Boolean(access?.touch1Done || isCompleted);
  const touch2Done = Boolean(access?.touch2Done || isCompleted);
  const milestoneIndex = access?.milestoneIndex ?? sheet.orderIndex ?? 1;

  return (
    <Reveal y={12} delay={delay}>
      <button
        type="button"
        onClick={onSelect}
        className={`group flex w-full flex-col justify-between rounded-2xl border-2 border-b-4 p-3.5 text-left transition-all duration-150 ${
          isSelected
            ? isBook
              ? "border-purple-500 border-b-purple-700 bg-purple-50/30 ring-4 ring-purple-500/15 dark:border-purple-400 dark:border-b-purple-700 dark:bg-purple-950/35 dark:ring-purple-500/20"
              : "border-emerald-500 border-b-emerald-700 bg-emerald-50/30 ring-4 ring-emerald-500/15 dark:border-emerald-400 dark:border-b-emerald-700 dark:bg-emerald-950/35 dark:ring-emerald-500/20"
            : isCompleted
              ? "border-emerald-200 border-b-emerald-400 bg-white hover:-translate-y-0.5 hover:border-emerald-400 dark:border-emerald-500/35 dark:border-b-emerald-700 dark:bg-zinc-900 dark:hover:border-emerald-400"
              : isLockedByPrev
                ? "border-slate-200 bg-slate-50/70 opacity-70 dark:border-zinc-800 dark:bg-zinc-950/70"
                : "border-slate-200 border-b-slate-300 bg-white hover:-translate-y-0.5 hover:border-emerald-300 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-900 dark:hover:border-emerald-500/50"
        }`}
      >
        {/* Top Row: Category + Tense Left | Status Right */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black tracking-wider uppercase ${
                isBook
                  ? "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
              }`}
            >
              {isBook ? (
                <BookOpen className="h-2.5 w-2.5" />
              ) : (
                <Sparkles className="h-2.5 w-2.5" />
              )}
              <span>{category}</span>
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase dark:text-zinc-500">
              {tense}
            </span>
          </div>

          {isCompleted ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {typeof dispScore === "number" && typeof dispTotal === "number"
                ? `${dispScore}/${dispTotal}`
                : "Done"}
            </span>
          ) : isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500 dark:text-amber-400" />
          ) : isLockedByPrev ? (
            <Lock className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
          ) : (
            <Clock className="h-3.5 w-3.5 text-teal-500 dark:text-teal-400" />
          )}
        </div>

        {/* Middle Row: Clean Serif Headline + Meanings */}
        <div className="mt-2.5 w-full">
          <h3 className="truncate font-serif text-lg font-black italic tracking-tight text-slate-900 dark:text-zinc-100">
            {headline}
          </h3>
          {meanings.length > 0 && (
            <p className="truncate text-[11px] font-medium italic text-slate-400 dark:text-zinc-500">
              &ldquo;{meanings.join(" & ")}&rdquo;
            </p>
          )}
        </div>

        {/* Bottom Micro-Status Dots */}
        <div className="mt-2.5 flex w-full items-center justify-between border-t border-slate-100 pt-2 text-[10px] font-bold dark:border-zinc-800">
          {!isBook ? (
            isLockedByPrev ? (
              <span className="inline-flex items-center gap-1 text-slate-400 dark:text-zinc-500">
                <Lock className="h-3 w-3" />
                <span>
                  {milestoneIndex > 22
                    ? "Post-M22"
                    : `Milestone ${milestoneIndex}`}
                </span>
              </span>
            ) : (
              <div className="flex items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-0.5 ${
                    touch1Done
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-300 dark:text-zinc-600"
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                  <span>P1</span>
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 ${
                    touch2Done
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-300 dark:text-zinc-600"
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                  <span>P2</span>
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 ${
                    isCompleted
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-300 dark:text-zinc-600"
                  }`}
                >
                  <Camera className="h-3 w-3" />
                  <span>P3</span>
                </span>
              </div>
            )
          ) : (
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-0.5 ${
                  drillsDone
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-300 dark:text-zinc-600"
                }`}
              >
                <Check className="h-3 w-3 stroke-[3]" />
                <span>Drills</span>
              </span>
              <span
                className={`inline-flex items-center gap-0.5 ${
                  aiDone
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-300 dark:text-zinc-600"
                }`}
              >
                <Headphones className="h-3 w-3" />
                <span>AI</span>
              </span>
              <span
                className={`inline-flex items-center gap-0.5 ${
                  photoDone
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-300 dark:text-zinc-600"
                }`}
              >
                <Camera className="h-3 w-3" />
                <span>Paper</span>
              </span>
            </div>
          )}

          {isSelected && (
            <span
              className={`text-[10px] font-black uppercase ${
                isBook
                  ? "text-purple-600 dark:text-purple-300"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              Viewing
            </span>
          )}
        </div>
      </button>
    </Reveal>
  );
}