// components/sheets/verbs/verb-page2-drills.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useSheet, foldAccents } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";

export function VerbPage2Drills() {
  const {
    sheet,
    verbIntros,
    verbIntroImageUrls,
    tables,
    questions,
    setActiveTab,
    answers,
    setAnswer,
    answeredCount,
    isAnalyzingSheet,
    focusedQuestionId,
    setFocusedQuestionId,
    askCoachQuestion,
    checkAnswersAndUnlockAi,
    speakText,
  } = useSheet();

  const allAnswered =
    questions.length > 0 && answeredCount >= questions.length;
  const [showCompletionSpotlight, setShowCompletionSpotlight] = useState(false);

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

  const questionSectionIdx = useMemo(() => {
    if (!activeQuestion) return 0;
    return activeQuestion.tableId === "t2" ||
      (activeQuestion.id || "").startsWith("s2")
      ? 1
      : 0;
  }, [activeQuestion]);

  const isSecondQuestionVerb = questionSectionIdx === 1;
  const [sceneIdx, setSceneIdx] = useState(0);
  const isSecondSceneVerb = sceneIdx === 1;

  useEffect(() => {
    setSceneIdx(questionSectionIdx);
  }, [questionSectionIdx]);

  const activeSceneData = useMemo(() => {
    const tbl = tables[sceneIdx] || tables[0];
    const verb =
      tbl?.verb ||
      sheet.targets?.[sceneIdx] ||
      sheet.targets?.[0] ||
      "venir";
    const intro =
      verbIntros.find((i) => i.verb.toLowerCase() === verb.toLowerCase()) ||
      verbIntros[sceneIdx] ||
      verbIntros[0];

    const imageUrl =
      verbIntroImageUrls[verb.toLowerCase()] ||
      Object.values(verbIntroImageUrls)[sceneIdx] ||
      Object.values(verbIntroImageUrls)[0];

    const sentence =
      intro?.exampleTarget ||
      `${tbl?.rows?.[0]?.subject || ""} ${tbl?.rows?.[0]?.conjugation || ""}`;
    const translation =
      intro?.exampleNative || tbl?.rows?.[0]?.translation || "";
    const meaning = intro?.meaning || tbl?.meaning || "";

    return { verb, meaning, imageUrl, sentence, translation };
  }, [sceneIdx, tables, sheet.targets, verbIntros, verbIntroImageUrls]);

  const advanceToNextQuestion = () => {
    if (questions.length === 0) return;

    // If all 12 are answered and user hits Next on the final question (or any completed pass), show the in-spotlight Check stage!
    if (allAnswered && activeQuestionIdx === questions.length - 1) {
      setShowCompletionSpotlight(true);
      return;
    }

    // Otherwise jump to next unanswered question first, or next sequential question
    const nextSequentialIdx = (activeQuestionIdx + 1) % questions.length;
    const nextQ = questions[nextSequentialIdx];
    if (nextQ) {
      setShowCompletionSpotlight(false);
      setFocusedQuestionId(nextQ.id);
    }
  };

  const sectionGroups = useMemo(() => {
    const s1 = questions.filter((q) => (q.tableId || "t1") === "t1");
    const s2 = questions.filter((q) => q.tableId === "t2");
    if (s1.length > 0 && s2.length > 0) {
      return [
        {
          title:
            s1[0]?.sectionTitle ||
            `SECTION 1 — ${tables[0]?.verb?.toUpperCase() || "VERB 1"}`,
          items: s1,
        },
        {
          title:
            s2[0]?.sectionTitle ||
            `SECTION 2 — ${tables[1]?.verb?.toUpperCase() || "VERB 2"}`,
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

  const splitPrompt = activeQuestion
    ? (activeQuestion.prompt || "").split(/_{2,}/)
    : ["", ""];

  return (
    <div className="flex h-full flex-col gap-4 p-5 sm:p-6">
      {/* 1. SINGLE-ROW TOP HEADER (Removed duplicate Re-Check button) */}
      <Reveal
        y={14}
        delay={0.05}
        className="flex shrink-0 flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-black tracking-wider text-indigo-800 uppercase">
            Page 2 of 2 • Drills ({answeredCount}/{questions.length})
          </span>
          <span className="hidden text-xs font-bold text-slate-400 sm:inline">
            Type in the active drill or click any row below
          </span>
        </div>

        <div className="flex items-center gap-2">
          {allAnswered && !showCompletionSpotlight && (
            <button
              type="button"
              onClick={() => setShowCompletionSpotlight(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-black text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>12/12 Ready • Check with AI</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("SUBMIT")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Upload Paper Photo</span>
          </button>
        </div>
      </Reveal>

      {/* 2. TOP STAGE (flex-1) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT 5 COLS: Illustrative Frame (Blue for Verb 1, Purple for Verb 2) */}
        <Reveal
          y={16}
          delay={0.1}
          className={`group relative flex min-h-[200px] flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[5px] p-3.5 shadow-xs transition-colors duration-300 lg:col-span-5 ${
            isSecondSceneVerb
              ? "border-purple-200 border-b-purple-400 bg-purple-100"
              : "border-sky-200 border-b-blue-300 bg-sky-100"
          }`}
        >
          {activeSceneData.imageUrl ? (
            <img
              key={activeSceneData.imageUrl}
              src={activeSceneData.imageUrl}
              alt={activeSceneData.verb}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600" />
          )}

          {/* Subtle Color-Matched Bottom Mask */}
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t to-transparent ${
              isSecondSceneVerb
                ? "from-purple-950/45 via-purple-800/15"
                : "from-blue-900/45 via-blue-700/15"
            }`}
          />

          {/* Top Bar Over Image */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-b-2 border-white/80 border-b-slate-300 bg-white/90 p-0.5 shadow-sm backdrop-blur-md">
              {tables.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSceneIdx(idx)}
                  className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                    sceneIdx === idx
                      ? idx === 0
                        ? "bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                        : "bg-gradient-to-b from-purple-500 to-indigo-600 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span className="font-serif italic">{t.verb}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => speakText(activeSceneData.sentence)}
              className={`flex h-8 w-8 items-center justify-center rounded-xl border border-b-2 border-white/80 border-b-slate-300 bg-white/95 shadow-sm backdrop-blur-md transition hover:scale-105 hover:bg-white ${
                isSecondSceneVerb ? "text-purple-600" : "text-blue-600"
              }`}
              title="Hear Illustrated Sentence"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom 3D Frosted Pill Card */}
          <div
            className={`relative z-10 rounded-2xl border border-b-[4px] border-white/90 bg-white/95 px-3.5 py-2.5 text-slate-900 shadow-md backdrop-blur-md ${
              isSecondSceneVerb
                ? "border-b-purple-200/90"
                : "border-b-sky-200/90"
            }`}
          >
            <div className="flex items-baseline gap-1.5">
              <span
                className={`font-serif text-base font-black italic ${
                  isSecondSceneVerb ? "text-purple-600" : "text-blue-600"
                }`}
              >
                {activeSceneData.verb}
              </span>
              {activeSceneData.meaning && (
                <span className="text-[11px] font-semibold italic text-slate-400">
                  — &ldquo;{activeSceneData.meaning}&rdquo;
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs font-black leading-snug text-slate-900 sm:text-[13px]">
              &ldquo;{activeSceneData.sentence}&rdquo;
            </p>
            <p className="text-[11px] font-medium italic text-slate-500">
              {activeSceneData.translation}
            </p>
          </div>
        </Reveal>

        {/* RIGHT 7 COLS: Either In-Spotlight 12/12 Check Completion Stage OR Active Question Stage */}
        {showCompletionSpotlight && allAnswered ? (
          <Reveal
            key="completion-spotlight"
            y={14}
            className="relative flex flex-col items-center justify-between overflow-hidden rounded-3xl border-2 border-b-[5px] border-emerald-200 border-b-emerald-400 bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/50 px-6 py-6 text-center lg:col-span-7"
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-black tracking-wider text-emerald-800 uppercase">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>All 12 Drills Filled In!</span>
            </div>

            <div className="my-auto max-w-md space-y-2 py-2">
              <h3 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                Ready to Check Your Answers with Vox?
              </h3>
              <p className="text-xs font-semibold leading-relaxed text-slate-500 sm:text-sm">
                Run the sheet analyzer to grade your{" "}
                <strong className="text-blue-600">
                  {tables[0]?.verb || "Verb 1"}
                </strong>{" "}
                &amp;{" "}
                <strong className="text-purple-600">
                  {tables[1]?.verb || "Verb 2"}
                </strong>{" "}
                endings and open your interactive AI Whiteboard review!
              </p>
            </div>

            <div className="flex w-full flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCompletionSpotlight(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-slate-600 hover:bg-slate-50"
              >
                Edit Answers
              </button>

              <button
                type="button"
                disabled={isAnalyzingSheet}
                onClick={() => void checkAnswersAndUnlockAi()}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-900 bg-gradient-to-b from-indigo-500 to-purple-600 px-6 py-3 text-xs font-black text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-50 sm:text-sm"
              >
                {isAnalyzingSheet ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing Sheet...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Check Answers &amp; Open AI Whiteboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </Reveal>
        ) : (
          activeQuestion && (
            <Reveal
              y={16}
              delay={0.14}
              className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 px-6 py-5 transition-colors duration-300 lg:col-span-7 ${
                isSecondQuestionVerb
                  ? "border-purple-200/90 bg-purple-50/25"
                  : "border-sky-200/90 bg-sky-50/25"
              }`}
            >
              {/* Ghosted Question Number Watermark */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute right-5 bottom-2 select-none font-serif text-7xl font-black italic tracking-tighter sm:text-8xl ${
                  isSecondQuestionVerb
                    ? "text-purple-200/55"
                    : "text-sky-200/65"
                }`}
              >
                #{String(activeQuestionIdx + 1).padStart(2, "0")}
              </span>

              {/* Single-Row Clean Top Header */}
              <div className="relative z-10 flex flex-nowrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-black ${
                      isSecondQuestionVerb
                        ? "bg-purple-100 text-purple-700"
                        : "bg-sky-100 text-blue-700"
                    }`}
                  >
                    {activeQuestionIdx + 1} of {questions.length}
                  </span>
                  <span className="truncate text-xs font-bold tracking-wide text-slate-500 uppercase">
                    {activeQuestion.sectionTitle || "Drill"} #
                    {activeQuestion.number}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => askCoachQuestion(activeQuestion)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-b-2 border-slate-200 border-b-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-indigo-300 hover:text-indigo-600"
                >
                  <HelpCircle
                    className={`h-3.5 w-3.5 ${
                      isSecondQuestionVerb ? "text-purple-500" : "text-blue-500"
                    }`}
                  />
                  <span>2-Choice Hint</span>
                </button>
              </div>

              {/* Center: FORCED 2-LINE SENTENCE BREAK (Line 1: Subject + Verb Input | Line 2: Rest of Sentence) */}
              <div className="relative z-10 my-auto py-3">
                <div className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                  {/* Line 1: Subject + Verb Input */}
                  <div className="flex flex-wrap items-center gap-2.5">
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
                      placeholder="verb..."
                      className={`w-36 rounded-2xl border-2 bg-white px-3 py-1 text-center font-serif text-xl font-black italic shadow-inner focus:outline-none sm:text-2xl ${
                        isSecondQuestionVerb
                          ? "border-purple-400 text-purple-700 focus:border-purple-600"
                          : "border-sky-400 text-blue-700 focus:border-blue-600"
                      }`}
                    />
                  </div>

                  {/* Line 2: Predicate / Rest of Sentence Always on Line Underneath */}
                  {splitPrompt[1]?.trim() && (
                    <div className="mt-1.5 block w-full text-slate-900">
                      {splitPrompt[1].trim()}
                    </div>
                  )}
                </div>

                {activeQuestion.translation && (
                  <p className="mt-2 text-sm font-medium italic text-slate-500">
                    &ldquo;{activeQuestion.translation}&rdquo;
                  </p>
                )}
              </div>

              {/* Bottom Controls Row */}
              <div className="relative z-10 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3">
                <span className="text-xs font-medium text-slate-400">
                  Press{" "}
                  <strong className="font-bold text-slate-600">Enter</strong> to
                  advance to next blank
                </span>

                <button
                  type="button"
                  onClick={advanceToNextQuestion}
                  className={`inline-flex items-center gap-2 rounded-xl border-b-2 px-4 py-2 text-xs font-black text-white shadow-2xs transition hover:brightness-105 ${
                    allAnswered && activeQuestionIdx === questions.length - 1
                      ? "border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600"
                      : isSecondQuestionVerb
                        ? "border-purple-900 bg-gradient-to-b from-purple-500 to-indigo-600"
                        : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600"
                  }`}
                >
                  <span>
                    {allAnswered && activeQuestionIdx === questions.length - 1
                      ? "Finish & Check Answers"
                      : "Next Question"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </Reveal>
          )
        )}
      </div>

      {/* 3. TWO COLUMNS OF 6 QUESTIONS (Section 1 = Blue accent, Section 2 = Purple accent) */}
      <div className="grid shrink-0 grid-cols-1 gap-4 lg:grid-cols-2">
        {sectionGroups.map((group, gIdx) => {
          const isSecondGroup = gIdx === 1;
          return (
            <Reveal
              key={group.title}
              y={20}
              delay={0.18 + gIdx * 0.08}
              className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xs"
            >
              <div
                className={`border-b border-slate-100 px-4 py-2 text-[11px] font-black tracking-wider uppercase ${
                  isSecondGroup
                    ? "bg-purple-50/70 text-purple-900"
                    : "bg-sky-50/70 text-blue-900"
                }`}
              >
                {group.title}
              </div>

              <div className="divide-y divide-slate-100">
                {group.items.map((q, qIdx) => {
                  const isFocused =
                    !showCompletionSpotlight && activeQuestion?.id === q.id;
                  const val = (answers[q.id] || "").trim();
                  const isMatch =
                    val &&
                    foldAccents(val) === foldAccents(q.correctAnswer || "");
                  const parts = (q.prompt || "").split(/_{2,}/);

                  return (
                    <Reveal
                      key={q.id}
                      y={8}
                      delay={0.22 + gIdx * 0.06 + qIdx * 0.025}
                      className={`flex cursor-pointer items-center justify-between gap-2 px-4 py-2 text-xs transition ${
                        isFocused
                          ? isSecondGroup
                            ? "bg-purple-50/70 ring-1 ring-inset ring-purple-400"
                            : "bg-sky-50/70 ring-1 ring-inset ring-blue-400"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div
                        onClick={() => {
                          setShowCompletionSpotlight(false);
                          setFocusedQuestionId(q.id);
                        }}
                        className="flex flex-1 flex-wrap items-center gap-1.5 font-bold text-slate-800"
                      >
                        <span className="w-4 text-slate-400">{q.number}.</span>
                        <span>{parts[0]}</span>
                        <input
                          type="text"
                          value={answers[q.id] || ""}
                          onFocus={() => {
                            setShowCompletionSpotlight(false);
                            setFocusedQuestionId(q.id);
                          }}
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
                        <Check className="h-4 w-4 shrink-0 stroke-[3] text-emerald-600" />
                      )}
                    </Reveal>
                  );
                })}
              </div>
            </Reveal>
          );
        })}
      </div>

      {/* 4. PAGE 2 FOOTER */}
      <Reveal
        y={12}
        delay={0.32}
        className="flex shrink-0 items-center justify-between border-t border-slate-100 pt-3"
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