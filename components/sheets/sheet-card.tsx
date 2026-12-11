// components/sheets/sheet-card.tsx
"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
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
  stepNumber,
  userResult,
  isCompleted,
  isLockedByPrev,
  isSelected,
  onSelect,
  delay = 0,
}: {
  sheet: EnrichedSheetItem;
  stepNumber: number;
  userResult: any;
  isCompleted: boolean;
  isLockedByPrev: boolean;
  isSelected: boolean;
  onSelect: () => void;
  delay?: number;
}) {
  const isBook = sheet.type === "BOOK";
  const isReady = sheet.status === "READY";
  const isPending = sheet.status === "PENDING";

  const category = formatOneWordCategory(sheet);
  const { tense, meanings } = extractSheetDisplayInfo(sheet);

  // Clean headline: "avoir & être" for verbs, or title for books (never truncates!)
  const cleanHeadline =
    sheet.type === "VERBS" && sheet.targets.length > 0
      ? sheet.targets.join(" & ")
      : sheet.title;

  const meaningsSubtitle =
    meanings.length > 0 ? `“${meanings.join(" & ")}”` : null;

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

  return (
    <Reveal
      y={18}
      delay={delay}
      className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[6px] bg-white p-5 transition-all duration-200 ${
        isSelected
          ? isBook
            ? "border-purple-500 border-b-purple-700 ring-4 ring-purple-500/15 shadow-md"
            : "border-blue-500 border-b-blue-700 ring-4 ring-sky-500/15 shadow-md"
          : isCompleted
            ? "border-emerald-300 border-b-emerald-500 shadow-xs hover:-translate-y-0.5"
            : isReady && !isLockedByPrev
              ? "border-slate-200 border-b-slate-300 shadow-xs hover:-translate-y-0.5 hover:border-blue-300"
              : "border-slate-200 border-b-slate-300 opacity-75"
      }`}
    >
      <div onClick={onSelect}>
        {/* 1. TOP ROW: Type + One-Word Category Badge Left | Status Badge Right */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-black tracking-wider uppercase ${
                isBook
                  ? "border-purple-200 bg-purple-50 text-purple-700"
                  : "border-sky-200 bg-sky-50 text-blue-700"
              }`}
            >
              {isBook ? (
                <BookOpen className="h-3 w-3" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              <span>{category}</span>
            </span>

            <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-extrabold text-slate-600 uppercase">
              {tense}
            </span>
          </div>

          {isCompleted ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Done</span>
              {typeof dispScore === "number" &&
                typeof dispTotal === "number" && (
                  <span>
                    ({dispScore}/{dispTotal})
                  </span>
                )}
            </span>
          ) : isPending ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-black text-amber-700">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Baking</span>
            </span>
          ) : isLockedByPrev ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-black text-slate-500">
              <Lock className="h-3 w-3" />
              <span>Locked</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-black text-sky-700">
              <Clock className="h-3 w-3" />
              <span>To Do</span>
            </span>
          )}
        </div>

        {/* 2. MIDDLE: Step Eyebrow + Big Clean Headline (Never Truncates!) + Meanings */}
        <div className="mt-4">
          <span className="text-[11px] font-black tracking-wider text-slate-400 uppercase">
            Step #{stepNumber} • {isBook ? "Story Book" : "Verb Sheet"}
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
            <h3 className="font-serif text-2xl font-black italic tracking-tight text-slate-900">
              {cleanHeadline}
            </h3>
            {meaningsSubtitle && (
              <span className="text-xs font-semibold italic text-slate-400">
                — {meaningsSubtitle}
              </span>
            )}
          </div>
        </div>

        {/* 3. MINI 3-STEP CHECKLIST ROW */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 p-2 text-[11px] font-bold">
          <div
            className={`flex items-center gap-1 ${
              drillsDone ? "text-emerald-700" : "text-slate-400"
            }`}
          >
            <Check className="h-3 w-3 shrink-0 stroke-[3]" />
            <span className="truncate">1. Drills</span>
          </div>
          <div
            className={`flex items-center gap-1 ${
              aiDone ? "text-indigo-700" : "text-slate-400"
            }`}
          >
            <Headphones className="h-3 w-3 shrink-0" />
            <span className="truncate">2. AI Coach</span>
          </div>
          <div
            className={`flex items-center gap-1 ${
              photoDone ? "text-emerald-700" : "text-slate-400"
            }`}
          >
            <Camera className="h-3 w-3 shrink-0" />
            <span className="truncate">3. Paper</span>
          </div>
        </div>
      </div>

      {/* 4. FOOTER ACTION BUTTON */}
      <div className="mt-4 border-t border-slate-100 pt-3.5">
        {isLockedByPrev ? (
          <button
            type="button"
            disabled
            className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border-b-4 border-slate-300 bg-slate-100 px-4 py-2.5 text-xs font-black text-slate-400"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Complete Step #{stepNumber - 1} First</span>
          </button>
        ) : isReady ? (
          <Link
            href={`/sheets/${sheet.id}`}
            onClick={(e) => e.stopPropagation()}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-2.5 text-xs font-black transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 ${
              isCompleted
                ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950 shadow-xs"
                : isBook
                  ? "border-purple-800 bg-gradient-to-b from-purple-500 to-indigo-600 text-white shadow-xs"
                  : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-xs"
            }`}
          >
            <span>{isCompleted ? "Review My Sheet" : "Start Sheet"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border-b-4 border-slate-300 bg-slate-100 px-4 py-2.5 text-xs font-black text-slate-400"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Baking Sheet...</span>
          </button>
        )}
      </div>
    </Reveal>
  );
}