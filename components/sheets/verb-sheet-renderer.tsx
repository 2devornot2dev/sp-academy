// components/sheets/verb-sheet-renderer.tsx
"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  HelpCircle,
  Lightbulb,
  Mic,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useSheet, foldAccents } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";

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
    highlightedRowId,
    focusedQuestionId,
    setFocusedQuestionId,
    rowScores,
    openTryModal,
    playRowAudio,
    speakText,
    askCoachQuestion,
    checkAnswersAndUnlockAi,
  } = useSheet();

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const activeTable = tables[spotlightIdx] || tables[0];
  const nextTable = tables[(spotlightIdx + 1) % Math.max(1, tables.length)];

  // Active question for Page 2 Spotlight input
  const activeQuestion = useMemo(() => {
    if (focusedQuestionId) {
      const found = questions.find((q) => q.id === focusedQuestionId);
      if (found) return found;
    }
    return questions[0] || null;
  }, [questions, focusedQuestionId]);

  const activeQuestionIdx = useMemo(() => {
    if (!activeQuestion) return 0;
    const idx = questions.findIndex((q) => q.id === activeQuestion.id);
    return idx >= 0 ? idx : 0;
  }, [questions, activeQuestion]);

  const advanceToNextQuestion = () => {
    if (questions.length === 0) return;
    const nextQ = questions[(activeQuestionIdx + 1) % questions.length];
    if (nextQ) setFocusedQuestionId(nextQ.id);
  };

  // Group questions by section/table for Page 2 columns
  const sectionGroups = useMemo(() => {
    const s1 = questions.filter((q) => (q.tableId || "t1") === "t1");
    const s2 = questions.filter((q) => q.tableId === "t2");
    if (s1.length > 0 && s2.length > 0) {
      return [
        {
          title: s1[0]?.sectionTitle || `SECTION 1 — ${tables[0]?.verb?.toUpperCase() || "VERB 1"}`,
          items: s1,
        },
        {
          title: s2[0]?.sectionTitle || `SECTION 2 — ${tables[1]?.verb?.toUpperCase() || "VERB 2"}`,
          items: s2,
        },
      ];
    }
    const half = Math.ceil(questions.length / 2);
    return [
      { title: "SECTION 1", items: questions.slice(0, half) },
      { title: "SECTION 2", items: questions.slice(half) },
    ];
  }, [questions, tables]);

  // ==========================================================================
  // PAGE 1: BREAKDOWN & VERB TABLES (WITH STAGGERED REVEAL ON EVERY ELEMENT)
  // ==========================================================================
  if (activeTab === "PAGE_1") {
    return (
      <div className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6">
        <div className="space-y-5">
          {/* Page 1 Top Header */}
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

          {/* Verb Spotlight Hero Card */}
          {activeTable && (
            <Reveal
              key={`spotlight-${activeTable.id}`}
              y={24}
              delay={0.12}
              className="rounded-3xl border-2 border-sky-100 bg-gradient-to-br from-sky-50/70 via-white to-indigo-50/40 p-5 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black tracking-wider text-slate-400 uppercase">
                    Verb Spotlight
                  </span>
                  <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
                    {tables.map((t, idx) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSpotlightIdx(idx)}
                        className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                          spotlightIdx === idx
                            ? "bg-blue-600 text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {idx + 1}. {t.verb}
                      </button>
                    ))}
                  </div>
                </div>

                {tables.length > 1 && nextTable && (
                  <button
                    type="button"
                    onClick={() =>
                      setSpotlightIdx((prev) => (prev + 1) % tables.length)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-black text-slate-700 hover:bg-slate-50"
                  >
                    <span>Swap to &ldquo;{nextTable.verb}&rdquo;</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
                <div className="space-y-3 lg:col-span-7">
                  <div className="flex items-baseline gap-2.5">
                    <h3 className="font-serif text-3xl sm:text-4xl font-black italic text-blue-600">
                      {activeTable.verb}
                    </h3>
                    <span className="text-base font-bold italic text-slate-400">
                      — &ldquo;{activeTable.meaning}&rdquo;
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm font-bold leading-relaxed text-slate-700">
                    {(activeTable as any).usageNote ||
                      `Use ${activeTable.verb} (${activeTable.meaning}) to build core everyday sentences in ${sheet.targetLanguage}.`}
                  </p>

                  {((activeTable as any).grammarTip ||
                    (activeTable as any).tip) && (
                    <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs font-bold text-amber-950">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      <span>
                        {(activeTable as any).grammarTip ||
                          (activeTable as any).tip}
                      </span>
                    </div>
                  )}
                </div>

                {/* Real-World Example Box */}
                <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-2xs lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
                      Real-World Example • Tap to Hear
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          (activeTable as any).exampleSentence ||
                            `${activeTable.rows?.[0]?.subject || ""} ${activeTable.rows?.[0]?.conjugation || ""}`,
                        )
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-blue-600 transition hover:bg-sky-200"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-base sm:text-lg font-black text-slate-900">
                    &ldquo;
                    {(activeTable as any).exampleSentence ||
                      `${activeTable.rows?.[0]?.subject || ""} ${activeTable.rows?.[0]?.conjugation || ""}`}
                    &rdquo;
                  </p>
                  <p className="mt-1 text-xs font-semibold italic text-slate-400">
                    {(activeTable as any).exampleTranslation ||
                      activeTable.rows?.[0]?.translation ||
                      ""}
                  </p>
                </div>
              </div>
            </Reveal>
          )}

          {/* Side-by-Side Verb Conjugation Tables (EACH TABLE & ROW REVEALS!) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {tables.map((table, tableIdx) => (
              <Reveal
                key={table.id}
                y={28}
                delay={0.2 + tableIdx * 0.12}
                className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xs"
              >
                {/* Table Header */}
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

                {/* Table Rows */}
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

  // ==========================================================================
  // PAGE 2: INTERACTIVE DRILLS (WITH STAGGERED REVEAL ON SPOTLIGHT & ROWS)
  // ==========================================================================
  const splitPrompt = activeQuestion
    ? (activeQuestion.prompt || "").split(/_{2,}/)
    : ["", ""];

  return (
    <div className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6">
      <div className="space-y-4">
        {/* Page 2 Header + Action Buttons */}
        <Reveal
          y={18}
          delay={0.05}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-black tracking-wider text-indigo-800 uppercase">
              Page 2 of 2 • Drills ({answeredCount}/{questions.length})
            </span>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Type in the Spotlight Below (Auto-Fills Your Sheet!)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void checkAnswersAndUnlockAi()}
              className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-indigo-900 bg-gradient-to-b from-indigo-500 to-purple-600 px-3.5 py-2 text-xs font-black text-white shadow-2xs transition hover:brightness-105"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Re-Check Answers &amp; Open AI</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("SUBMIT")}
              className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-black text-white shadow-2xs transition hover:brightness-105"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Upload Paper Photo</span>
            </button>
          </div>
        </Reveal>

        {/* Active Question Spotlight Input Card */}
        {activeQuestion && (
          <Reveal
            key={`spotlight-q-${activeQuestion.id}`}
            y={22}
            delay={0.12}
            className="rounded-3xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/50 via-white to-sky-50/40 p-5 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-indigo-600 px-3 py-1 text-[10px] font-black tracking-wider text-white uppercase">
                Active Question {activeQuestionIdx + 1} of {questions.length} •{" "}
                {activeQuestion.sectionTitle || "Drill"} #{activeQuestion.number}
              </span>

              <button
                type="button"
                onClick={() => askCoachQuestion(activeQuestion)}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-black text-indigo-700 transition hover:bg-indigo-50"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>2-Choice Hint</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xl sm:text-2xl font-black text-slate-900">
                  <span>{splitPrompt[0]}</span>
                  <input
                    type="text"
                    value={answers[activeQuestion.id] || ""}
                    onChange={(e) =>
                      setAnswer(activeQuestion.id, e.target.value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        advanceToNextQuestion();
                      }
                    }}
                    placeholder="type verb..."
                    className="w-36 rounded-2xl border-2 border-indigo-400 bg-white px-3 py-1.5 text-center text-lg font-black text-indigo-700 shadow-inner focus:border-blue-600 focus:outline-none"
                  />
                  <span>{splitPrompt[1]}</span>
                </div>
                {activeQuestion.translation && (
                  <p className="text-xs font-semibold italic text-slate-400">
                    &ldquo;{activeQuestion.translation}&rdquo;
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={advanceToNextQuestion}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-3 text-xs sm:text-sm font-black text-white shadow-sm transition hover:brightness-105"
              >
                <span>Next Question</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </Reveal>
        )}

        {/* Two Section Columns of 12 Drill Questions (Staggered Reveal!) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {sectionGroups.map((group, gIdx) => (
            <Reveal
              key={group.title}
              y={26}
              delay={0.18 + gIdx * 0.12}
              className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xs"
            >
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] font-black tracking-wider text-indigo-900 uppercase">
                {group.title}
              </div>

              <div className="divide-y divide-slate-100">
                {group.items.map((q, qIdx) => {
                  const isFocused = activeQuestion?.id === q.id;
                  const val = (answers[q.id] || "").trim();
                  const isMatch =
                    val &&
                    foldAccents(val) === foldAccents(q.correctAnswer || "");
                  const parts = (q.prompt || "").split(/_{2,}/);

                  return (
                    <Reveal
                      key={q.id}
                      y={12}
                      delay={0.24 + gIdx * 0.1 + qIdx * 0.04}
                      className={`flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-xs transition ${
                        isFocused
                          ? "bg-indigo-50/90 ring-2 ring-inset ring-indigo-500"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div
                        onClick={() => setFocusedQuestionId(q.id)}
                        className="flex flex-1 flex-wrap items-center gap-1.5 font-bold text-slate-800"
                      >
                        <span className="w-4 text-slate-400">{q.number}.</span>
                        <span>{parts[0]}</span>
                        <input
                          type="text"
                          value={answers[q.id] || ""}
                          onFocus={() => setFocusedQuestionId(q.id)}
                          onChange={(e) => setAnswer(q.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              advanceToNextQuestion();
                            }
                          }}
                          className={`w-24 rounded-full border px-2.5 py-0.5 text-center text-xs font-black transition focus:outline-none ${
                            isMatch
                              ? "border-emerald-400 bg-emerald-100/80 text-emerald-900"
                              : val
                                ? "border-amber-400 bg-amber-50 text-amber-900"
                                : "border-slate-300 bg-slate-50 text-slate-700"
                          }`}
                        />
                        <span>{parts[1]}</span>
                      </div>

                      {isMatch && (
                        <Check className="h-4 w-4 shrink-0 text-emerald-600 stroke-[3]" />
                      )}
                    </Reveal>
                  );
                })}
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Page 2 Footer */}
      <Reveal
        y={14}
        delay={0.4}
        className="flex items-center justify-between border-t border-slate-100 pt-4"
      >
        <button
          type="button"
          onClick={() => setActiveTab("PAGE_1")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-black text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Page 1: Tables</span>
        </button>

        <span className="text-xs font-bold text-slate-400">
          Click any row or press Enter to advance
        </span>
      </Reveal>
    </div>
  );
}