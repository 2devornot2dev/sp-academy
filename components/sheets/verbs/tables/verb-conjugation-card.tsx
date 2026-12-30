"use client";

import React from "react";
import { Check, Mic, Volume2 } from "lucide-react";
import type { VerbRow, VerbTable } from "@/lib/schema/sheet-generation";
import { joinPhrase, type TableTheme } from "./table-utils";
import { TipStrip, type VerbTip } from "./tip-strip";

interface VerbConjugationCardProps {
  cardRef: React.RefObject<HTMLDivElement | null>;
  setRowRef: (rowId: string, el: HTMLDivElement | null) => void;
  table: VerbTable;
  rows: VerbRow[];
  theme: TableTheme;
  tips: VerbTip[];
  clickedRowIds: Record<string, boolean>;
  rowScores: Record<string, number>;
  syncedRowId: string | null;
  heardRowCount: number;
  allRowsClicked: boolean;
  isPartialTouch: boolean;
  isLast: boolean;
  onScrollHeader: () => void;
  onRowActivate: (row: VerbRow, phrase: string) => void;
  onOpenTry: (row: VerbRow) => void;
  onPlayAll: () => void;
}

export function VerbConjugationCard({
  cardRef,
  setRowRef,
  rows,
  theme,
  tips,
  clickedRowIds,
  rowScores,
  syncedRowId,
  heardRowCount,
  allRowsClicked,
  isPartialTouch,
  isLast,
  onScrollHeader,
  onRowActivate,
  onOpenTry,
  onPlayAll,
}: VerbConjugationCardProps) {
  return (
    <div
      ref={cardRef}
      className={`flex min-h-0 flex-1 scroll-mt-3 scroll-mb-28 flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-2xs sm:rounded-3xl dark:bg-zinc-900 ${theme.panel}`}
    >
      <div
        onClick={onScrollHeader}
        className={`flex shrink-0 cursor-pointer flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 md:cursor-default dark:border-zinc-800 ${theme.head}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-black tracking-wider text-slate-700 uppercase sm:text-[11px] dark:text-zinc-200">
            {allRowsClicked ? (
              <>
                <span className="md:hidden">
                  {isPartialTouch || isLast
                    ? "All words heard — tap Drills below!"
                    : "All words heard — ready for Plurals!"}
                </span>
                <span className="hidden md:inline">
                  All words heard — ready to continue!
                </span>
              </>
            ) : (
              <>
                <span className="md:hidden">
                  {isPartialTouch || isLast
                    ? "Tap each word below to listen"
                    : "Tap each word below to unlock Plurals"}
                </span>
                <span className="hidden md:inline">
                  Tap each word below to unlock Next
                </span>
              </>
            )}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black transition ${
              allRowsClicked
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
            }`}
          >
            {allRowsClicked ? (
              <Check className="h-3 w-3 stroke-[3]" />
            ) : (
              <Volume2 className="h-3 w-3" />
            )}
            <span>
              {heardRowCount}/{rows.length} heard
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlayAll();
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black transition ${theme.soft}`}
        >
          <Volume2 className="h-3.5 w-3.5" />
          Play all
        </button>
      </div>

      <div className="flex flex-1 flex-col divide-y divide-slate-100 dark:divide-zinc-800">
        {rows.map((row) => {
          const score = rowScores[row.id];
          const phrase = joinPhrase(row.subject, row.conjugation);
          const passed = typeof score === "number" && score >= 80;
          const isHeard = Boolean(
            clickedRowIds[row.id] || typeof score === "number",
          );
          const isSelected = syncedRowId === row.id;

          return (
            <div
              key={row.id}
              ref={(el) => setRowRef(row.id, el)}
              role="button"
              tabIndex={0}
              onClick={() => onRowActivate(row, phrase)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onRowActivate(row, phrase);
                }
              }}
              className={`grid min-h-[54px] flex-1 scroll-mb-28 cursor-pointer grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 transition sm:grid-cols-[84px_112px_1fr_auto] sm:gap-4 sm:py-0 ${
                isSelected
                  ? theme.highlight
                  : isHeard
                    ? "bg-emerald-50/25 hover:bg-emerald-50/45 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/35"
                    : "hover:bg-slate-50/80 dark:hover:bg-zinc-800/50"
              }`}
            >
              <div className="min-w-0 sm:hidden">
                <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                  <span className="font-serif text-sm font-medium text-slate-500 dark:text-zinc-400">
                    {row.subject}
                  </span>
                  <span
                    className={`font-serif text-lg font-black italic ${theme.text}`}
                  >
                    {row.conjugation}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-400 dark:text-zinc-500">
                  {row.translation}
                </p>
              </div>

              <span className="hidden text-right font-serif text-lg font-medium text-slate-500 sm:block dark:text-zinc-400">
                {row.subject}
              </span>
              <span
                className={`hidden font-serif text-2xl font-black italic sm:block ${theme.text}`}
              >
                {row.conjugation}
              </span>
              <span className="hidden truncate border-l border-slate-200/80 pl-4 text-sm font-semibold text-slate-500 sm:block dark:border-zinc-800 dark:text-zinc-400">
                {row.translation}
              </span>

              <div className="flex shrink-0 items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRowActivate(row, phrase);
                  }}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-full transition ${
                    isHeard
                      ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:hover:bg-emerald-500/30"
                      : `${theme.soft} ring-2 ring-amber-300/70 dark:ring-amber-500/50`
                  }`}
                  title={`Hear "${phrase}"`}
                  aria-label={`Hear ${phrase}`}
                >
                  <Volume2 className="h-4 w-4" />
                  {isHeard ? (
                    <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-zinc-900">
                      <Check className="h-2 w-2 stroke-[4]" />
                    </span>
                  ) : (
                    <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 animate-pulse rounded-full bg-amber-400 ring-2 ring-white dark:ring-zinc-900" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenTry(row);
                  }}
                  className={`inline-flex h-9 w-[72px] items-center justify-center gap-1 rounded-full border text-xs font-black transition ${
                    passed
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-700"
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  {typeof score === "number" ? `${score}%` : "Try"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <TipStrip tips={tips} theme={theme} />
    </div>
  );
}