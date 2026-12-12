// components/sheets/verbs/verb-page1-tables.tsx
"use client";

import React from "react";
import { ArrowRight, BookOpen, Mic, Volume2 } from "lucide-react";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { VerbPage1Spotlight } from "./verb-page1-spotlight";

export function VerbPage1Tables() {
  const {
    tables,
    setActiveTab,
    highlightedRowId,
    rowScores,
    openTryModal,
    playRowAudio,
    speakText,
  } = useSheet();

  return (
    <div className="flex h-full flex-col gap-4 p-5 sm:p-6">
      {/* 1. TOP HEADER ROW */}
      <Reveal
        y={14}
        delay={0.05}
        className="flex shrink-0 flex-wrap items-center justify-between gap-2"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-[11px] font-black tracking-wider text-blue-800 uppercase">
          <BookOpen className="h-3.5 w-3.5" />
          Page 1 of 2 • Breakdown &amp; Tables
        </span>

        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <span>Tap</span>
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs">
            <Volume2 className="h-3 w-3" />
          </span>
          <span>to hear or</span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/70 px-2 py-0.5 text-[11px] font-black text-blue-600">
            <Mic className="h-3 w-3" />
            <span>Try</span>
          </span>
          <span>to practice speaking</span>
        </div>
      </Reveal>

      {/* 2. TOP SPOTLIGHT BOX (flex-1) */}
      <div className="flex min-h-0 flex-1 flex-col">
        <VerbPage1Spotlight />
      </div>

      {/* 3. SIDE-BY-SIDE CONJUGATION TABLES (Table 1 = Blue, Table 2 = Purple) */}
      <div className="grid shrink-0 grid-cols-1 gap-4 lg:grid-cols-2">
        {tables.map((table, tableIdx) => {
          const isSecond = tableIdx === 1;
          const badgeBg = isSecond ? "bg-purple-600" : "bg-blue-600";
          const verbText = isSecond ? "text-purple-600" : "text-blue-600";
          const tryBtnStyle = isSecond
            ? "border-purple-200 bg-purple-50/70 text-purple-600 hover:bg-purple-100"
            : "border-sky-200 bg-sky-50/70 text-blue-600 hover:bg-sky-100";

          return (
            <Reveal
              key={table.id}
              y={22}
              delay={0.18 + tableIdx * 0.1}
              className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-[10px] font-black text-white uppercase ${badgeBg}`}
                  >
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
                      y={10}
                      delay={0.22 + tableIdx * 0.08 + rowIdx * 0.03}
                      className={`flex items-center justify-between gap-2 px-4 py-2 transition ${
                        isHighlighted
                          ? isSecond
                            ? "bg-purple-50 ring-2 ring-purple-400/50"
                            : "bg-sky-50 ring-2 ring-blue-400/50"
                          : "hover:bg-slate-50/80"
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span className="w-16 shrink-0 text-xs font-bold text-slate-500">
                          {row.subject}
                        </span>
                        <span
                          className={`w-20 shrink-0 text-sm font-black ${verbText}`}
                        >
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
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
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
                              : tryBtnStyle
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
          );
        })}
      </div>

      {/* 4. PAGE 1 FOOTER */}
      <Reveal
        y={12}
        delay={0.35}
        className="flex shrink-0 items-center justify-between border-t border-slate-100 pt-3"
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