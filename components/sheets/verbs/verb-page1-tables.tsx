// components/sheets/verbs/verb-page1-tables.tsx
"use client";

import React from "react";
import { ArrowRight, BookOpen, Mic, Volume2 } from "lucide-react";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { VerbPage1Spotlight } from "./verb-page1-spotlight";

export function VerbPage1Tables() {
  const {
    sheet,
    tables,
    setActiveTab,
    highlightedRowId,
    rowScores,
    openTryModal,
    playRowAudio,
    speakText,
  } = useSheet();

  return (
    <div className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6">
      <div className="space-y-5">
        {/* Page 1 Header */}
        <Reveal
          y={18}
          delay={0.05}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-[11px] font-black tracking-wider text-blue-800 uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              Page 1 of 2 • Breakdown &amp; Tables
            </span>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              {sheet.title}
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-400">
            Tap 🔊 to hear or &ldquo;Try&rdquo; to practice speaking
          </span>
        </Reveal>

        {/* Top Spotlight Card */}
        <VerbPage1Spotlight />

        {/* Side-by-Side Conjugation Tables */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {tables.map((table, tableIdx) => (
            <Reveal
              key={table.id}
              y={28}
              delay={0.2 + tableIdx * 0.12}
              className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-blue-600 px-2.5 py-0.5 text-[10px] font-black text-white uppercase">
                    {table.tense || "Présent"}
                  </span>
                  <span className="text-sm font-black text-slate-900 uppercase">
                    {table.verb}
                  </span>
                  <span className="text-xs font-semibold italic text-slate-400">
                    — {table.meaning}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      (table.rows || [])
                        .map((r) => `${r.subject} ${r.conjugation}`)
                        .join(". "),
                    )
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  title="Hear Full Table"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {(table.rows || []).map((row, rowIdx) => {
                  const isHighlighted = highlightedRowId === row.id;
                  const score = rowScores[row.id];
                  const fullPhrase = `${row.subject} ${row.conjugation}`;

                  return (
                    <Reveal
                      key={row.id}
                      y={14}
                      delay={0.28 + tableIdx * 0.1 + rowIdx * 0.04}
                      className={`flex items-center justify-between gap-2 px-4 py-2.5 transition ${
                        isHighlighted
                          ? "bg-indigo-50 ring-2 ring-indigo-400/50"
                          : "hover:bg-slate-50/80"
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span className="w-16 shrink-0 text-xs font-bold text-slate-500">
                          {row.subject}
                        </span>
                        <span className="w-20 shrink-0 text-sm font-black text-blue-600">
                          {row.conjugation}
                        </span>
                        <span className="truncate border-l border-slate-200 pl-2.5 text-xs font-medium italic text-slate-400">
                          {row.translation}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void playRowAudio(row, fullPhrase)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-300 hover:text-blue-600"
                          title={`Hear "${fullPhrase}"`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            openTryModal(
                              row,
                              table.verb,
                              table.tense || "Présent",
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-black transition ${
                            typeof score === "number" && score >= 80
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                              : "border-sky-200 bg-sky-50/70 text-blue-600 hover:bg-sky-100"
                          }`}
                        >
                          <Mic className="h-3 w-3" />
                          <span>
                            {typeof score === "number" ? `${score}%` : "Try"}
                          </span>
                        </button>
                      </div>
                    </Reveal>
                  );
                })}
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Page 1 Footer */}
      <Reveal
        y={14}
        delay={0.45}
        className="flex items-center justify-between border-t border-slate-100 pt-4"
      >
        <span className="text-xs font-bold text-slate-400">
          Page 1 of 2 • Reference Tables
        </span>
        <button
          type="button"
          onClick={() => setActiveTab("PAGE_2")}
          className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105"
        >
          <span>Next: Page 2 Drills</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </Reveal>
    </div>
  );
}