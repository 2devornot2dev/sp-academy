// components/sheets/verbs/verb-page2-drills.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  HelpCircle,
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
    focusedQuestionId,
    setFocusedQuestionId,
    askCoachQuestion,
    checkAnswersAndUnlockAi,
    speakText,
  } = useSheet();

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

  // Automatically sync the illustrated scene with the active question's section (0 = Verb 1, 1 = Verb 2),
  // while also letting the user manually toggle between Verb 1 & Verb 2 scenes.
  const questionSectionIdx = useMemo(() => {
    if (!activeQuestion) return 0;
    return activeQuestion.tableId === "t2" ||
      (activeQuestion.id || "").startsWith("s2")
      ? 1
      : 0;
  }, [activeQuestion]);

  const [sceneIdx, setSceneIdx] = useState(0);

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
    const nextQ = questions[(activeQuestionIdx + 1) % questions.length];
    if (nextQ) setFocusedQuestionId(nextQ.id);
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
      {/* 1. SINGLE-ROW TOP HEADER (shrink-0) */}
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
            Type in the active drill or any row below
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void checkAnswersAndUnlockAi()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Re-Check &amp; Open AI</span>
          </button>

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

      {/* 2. TOP STAGE (flex-1 — Fills all vertical height above the 2 drill tables):
             LEFT: Standalone Full-Bleed Visual Illustration Frame (Decoupled from question changes!)
             RIGHT: Clean Editorial Active Question Input Stage */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT 5 COLS: Full-Bleed Illustrative Scene Showcase */}
        <Reveal
          y={16}
          delay={0.1}
          className="group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-3xl bg-slate-900 p-4 text-white shadow-sm lg:col-span-5"
        >
          {activeSceneData.imageUrl ? (
            <img
              key={activeSceneData.imageUrl}
              src={activeSceneData.imageUrl}
              alt={activeSceneData.verb}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900" />
          )}

          {/* Top & Bottom Cinematic Gradient Scrims so text is always crisp over the artwork */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-slate-950/65 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent" />

          {/* Top Bar Over Image: Scene Switcher Left | Audio Button Right */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-white/20 bg-slate-950/55 p-0.5 backdrop-blur-md">
              {tables.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSceneIdx(idx)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                    sceneIdx === idx
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <span className="font-serif italic">{t.verb}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => speakText(activeSceneData.sentence)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-md transition hover:bg-white hover:text-slate-900"
              title="Hear Illustrated Sentence"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom Caption Over Image: Full Sentence & Translation (Zero Truncation!) */}
          <div className="relative z-10 space-y-0.5 pt-6">
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-lg font-black italic text-sky-300">
                {activeSceneData.verb}
              </span>
              {activeSceneData.meaning && (
                <span className="text-[11px] font-medium italic text-white/70">
                  — &ldquo;{activeSceneData.meaning}&rdquo;
                </span>
              )}
            </div>
            <p className="text-sm font-black leading-snug text-white drop-shadow-2xs sm:text-[15px]">
              &ldquo;{activeSceneData.sentence}&rdquo;
            </p>
            <p className="text-xs font-medium italic text-white/80">
              {activeSceneData.translation}
            </p>
          </div>
        </Reveal>

        {/* RIGHT 7 COLS: Editorial Active Question Input Stage */}
        {activeQuestion && (
          <Reveal
            y={16}
            delay={0.14}
            className="relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-slate-200/90 bg-slate-50/50 px-6 py-5 lg:col-span-7"
          >
            {/* Subtle Ghosted Question Number Watermark in Background */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-5 bottom-2 select-none font-serif text-7xl font-black italic tracking-tighter text-slate-200/70 sm:text-8xl"
            >
              #{String(activeQuestionIdx + 1).padStart(2, "0")}
            </span>

            {/* Top Meta Row: Active Question Label Left | 2-Choice Hint Right */}
            <div className="relative z-10 flex items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black tracking-wider text-indigo-600 uppercase">
                  Question {activeQuestionIdx + 1} of {questions.length}
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-xs font-bold text-slate-500 uppercase">
                  {activeQuestion.sectionTitle || "Drill"} #
                  {activeQuestion.number}
                </span>
              </div>

              <button
                type="button"
                onClick={() => askCoachQuestion(activeQuestion)}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-600 shadow-2xs ring-1 ring-slate-200/90 transition hover:text-indigo-600 hover:ring-indigo-300"
              >
                <HelpCircle className="h-3.5 w-3.5 text-indigo-500" />
                <span>2-Choice Hint</span>
              </button>
            </div>

            {/* Center: Large Editorial Fill-in-the-Blank Prompt + Translation */}
            <div className="relative z-10 my-auto py-3">
              <div className="flex flex-wrap items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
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
                  className="w-36 rounded-2xl border-2 border-indigo-400 bg-white px-3 py-1 text-center font-serif text-xl font-black italic text-indigo-700 shadow-inner focus:border-blue-600 focus:outline-none sm:text-2xl"
                />
                <span>{splitPrompt[1]}</span>
              </div>

              {activeQuestion.translation && (
                <p className="mt-2 text-sm font-medium italic text-slate-500">
                  &ldquo;{activeQuestion.translation}&rdquo;
                </p>
              )}
            </div>

            {/* Bottom Controls Row: Quick Subject Clue Left | Next Question Button Right */}
            <div className="relative z-10 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3">
              <span className="text-xs font-medium text-slate-400">
                Press <strong className="font-bold text-slate-600">Enter</strong>{" "}
                to advance to next blank
              </span>

              <button
                type="button"
                onClick={advanceToNextQuestion}
                className="inline-flex items-center gap-2 rounded-xl border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-4 py-2 text-xs font-black text-white shadow-2xs transition hover:brightness-105"
              >
                <span>Next Question</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </Reveal>
        )}
      </div>

      {/* 3. TWO COLUMNS OF 6 QUESTIONS (shrink-0 anchored cleanly above footer) */}
      <div className="grid shrink-0 grid-cols-1 gap-4 lg:grid-cols-2">
        {sectionGroups.map((group, gIdx) => (
          <Reveal
            key={group.title}
            y={20}
            delay={0.18 + gIdx * 0.08}
            className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xs"
          >
            <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2 text-[11px] font-black tracking-wider text-slate-700 uppercase">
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
                    y={8}
                    delay={0.22 + gIdx * 0.06 + qIdx * 0.025}
                    className={`flex cursor-pointer items-center justify-between gap-2 px-4 py-2 text-xs transition ${
                      isFocused
                        ? "bg-indigo-50/70 ring-1 ring-inset ring-indigo-400"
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
                      <Check className="h-4 w-4 shrink-0 stroke-[3] text-emerald-600" />
                    )}
                  </Reveal>
                );
              })}
            </div>
          </Reveal>
        ))}
      </div>

      {/* 4. PAGE 2 FOOTER (shrink-0) */}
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