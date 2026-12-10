// components/sheets/verb-sheet-renderer.tsx
"use client";

import React, { useRef } from "react";
import {
  Volume2,
  BookOpen,
  FileText,
  HelpCircle,
  Sparkles,
  Camera,
  Loader2,
  Check,
  Mic,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import type { VerbRow, SheetQuestionV2 } from "@/lib/schema/sheet-generation";
import { formatSpokenVerbRow } from "./verb-pronunciation-modal";
import { useSheet } from "@/context/sheet-context";

function VerbRowItem({
  row,
  verb,
  tense,
  isPrimaryTable,
}: {
  row: VerbRow;
  verb: string;
  tense: string;
  isPrimaryTable: boolean;
}) {
  const { highlightedRowId, rowScores, playRowAudio, openTryModal } =
    useSheet();

  const isHighlighted = highlightedRowId === row.id;
  const score = rowScores[row.id];
  const spokenPhrase = formatSpokenVerbRow(row.subject, row.conjugation);

  return (
    <div
      id={`sheet-row-${row.id}`}
      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors ${
        isHighlighted
          ? "bg-amber-50 ring-2 ring-inset ring-amber-400"
          : "hover:bg-slate-50/90"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-baseline gap-2">
        <span className="w-16 shrink-0 text-xs font-bold text-slate-400 sm:w-20 sm:text-sm">
          {row.subject}
        </span>
        <span
          className={`text-base font-black sm:text-lg ${
            isPrimaryTable ? "text-blue-600" : "text-indigo-600"
          }`}
        >
          {row.conjugation}
        </span>
        <span className="truncate pl-2 text-xs font-semibold text-slate-500 sm:text-sm">
          {row.translation}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => void playRowAudio(row, spokenPhrase)}
          title={`Hear "${spokenPhrase}"`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600 transition hover:border-sky-300 hover:bg-sky-50 active:scale-95"
        >
          <Volume2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => openTryModal(row, verb, tense)}
          className={`inline-flex h-8 items-center gap-1 rounded-xl border-b-2 px-2.5 text-xs font-black transition active:translate-y-0.5 ${
            typeof score === "number"
              ? score >= 75
                ? "border-emerald-700 bg-emerald-500 text-white"
                : "border-amber-700 bg-amber-400 text-slate-950"
              : isPrimaryTable
                ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white hover:brightness-105"
                : "border-indigo-800 bg-gradient-to-b from-indigo-500 to-purple-600 text-white hover:brightness-105"
          }`}
        >
          <Mic className="h-3 w-3" />
          <span>{typeof score === "number" ? `${score}%` : "Try"}</span>
        </button>
      </div>
    </div>
  );
}

export function VerbSheetRenderer() {
  const {
    sheet,
    tables,
    questions,
    activeTab,
    setActiveTab,
    answers,
    setAnswer,
    answeredCount,
    isAiUnlocked,
    isSharingAi,
    checkAnswersAndUnlockAi,
    focusedQuestionId,
    gradedByQuestionId,
    speakText,
    askCoachQuestion,
  } = useSheet();

  const touchStartXRef = useRef<number | null>(null);

  const sections = React.useMemo(() => {
    const map = new Map<string, SheetQuestionV2[]>();
    for (const q of questions) {
      const sec = q.sectionTitle || "EXERCISES";
      const list = map.get(sec) || [];
      list.push(q);
      map.set(sec, list);
    }
    return Array.from(map.entries());
  }, [questions]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) < 60) return;
    if (dx < 0 && activeTab === "PAGE_1") setActiveTab("PAGE_2");
    if (dx > 0 && activeTab === "PAGE_2") setActiveTab("PAGE_1");
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="flex h-full flex-col justify-between p-4 sm:p-6"
    >
      {/* PAGE 1: REFERENCE VERB TABLES */}
      {activeTab === "PAGE_1" && (
        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-100 px-3 py-1 text-[11px] font-black tracking-wider text-blue-800 uppercase">
                  <BookOpen className="h-3.5 w-3.5" />
                  Page 1 of 2 • Reference Tables
                </span>
                <h2 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
                  {sheet.title}
                </h2>
              </div>

              <span className="text-xs font-bold text-slate-400">
                Tap 🔊 to hear or &ldquo;Try&rdquo; to test your pronunciation
              </span>
            </div>

            <div
              className={`grid grid-cols-1 gap-4 ${
                tables.length > 1 ? "lg:grid-cols-2" : "mx-auto max-w-2xl"
              }`}
            >
              {tables.map((table, tIdx) => {
                const isPrimary = tIdx === 0;
                const headerStyle = isPrimary
                  ? "border-b-2 border-blue-700 bg-gradient-to-r from-sky-500 to-blue-600 text-white"
                  : "border-b-2 border-purple-800 bg-gradient-to-r from-indigo-500 to-purple-600 text-white";

                return (
                  <div
                    key={table.id || tIdx}
                    className="overflow-hidden rounded-2xl border-2 border-slate-200/90 bg-white shadow-2xs"
                  >
                    <div
                      className={`flex items-center justify-between px-4 py-2.5 ${headerStyle}`}
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                          {table.tense}
                        </span>
                        <h3 className="text-base font-black tracking-tight uppercase sm:text-lg">
                          {table.verb}
                        </h3>
                        <span className="text-xs font-bold text-white/85">
                          ({table.meaning})
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => speakText(table.verb)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 text-white transition hover:bg-white/30"
                        title={`Hear "${table.verb}"`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {table.rows.map((row) => (
                        <VerbRowItem
                          key={row.id}
                          row={row}
                          verb={table.verb}
                          tense={table.tense}
                          isPrimaryTable={isPrimary}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs font-extrabold text-slate-400">
              Page 1 of 2 • Reference Tables
            </span>

            <button
              type="button"
              onClick={() => setActiveTab("PAGE_2")}
              className="inline-flex items-center gap-2 rounded-xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
            >
              <span>Next: Page 2 Drills</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* PAGE 2: SIDE-BY-SIDE 2-COLUMN DRILLS */}
      {activeTab === "PAGE_2" && (
        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-100 px-3 py-1 text-[11px] font-black tracking-wider text-indigo-800 uppercase">
                  <FileText className="h-3.5 w-3.5" />
                  Page 2 of 2 • Drills ({answeredCount}/{questions.length})
                </span>
                <h2 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
                  Fill In the Blanks (On Paper &amp; Below)
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void checkAnswersAndUnlockAi()}
                  disabled={isSharingAi}
                  className="inline-flex items-center gap-1.5 rounded-xl border-b-[3px] border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-700 px-3.5 py-1.5 text-xs font-black text-white shadow-2xs transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
                >
                  {isSharingAi ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  <span>
                    {isAiUnlocked ? "Re-Check Answers" : "Check & Unlock AI"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("SUBMIT")}
                  className="inline-flex items-center gap-1.5 rounded-xl border-b-[3px] border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-3.5 py-1.5 text-xs font-black text-white shadow-2xs transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Upload Paper Photo</span>
                </button>
              </div>
            </div>

            <div
              className={`grid grid-cols-1 gap-4 ${
                sections.length > 1 ? "lg:grid-cols-2" : "mx-auto max-w-2xl"
              }`}
            >
              {sections.map(([sectionTitle, sectionQuestions], sIdx) => {
                const isPrimary = sIdx === 0;
                const secHeaderStyle = isPrimary
                  ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white"
                  : "bg-gradient-to-r from-indigo-500 to-purple-600 text-white";

                return (
                  <div
                    key={sectionTitle}
                    className="overflow-hidden rounded-2xl border-2 border-slate-200/90 bg-white shadow-2xs"
                  >
                    <div
                      className={`px-3.5 py-2 text-xs font-black tracking-wider uppercase ${secHeaderStyle}`}
                    >
                      {sectionTitle}
                    </div>

                    <div className="divide-y divide-slate-100">
                      {sectionQuestions.map((q) => {
                        const isFocused = focusedQuestionId === q.id;
                        const graded = gradedByQuestionId[q.id];
                        const val = answers[q.id] || "";
                        const isDigitalMatch =
                          isAiUnlocked &&
                          val.trim() &&
                          val.trim().toLowerCase() ===
                            (q.correctAnswer || "").trim().toLowerCase();
                        const isDigitalWrong =
                          isAiUnlocked && val.trim() && !isDigitalMatch;

                        const parts = (q.prompt || "").split(/_{2,}/);

                        return (
                          <div
                            key={q.id}
                            id={`sheet-question-${q.id}`}
                            className={`flex items-center justify-between gap-2 px-3 py-2 text-xs sm:text-sm ${
                              isFocused
                                ? "bg-indigo-50/80 ring-2 ring-inset ring-indigo-400"
                                : isDigitalMatch
                                  ? "bg-emerald-50/40"
                                  : isDigitalWrong
                                    ? "bg-amber-50/50"
                                    : "hover:bg-slate-50/80"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-1.5 font-black text-slate-900">
                                <span className="text-xs font-extrabold text-slate-400">
                                  {q.number}.
                                </span>
                                {parts.length > 1 ? (
                                  <>
                                    <span>{parts[0]}</span>
                                    <input
                                      type="text"
                                      value={val}
                                      onChange={(e) =>
                                        setAnswer(q.id, e.target.value)
                                      }
                                      placeholder="..."
                                      className={`inline-block w-20 rounded-lg border-b-2 px-1.5 py-0.5 text-center text-xs font-black transition focus:outline-none sm:w-24 ${
                                        isDigitalMatch
                                          ? "border-emerald-500 bg-emerald-100 text-emerald-900"
                                          : isDigitalWrong
                                            ? "border-amber-500 bg-amber-100 text-amber-950"
                                            : "border-slate-300 bg-slate-50 text-blue-700 focus:border-blue-600 focus:bg-white"
                                      }`}
                                    />
                                    <span>{parts.slice(1).join(" ")}</span>
                                  </>
                                ) : (
                                  <span>{q.prompt}</span>
                                )}
                              </div>

                              {q.translation && (
                                <p className="truncate pl-4 text-[11px] font-semibold text-slate-400">
                                  {q.translation}
                                </p>
                              )}

                              {graded && (
                                <p
                                  className={`pl-4 text-[11px] font-black ${
                                    graded.isCorrect
                                      ? "text-emerald-700"
                                      : "text-rose-600"
                                  }`}
                                >
                                  {graded.isCorrect
                                    ? `✓ Photo: "${graded.written}"`
                                    : `✗ Photo: "${graded.written}" → "${graded.expected}"`}
                                </p>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              {isDigitalMatch && (
                                <Check className="h-4 w-4 text-emerald-600 stroke-[3]" />
                              )}
                              <button
                                type="button"
                                onClick={() => askCoachQuestion(q)}
                                title="2-Choice Hint"
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
                              >
                                <HelpCircle className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setActiveTab("PAGE_1")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-black text-slate-700 transition hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Page 1: Tables</span>
            </button>

            <span className="text-xs font-extrabold text-slate-400">
              Page 2 of 2 • Fill-in-the-Blank Drills
            </span>
          </div>
        </div>
      )}
    </div>
  );
}