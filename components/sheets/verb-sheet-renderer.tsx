// components/sheets/verb-sheet-renderer.tsx
"use client";

import React, { useEffect } from "react";
import {
  Volume2,
  BookOpen,
  FileText,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Sparkles,
  Camera,
  Loader2,
  Check,
  Mic,
  Square,
} from "lucide-react";
import type {
  VerbTable,
  VerbRow,
  SheetQuestionV2,
} from "@/lib/schema/sheet-generation";

interface VerbSheetRendererProps {
  title: string;
  targetLanguage: string;
  nativeLanguage: string;
  tables: VerbTable[];
  questions: SheetQuestionV2[];
  activeTab: "SCROLL" | "PAGE_1" | "PAGE_2";
  answers: Record<string, string>;
  onAnswerChange: (questionId: string, value: string) => void;
  isAiUnlocked: boolean;
  isCheckingAnswers: boolean;
  onCheckAndUnlockAi: () => void;
  highlightedRowId: string | null;
  focusedQuestionId: string | null;
  gradedByQuestionId?: Record<
    string,
    { written: string; expected: string; isCorrect: boolean; note?: string }
  >;
  // Audio + Live Pronunciation ("Try Me")
  activeMicRowId: string | null;
  micStatus: string;
  rowScores: Record<string, number>;
  onPlayRowAudio: (row: VerbRow, phrase: string) => void;
  onTryRowPronunciation: (row: VerbRow, phrase: string) => void;
  onSpeakText: (text: string) => void;
  onAskCoachQuestion: (q: SheetQuestionV2) => void;
  onProceedToUpload: () => void;
}

