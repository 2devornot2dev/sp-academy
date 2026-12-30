"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Check, Lock, Volume2 } from "lucide-react";
import type { VerbTable } from "@/lib/schema/sheet-generation";
import { TABLE_THEMES, type TableTheme } from "./table-utils";

interface TableGroupTabsProps {
  tables: VerbTable[];
  effectiveViewIdx: number;
  isTableHeard: (t: VerbTable) => boolean;
  tabLabel: (t: VerbTable) => string;
  onSelectView: (idx: number) => void;
}

export function TableGroupTabs({
  tables,
  effectiveViewIdx,
  isTableHeard,
  tabLabel,
  onSelectView,
}: TableGroupTabsProps) {
  return (
    <div
      role="tablist"
      className="flex shrink-0 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-zinc-950"
    >
      {tables.map((t, i) => {
        const active = i === effectiveViewIdx;
        const completed = isTableHeard(t);
        const unlocked =
          i <= effectiveViewIdx || tables.slice(0, i).every(isTableHeard);

        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            disabled={!unlocked}
            aria-selected={active}
            title={
              unlocked
                ? undefined
                : `Listen to all words in ${tabLabel(tables[i - 1])} first`
            }
            onClick={() => {
              if (unlocked) onSelectView(i);
            }}
            className={`flex flex-1 flex-wrap items-center justify-center gap-x-2 rounded-xl px-2.5 py-1.5 transition sm:px-3 ${
              active
                ? "bg-white shadow-sm dark:bg-zinc-800"
                : unlocked
                  ? "hover:bg-white/60 dark:hover:bg-zinc-800/60"
                  : "cursor-not-allowed opacity-55"
            }`}
          >
            {!unlocked ? (
              <Lock className="h-3 w-3 shrink-0 text-slate-400 dark:text-zinc-500" />
            ) : completed ? (
              <Check className="h-3.5 w-3.5 shrink-0 stroke-[3] text-emerald-600 dark:text-emerald-400" />
            ) : null}
            <span
              className={`text-xs font-black capitalize sm:text-sm ${
                active
                  ? TABLE_THEMES[i % TABLE_THEMES.length].text
                  : "text-slate-600 dark:text-zinc-300"
              }`}
            >
              {tabLabel(t)}
            </span>
            <span className="hidden text-[11px] font-semibold text-slate-400 sm:inline dark:text-zinc-500">
              {t.rows?.map((r) => r.subject).join(" · ")}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface VerbTableFooterProps {
  tables: VerbTable[];
  effectiveViewIdx: number;
  isPartialTouch: boolean;
  isLast: boolean;
  allRowsClicked: boolean;
  remainingCount: number;
  theme: TableTheme;
  tabLabel: (t: VerbTable) => string;
  onPrev: () => void;
  onNext: () => void;
}

export function VerbTableFooter({
  tables,
  effectiveViewIdx,
  isPartialTouch,
  isLast,
  allRowsClicked,
  remainingCount,
  theme,
  tabLabel,
  onPrev,
  onNext,
}: VerbTableFooterProps) {
  return (
    <div
      className={`${
        isPartialTouch || isLast ? "hidden md:flex" : "flex"
      } shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3`}
    >
      <div className="flex items-center justify-between gap-2 sm:justify-start">
        {!isPartialTouch && effectiveViewIdx > 0 && (
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex items-center gap-1.5 text-xs font-black text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="capitalize">
              {tabLabel(tables[effectiveViewIdx - 1])}
            </span>
          </button>
        )}

        {!allRowsClicked && (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
            <Volume2 className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Tap {remainingCount} more word
              {remainingCount === 1 ? "" : "s"} to continue
            </span>
          </span>
        )}
      </div>

      <button
        type="button"
        disabled={!allRowsClicked}
        onClick={onNext}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-6 py-2.5 text-xs font-black whitespace-nowrap shadow-sm transition sm:w-auto ${
          allRowsClicked
            ? `bg-gradient-to-b text-white hover:brightness-105 active:translate-y-0.5 active:border-b-0 ${theme.cta}`
            : "cursor-not-allowed border-slate-300 bg-slate-200 text-slate-400 shadow-none dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-500"
        }`}
      >
        {!allRowsClicked && <Lock className="h-3.5 w-3.5" />}
        <span>
          {isPartialTouch || isLast ? (
            "Next: Drills"
          ) : (
            <>
              Next:{" "}
              <span className="capitalize">
                {tabLabel(tables[effectiveViewIdx + 1])}
              </span>
            </>
          )}
        </span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}