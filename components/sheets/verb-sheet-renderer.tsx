// components/sheets/verb-sheet-renderer.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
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
import {
  VerbIntroBanner,
  VerbContrastMiniChallenge,
} from "./verb-intro";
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

  const rawTrans = (row.translation || "").trim();
  const parenMatch = rawTrans.match(/^(.*?)\s*\((.*?)\)\s*$/);
  const cleanTrans = parenMatch ? parenMatch[1].trim() : rawTrans;
  const noteBadge = parenMatch ? parenMatch[2].split("/")[0].trim() : null;

  return (
    <div
      id={`sheet-row-${row.id}`}
      className={`flex items-center justify-between gap-2 px-3.5 py-2 transition-colors ${
        isHighlighted
          ? "bg-amber-50 ring-2 ring-inset ring-amber-400"
          : "hover:bg-slate-50/90"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="w-14 shrink-0 text-xs font-bold text-slate-400 sm:w-16">
          {row.subject}
        </span>

        <span
          className={`w-16 shrink-0 text-sm font-black sm:w-20 sm:text-base ${
            isPrimaryTable ? "text-blue-600" : "text-indigo-600"
          }`}
        >
          {row.conjugation}
        </span>

        <span className="h-3.5 w-px shrink-0 bg-slate-200" />

        <div className="flex min-w-0 flex-1 items-center gap-1.5 pl-1">
          <span className="truncate text-xs font-medium italic text-slate-400 sm:text-sm">
            {cleanTrans}
          </span>
          {noteBadge && (
            <span className="hidden shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-400 sm:inline-block">
              {noteBadge}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => void playRowAudio(row, spokenPhrase)}
          title={`Hear "${spokenPhrase}"`}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-blue-600 active:scale-95"
        >
          <Volume2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => openTryModal(row, verb, tense)}
          className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-black transition active:scale-95 ${
            typeof score === "number"
              ? score >= 75
                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                : "border-amber-300 bg-amber-50 text-amber-800"
              : isPrimaryTable
                ? "border-sky-200 bg-sky-50/80 text-blue-600 hover:border-sky-300 hover:bg-sky-100"
                : "border-indigo-200 bg-indigo-50/80 text-indigo-600 hover:border-indigo-300 hover:bg-indigo-100"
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
    setFocusedQuestionId,
    gradedByQuestionId,
    speakText,
    askCoachQuestion,
  } = useSheet();

  const touchStartXRef = useRef<number | null>(null);
  const spotlightInputRef = useRef<HTMLInputElement | null>(null);

  // Active question index for the Big Top Spotlight on Page 2
  const [activeQIndex, setActiveQIndex] = useState(0);

  // Sync Top Spotlight when AI Coach or user focuses a specific questionId
  useEffect(() => {
    if (!focusedQuestionId) return;
    const idx = questions.findIndex((q) => q.id === focusedQuestionId);
    if (idx !== -1) {
      setActiveQIndex(idx);
    }
  }, [focusedQuestionId, questions]);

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

  const activeQuestion =
    questions[activeQIndex] || questions[0] || null;

  const advanceSpotlightQuestion = () => {
    if (!questions.length) return;
    // Prefer next unanswered question, otherwise next sequential question
    const nextUnanswered = questions.findIndex(
      (q, i) => i > activeQIndex && !answers[q.id]?.trim(),
    );
    const nextIdx =
      nextUnanswered !== -1
        ? nextUnanswered
        : (activeQIndex + 1) % questions.length;

    setActiveQIndex(nextIdx);
    setFocusedQuestionId(questions[nextIdx].id);
    setTimeout(() => spotlightInputRef.current?.focus(), 30);
  };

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
      className="flex h-full flex-col justify-between p-4 sm:p-5"
    >
      {/* =====================================================================
          PAGE 1: LARGE EDITORIAL VERB INTRO + REFERENCE TABLES
          ===================================================================== */}
      {activeTab === "PAGE_1" && (
        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-100 px-3 py-1 text-[11px] font-black tracking-wider text-blue-800 uppercase">
                  <BookOpen className="h-3.5 w-3.5" />
                  Page 1 of 2 • Breakdown &amp; Tables
                </span>
                <h2 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
                  {sheet.title}
                </h2>
              </div>

              <span className="text-xs font-bold text-slate-400">
                Tap 🔊 to hear or &ldquo;Try&rdquo; to practice speaking
              </span>
            </div>

            {/* Single Large Editorial Verb Intro Showcase */}
            <VerbIntroBanner />

            {/* Soft-Tinted Reference Tables */}
            <div
              className={`grid grid-cols-1 gap-4 ${
                tables.length > 1 ? "lg:grid-cols-2" : "mx-auto max-w-2xl"
              }`}
            >
              {tables.map((table, tIdx) => {
                const isPrimary = tIdx === 0;
                const headerStyle = isPrimary
                  ? "border-b border-sky-200/80 bg-sky-50/90 text-slate-900"
                  : "border-b border-indigo-200/80 bg-indigo-50/90 text-slate-900";
                const badgeStyle = isPrimary
                  ? "bg-blue-600 text-white"
                  : "bg-indigo-600 text-white";

                return (
                  <div
                    key={table.id || tIdx}
                    className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
                  >
                    <div
                      className={`flex items-center justify-between px-4 py-2 ${headerStyle}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-black tracking-wider uppercase ${badgeStyle}`}
                        >
                          {table.tense}
                        </span>
                        <h3 className="text-base font-black tracking-tight text-slate-900 uppercase">
                          {table.verb}
                        </h3>
                        <span className="text-xs font-medium italic text-slate-500">
                          — {table.meaning}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => speakText(table.verb)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:text-blue-600"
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

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs font-extrabold text-slate-400">
              Page 1 of 2 • Reference Tables
            </span>

            <button
              type="button"
              onClick={() => setActiveTab("PAGE_2")}
              className="inline-flex items-center gap-2 rounded-xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
            >
              <span>Next: Page 2 Drills</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          PAGE 2: BIG TOP ACTIVE QUESTION SPOTLIGHT + AUTO-FILLING GRID + LOCKED MINI-GAME
          ===================================================================== */}
      {activeTab === "PAGE_2" && (
        <div className="flex flex-1 flex-col justify-between">
          <div>
            {/* Header Bar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-100 px-3 py-1 text-[11px] font-black tracking-wider text-indigo-800 uppercase">
                  <FileText className="h-3.5 w-3.5" />
                  Page 2 of 2 • Drills ({answeredCount}/{questions.length})
                </span>
                <h2 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
                  Type in the Spotlight Below (Auto-Fills Your Sheet!)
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

            {/* 1. BIG TOP ACTIVE QUESTION SPOTLIGHT STAGE */}
            {activeQuestion && (
              <div className="mb-3.5 rounded-2xl border-2 border-indigo-300 bg-gradient-to-r from-indigo-50/70 via-white to-sky-50/70 p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                    Active Question {activeQIndex + 1} of {questions.length} •{" "}
                    {activeQuestion.sectionTitle} #{activeQuestion.number}
                  </span>

                  <button
                    type="button"
                    onClick={() => askCoachQuestion(activeQuestion)}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-2.5 py-1 text-xs font-black text-indigo-700 transition hover:bg-indigo-50"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>2-Choice Hint</span>
                  </button>
                </div>

                <div className="mt-2.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2 text-lg font-black text-slate-900 sm:text-2xl">
                      {(() => {
                        const parts = (activeQuestion.prompt || "").split(
                          /_{2,}/,
                        );
                        const val = answers[activeQuestion.id] || "";
                        return parts.length > 1 ? (
                          <>
                            <span>{parts[0]}</span>
                            <input
                              ref={spotlightInputRef}
                              type="text"
                              value={val}
                              onChange={(e) =>
                                setAnswer(activeQuestion.id, e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  advanceSpotlightQuestion();
                                }
                              }}
                              placeholder="type verb..."
                              className="inline-block w-32 rounded-xl border-2 border-b-4 border-indigo-400 bg-white px-3 py-1 text-center text-base font-black text-blue-700 shadow-2xs focus:border-blue-600 focus:outline-none sm:w-40 sm:text-xl"
                            />
                            <span>{parts.slice(1).join(" ")}</span>
                          </>
                        ) : (
                          <span>{activeQuestion.prompt}</span>
                        );
                      })()}
                    </div>
                    {activeQuestion.translation && (
                      <p className="mt-1 text-xs font-medium italic text-slate-500 sm:text-sm">
                        &ldquo;{activeQuestion.translation}&rdquo;
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={advanceSpotlightQuestion}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-xs sm:text-sm font-black text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
                  >
                    <span>Next Question</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* 2. AUTO-FILLING 2-COLUMN SHEET GRID (Click any row to load into Top Spotlight!) */}
            <div
              className={`grid grid-cols-1 gap-3.5 ${
                sections.length > 1 ? "lg:grid-cols-2" : "mx-auto max-w-2xl"
              }`}
            >
              {sections.map(([sectionTitle, sectionQuestions], sIdx) => {
                const isPrimary = sIdx === 0;
                const secHeaderStyle = isPrimary
                  ? "border-b border-sky-200/80 bg-sky-50/90 text-blue-900"
                  : "border-b border-indigo-200/80 bg-indigo-50/90 text-indigo-900";

                return (
                  <div
                    key={sectionTitle}
                    className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
                  >
                    <div
                      className={`px-3.5 py-1.5 text-[11px] font-black tracking-wider uppercase ${secHeaderStyle}`}
                    >
                      {sectionTitle}
                    </div>

                    <div className="divide-y divide-slate-100">
                      {sectionQuestions.map((q) => {
                        const globalIdx = questions.findIndex(
                          (item) => item.id === q.id,
                        );
                        const isSpotlightActive =
                          globalIdx === activeQIndex ||
                          focusedQuestionId === q.id;
                        const graded = gradedByQuestionId[q.id];
                        const val = (answers[q.id] || "").trim();
                        const isDigitalMatch =
                          isAiUnlocked &&
                          val &&
                          val.toLowerCase() ===
                            (q.correctAnswer || "").trim().toLowerCase();
                        const isDigitalWrong =
                          isAiUnlocked && val && !isDigitalMatch;

                        const parts = (q.prompt || "").split(/_{2,}/);

                        return (
                          <div
                            key={q.id}
                            id={`sheet-question-${q.id}`}
                            onClick={() => {
                              if (globalIdx !== -1) setActiveQIndex(globalIdx);
                              setFocusedQuestionId(q.id);
                              setTimeout(
                                () => spotlightInputRef.current?.focus(),
                                20,
                              );
                            }}
                            className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs transition-all sm:text-sm ${
                              isSpotlightActive
                                ? "bg-indigo-50/95 ring-2 ring-inset ring-indigo-500"
                                : isDigitalMatch
                                  ? "bg-emerald-50/40"
                                  : isDigitalWrong
                                    ? "bg-amber-50/50"
                                    : "hover:bg-slate-50/90"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-1.5 font-black text-slate-900">
                                <span
                                  className={`text-xs font-extrabold ${
                                    isSpotlightActive
                                      ? "text-indigo-600"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {q.number}.
                                </span>
                                {parts.length > 1 ? (
                                  <>
                                    <span>{parts[0]}</span>
                                    <span
                                      className={`inline-block min-w-16 rounded-lg border-b-2 px-2 py-0.5 text-center text-xs font-black ${
                                        isDigitalMatch
                                          ? "border-emerald-500 bg-emerald-100 text-emerald-900"
                                          : isDigitalWrong
                                            ? "border-amber-500 bg-amber-100 text-amber-950"
                                            : val
                                              ? "border-blue-400 bg-sky-50 text-blue-700"
                                              : isSpotlightActive
                                                ? "border-indigo-400 bg-white text-indigo-500"
                                                : "border-slate-200 bg-slate-50 text-slate-400"
                                      }`}
                                    >
                                      {val || "___"}
                                    </span>
                                    <span>{parts.slice(1).join(" ")}</span>
                                  </>
                                ) : (
                                  <span>{q.prompt}</span>
                                )}
                              </div>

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
                                <Check className="h-4 w-4 stroke-[3] text-emerald-600" />
                              )}
                              {val && !isAiUnlocked && (
                                <span className="h-2 w-2 rounded-full bg-blue-500" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3. LOCKED 4-ROUND REFLEX MINI-GAME (Unlocks once all 12 blanks are filled!) */}
            <VerbContrastMiniChallenge />
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() => setActiveTab("PAGE_1")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-black text-slate-700 transition hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Page 1: Tables</span>
            </button>

            <span className="text-xs font-extrabold text-slate-400">
              Click any row or press Enter to advance
            </span>
          </div>
        </div>
      )}
    </div>
  );
}