export function VerbSheetRenderer({
  title,
  nativeLanguage,
  tables,
  questions,
  activeTab,
  answers,
  onAnswerChange,
  isAiUnlocked,
  isCheckingAnswers,
  onCheckAndUnlockAi,
  highlightedRowId,
  focusedQuestionId,
  gradedByQuestionId = {},
  activeMicRowId,
  micStatus,
  rowScores,
  onPlayRowAudio,
  onTryRowPronunciation,
  onSpeakText,
  onAskCoachQuestion,
  onProceedToUpload,
}: VerbSheetRendererProps) {
  useEffect(() => {
    if (!highlightedRowId) return;
    const el = document.getElementById(`sheet-row-${highlightedRowId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightedRowId]);

  useEffect(() => {
    if (!focusedQuestionId) return;
    const el = document.getElementById(`sheet-question-${focusedQuestionId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focusedQuestionId]);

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

  const answeredCount = React.useMemo(
    () => Object.values(answers).filter((v) => Boolean(v?.trim())).length,
    [answers],
  );

  const showPage1 = activeTab === "SCROLL" || activeTab === "PAGE_1";
  const showPage2 = activeTab === "SCROLL" || activeTab === "PAGE_2";

  const formatSpokenRow = (subject: string, conjugation: string) => {
    const sub = subject.trim();
    if (sub.endsWith("'") || sub.endsWith("’")) {
      return `${sub}${conjugation.trim()}`;
    }
    const primarySub = sub.split("/")[0].trim();
    return `${primarySub} ${conjugation.trim()}`;
  };

  return (
    <div className="divide-y-2 divide-slate-200/80 pb-10">
      {/* =====================================================================
          SHEET 1: CONJUGATION REFERENCE TABLES (No nested outer card box!)
          ===================================================================== */}
      {showPage1 && (
        <section className="px-5 py-6 sm:px-8 sm:py-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-100 px-3 py-1 text-[11px] font-black tracking-wider text-blue-800 uppercase">
                <BookOpen className="h-3.5 w-3.5" />
                Sheet 1 • Reference Tables
              </span>
              <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
                {title}
              </h2>
            </div>

            <span className="text-xs font-bold text-slate-400 print:hidden">
              Listen to each form or click &ldquo;Try Me&rdquo; to test your
              pronunciation
            </span>
          </div>

          <div
            className={`grid grid-cols-1 gap-5 ${
              tables.length > 1 ? "xl:grid-cols-2" : "max-w-3xl"
            }`}
          >
            {tables.map((table, tIdx) => (
              <div
                key={table.id || tIdx}
                className="overflow-hidden rounded-2xl border-2 border-slate-200/90 bg-white shadow-2xs"
              >
                {/* Clean Dark Header */}
                <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
                  <div className="flex items-baseline gap-2">
                    <span className="rounded-md bg-cyan-400/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-cyan-300 uppercase">
                      {table.tense}
                    </span>
                    <h3 className="text-base font-black tracking-tight uppercase sm:text-lg">
                      {table.verb}
                    </h3>
                    <span className="text-xs font-bold text-slate-300">
                      — {table.meaning}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSpeakText(table.verb)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-cyan-200 transition hover:bg-white/25 print:hidden"
                    title={`Hear "${table.verb}"`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Spacious Conjugation Rows */}
                <div className="divide-y divide-slate-100">
                  {table.rows.map((row) => {
                    const isHighlighted = highlightedRowId === row.id;
                    const spokenPhrase = formatSpokenRow(
                      row.subject,
                      row.conjugation,
                    );
                    const isListeningThis =
                      activeMicRowId === row.id && micStatus === "listening";
                    const isAnalyzingThis =
                      activeMicRowId === row.id && micStatus === "analyzing";
                    const rowScore = rowScores[row.id];

                    return (
                      <div
                        key={row.id}
                        id={`sheet-row-${row.id}`}
                        className={`flex flex-col justify-between gap-2 px-4 py-3 transition-colors sm:flex-row sm:items-center ${
                          isHighlighted
                            ? "bg-amber-50 ring-2 ring-inset ring-amber-400"
                            : isListeningThis
                              ? "bg-rose-50/70"
                              : "hover:bg-slate-50/90"
                        }`}
                      >
                        {/* Left: Subject + Bold Conjugation + Full Translation */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="text-sm font-bold text-slate-500">
                              {row.subject}
                            </span>
                            <span className="text-base font-black text-indigo-700 sm:text-lg">
                              {row.conjugation}
                            </span>
                            <span className="text-xs font-bold text-slate-400">
                              •
                            </span>
                            <span className="text-xs font-bold text-slate-700 sm:text-sm">
                              {row.translation}
                            </span>
                          </div>

                          {row.pronunciationTip && (
                            <p className="mt-0.5 text-[11px] font-semibold text-slate-400">
                              💡 {row.pronunciationTip}
                            </p>
                          )}
                        </div>

                        {/* Right: Pre-Recorded Audio [Listen] + Live Mic [Try Me] */}
                        <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center print:hidden">
                          <button
                            type="button"
                            onClick={() => onPlayRowAudio(row, spokenPhrase)}
                            className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-black text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-blue-600 active:scale-95"
                            title={`Listen to "${spokenPhrase}"`}
                          >
                            <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                            <span>Hear</span>
                          </button>

                          <button
                            type="button"
                            disabled={
                              micStatus !== "idle" &&
                              activeMicRowId !== row.id
                            }
                            onClick={() =>
                              onTryRowPronunciation(row, spokenPhrase)
                            }
                            className={`inline-flex h-8 items-center gap-1 rounded-xl border-b-2 px-2.5 text-xs font-black transition active:translate-y-0.5 disabled:opacity-40 ${
                              isListeningThis
                                ? "animate-pulse border-rose-800 bg-rose-600 text-white"
                                : isAnalyzingThis
                                  ? "border-indigo-800 bg-indigo-600 text-white"
                                  : typeof rowScore === "number"
                                    ? rowScore >= 75
                                      ? "border-emerald-700 bg-emerald-500 text-white"
                                      : "border-amber-700 bg-amber-400 text-slate-950"
                                    : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white hover:brightness-105"
                            }`}
                          >
                            {isListeningThis ? (
                              <>
                                <Square className="h-3 w-3 fill-current" />
                                <span>Stop</span>
                              </>
                            ) : isAnalyzingThis ? (
                              <>
                                <Loader2 className="h-3 w-3 animate-spin" />
                                <span>...</span>
                              </>
                            ) : typeof rowScore === "number" ? (
                              <>
                                <Mic className="h-3 w-3" />
                                <span>{rowScore}%</span>
                              </>
                            ) : (
                              <>
                                <Mic className="h-3 w-3" />
                                <span>Try Me</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          SHEET 2: EXERCISES (Separated by clean divider banner, no nested card)
          ===================================================================== */}
      {showPage2 && (
        <section className="px-5 py-6 sm:px-8 sm:py-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-100 px-3 py-1 text-[11px] font-black tracking-wider text-indigo-800 uppercase">
                <FileText className="h-3.5 w-3.5" />
                Sheet 2 • Phase 1 Drills ({answeredCount}/{questions.length})
              </span>
              <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
                Fill In the Blanks (On Paper &amp; Below)
              </h2>
            </div>

            <span className="text-xs font-bold text-slate-400 print:hidden">
              Write on paper + fill in below to unlock your Live AI Coach
            </span>
          </div>

          <div className="space-y-6">
            {sections.map(([sectionTitle, sectionQuestions]) => (
              <div key={sectionTitle} className="space-y-2.5">
                <h3 className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-black tracking-wider text-white uppercase">
                  {sectionTitle}
                </h3>

                <div className="grid grid-cols-1 gap-2.5">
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
                        className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-all sm:flex-row sm:items-center ${
                          isFocused
                            ? "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/20"
                            : graded
                              ? graded.isCorrect
                                ? "border-emerald-300 bg-emerald-50/40"
                                : "border-rose-300 bg-rose-50/40"
                              : isDigitalMatch
                                ? "border-emerald-300 bg-emerald-50/30"
                                : isDigitalWrong
                                  ? "border-amber-300 bg-amber-50/40"
                                  : "border-slate-200/90 bg-slate-50/50 hover:border-sky-300 hover:bg-white"
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-200/80 text-xs font-black text-slate-800">
                              {q.number}
                            </span>

                            <div className="flex flex-wrap items-baseline gap-1.5 text-base font-black tracking-tight text-slate-900">
                              {parts.length > 1 ? (
                                <>
                                  <span>{parts[0]}</span>
                                  <input
                                    type="text"
                                    value={val}
                                    onChange={(e) =>
                                      onAnswerChange(q.id, e.target.value)
                                    }
                                    placeholder="write here..."
                                    className={`inline-block w-28 rounded-xl border-b-2 px-2.5 py-0.5 text-center text-sm font-black transition focus:outline-none sm:w-32 print:hidden ${
                                      isDigitalMatch
                                        ? "border-emerald-500 bg-emerald-100/70 text-emerald-900"
                                        : isDigitalWrong
                                          ? "border-amber-500 bg-amber-100/70 text-amber-950"
                                          : "border-slate-300 bg-white text-blue-700 focus:border-blue-600"
                                    }`}
                                  />
                                  <span className="hidden font-mono text-slate-400 print:inline">
                                    __________________
                                  </span>
                                  <span>{parts.slice(1).join(" ")}</span>
                                </>
                              ) : (
                                <span>{q.prompt}</span>
                              )}
                            </div>
                          </div>

                          {q.translation && (
                            <p className="pl-8 text-xs font-semibold text-slate-500">
                              ({q.translation})
                            </p>
                          )}

                          {graded && (
                            <div className="mt-1 flex items-center gap-2 pl-8 text-xs font-black">
                              {graded.isCorrect ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Photo verified: &ldquo;{graded.written}&rdquo;
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-700">
                                  <XCircle className="h-3.5 w-3.5" />
                                  Photo: &ldquo;{graded.written}&rdquo; →
                                  Correct: &ldquo;{graded.expected}&rdquo;
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center print:hidden">
                          {isDigitalMatch && (
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
                              <Check className="h-4 w-4 stroke-[3]" />
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => onAskCoachQuestion(q)}
                            title="Get a 2-choice hint in the sidebar"
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-black transition ${
                              isFocused
                                ? "border-indigo-600 bg-indigo-600 text-white"
                                : "border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                            }`}
                          >
                            <HelpCircle className="h-3.5 w-3.5" />
                            <span>Hint</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* PHASE 2 & PHASE 3 ACTION BAR */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 print:hidden">
            <div className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
              <div>
                <span className="text-[10px] font-black tracking-wider text-indigo-600 uppercase">
                  Phase 2 • Unlock AI Review
                </span>
                <h4 className="mt-0.5 text-sm font-black text-slate-900">
                  {isAiUnlocked
                    ? "✅ AI Study Buddy Unlocked!"
                    : "Check Answers & Unlock AI Coach"}
                </h4>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  {isAiUnlocked
                    ? "Your answers are synced! Start your Live Voice Review in the right sidebar."
                    : "Save your answers above so your AI Coach can review any tricky ones with you."}
                </p>
              </div>

              <button
                type="button"
                onClick={onCheckAndUnlockAi}
                disabled={isCheckingAnswers}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-700 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              >
                {isCheckingAnswers ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 text-amber-300" />
                )}
                <span>
                  {isAiUnlocked
                    ? "Re-Sync Answers with AI"
                    : "Check Answers & Unlock AI"}
                </span>
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div>
                <span className="text-[10px] font-black tracking-wider text-emerald-700 uppercase">
                  Phase 3 • Final Completion Gate
                </span>
                <h4 className="mt-0.5 text-sm font-black text-slate-900">
                  Upload Handwritten Paper Photo
                </h4>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  Wrote your answers on paper or a notebook? Snap a photo to
                  grade &amp; unlock the next sheet!
                </p>
              </div>

              <button
                type="button"
                onClick={onProceedToUpload}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              >
                <Camera className="h-4 w-4" />
                <span>Upload Paper Photo →</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}