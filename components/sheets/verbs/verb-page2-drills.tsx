// components/sheets/verbs/verb-page2-drills.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  CircleDot,
  HelpCircle,
  Loader2,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { playSfx } from "@/lib/sfx";
import { useSheet, foldAccents } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";

type EntryStatus = "idle" | "correct" | "incorrect";

function mixDrillQuestions<T extends { id: string; correctAnswer?: string }>(
  items: T[],
  seedStr: string,
): T[] {
  if (items.length <= 2) return items;

  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const key = (item.correctAnswer || item.id).trim().toLowerCase();
    const list = buckets.get(key) ?? [];
    list.push(item);
    buckets.set(key, list);
  }

  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }

  const groupKeys = Array.from(buckets.keys());
  const rot = groupKeys.length > 0 ? hash % groupKeys.length : 0;
  const orderedKeys = [...groupKeys.slice(rot), ...groupKeys.slice(0, rot)];

  const mixed: T[] = [];
  let round = 0;
  while (mixed.length < items.length) {
    const roundKeys =
      round % 2 === 1 ? [...orderedKeys].reverse() : orderedKeys;
    let added = false;
    for (const k of roundKeys) {
      const next = buckets.get(k)?.shift();
      if (next) {
        mixed.push(next);
        added = true;
      }
    }
    if (!added) break;
    round++;
  }

  return mixed;
}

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
    activeTouch,
    isFromHub,
    isTouch1Only,
    isTouch2Only,
    isCurrentTouchAlreadyDone,
    saveTouchAndReturnToHub,
    isAnalyzingSheet,
    isAiReviewFinished,
    isAiTimeExhausted,
    focusedQuestionId,
    setFocusedQuestionId,
    askCoachQuestion,
    checkAnswersAndUnlockAi,
    speakText,
  } = useSheet();

  const isPartialTouch = isTouch1Only || isTouch2Only;

  const s1Questions = useMemo(
    () =>
      mixDrillQuestions(
        questions.filter((q) => (q.tableId || "t1") === "t1"),
        `${sheet.id}:s1`,
      ),
    [questions, sheet.id],
  );
  const s2Questions = useMemo(
    () =>
      mixDrillQuestions(
        questions.filter((q) => q.tableId === "t2"),
        `${sheet.id}:s2`,
      ),
    [questions, sheet.id],
  );

  const scopedQuestions = useMemo(() => {
    if (isTouch1Only) return s1Questions;
    if (isTouch2Only) return s2Questions;
    const combined = [...s1Questions, ...s2Questions];
    return combined.length > 0 ? combined : questions;
  }, [isTouch1Only, isTouch2Only, s1Questions, s2Questions, questions]);

  const isAnswerCorrect = (q: (typeof questions)[number], rawVal?: string) => {
    const val = (rawVal ?? answers[q.id] ?? "").trim();
    const corr = (q.correctAnswer || "").trim();
    return Boolean(val && corr && foldAccents(val) === foldAccents(corr));
  };

  // Explicit per-entry state so typing 1 character never prematurely marks a drill complete
  const [entryStatuses, setEntryStatuses] = useState<
    Record<string, EntryStatus>
  >(() => {
    const init: Record<string, EntryStatus> = {};
    questions.forEach((q) => {
      const val = (answers[q.id] || "").trim();
      if (!val) {
        init[q.id] = "idle";
      } else if (
        foldAccents(val) === foldAccents((q.correctAnswer || "").trim())
      ) {
        init[q.id] = "correct";
      } else {
        init[q.id] = "idle";
      }
    });
    return init;
  });

  const handleEntryChange = (questionId: string, value: string) => {
    setAnswer(questionId, value);
    // While actively typing, keep status neutral so we never hijack focus mid-word
    setEntryStatuses((prev) =>
      prev[questionId] === "idle" ? prev : { ...prev, [questionId]: "idle" },
    );
  };

  const correctScopedCount = useMemo(
    () =>
      scopedQuestions.filter(
        (q) => entryStatuses[q.id] === "correct" && isAnswerCorrect(q),
      ).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scopedQuestions, entryStatuses, answers],
  );

  const s1CorrectCount = useMemo(
    () => s1Questions.filter((q) => isAnswerCorrect(q)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s1Questions, answers],
  );

  const s2CorrectCount = useMemo(
    () => s2Questions.filter((q) => isAnswerCorrect(q)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s2Questions, answers],
  );

  const submittedFullCount = useMemo(
    () =>
      questions.filter(
        (q) =>
          Boolean(answers[q.id]?.trim()) &&
          (entryStatuses[q.id] === "correct" ||
            entryStatuses[q.id] === "incorrect"),
      ).length,
    [questions, answers, entryStatuses],
  );

  const isTouch1Complete =
    isTouch1Only &&
    scopedQuestions.length > 0 &&
    correctScopedCount >= scopedQuestions.length;
  const isTouch2Complete =
    isTouch2Only &&
    scopedQuestions.length > 0 &&
    correctScopedCount >= scopedQuestions.length;
  const allFullSubmitted =
    !isPartialTouch &&
    questions.length > 0 &&
    submittedFullCount >= questions.length;

  const isAiStepDone = isAiReviewFinished || isAiTimeExhausted;
  const isPhotoStepDone = Boolean(
    (sheet.userResult as any)?.photoVerified ||
      (sheet.userResult?.result as any)?.photoVerified,
  );

  // Only show completion spotlight on initial mount if already verified/completed on Touch 3
  const [showCompletionSpotlight, setShowCompletionSpotlight] =
    useState<boolean>(() => !isPartialTouch && (isAiStepDone || isPhotoStepDone));

  const activeQuestion = useMemo(() => {
    if (focusedQuestionId) {
      const found = scopedQuestions.find((q) => q.id === focusedQuestionId);
      if (found) return found;
    }
    return scopedQuestions[0] || questions[0] || null;
  }, [scopedQuestions, questions, focusedQuestionId]);

  const activeQuestionIdx = useMemo(() => {
    if (!activeQuestion) return 0;
    const idx = scopedQuestions.findIndex((q) => q.id === activeQuestion.id);
    return idx >= 0 ? idx : 0;
  }, [scopedQuestions, activeQuestion]);

  const questionSectionIdx = useMemo(() => {
    if (isTouch1Only) return 0;
    if (isTouch2Only) return 1;
    if (!activeQuestion) return 0;
    return activeQuestion.tableId === "t2" ||
      (activeQuestion.id || "").startsWith("s2")
      ? 1
      : 0;
  }, [isTouch1Only, isTouch2Only, activeQuestion]);

  const isSecondQuestionVerb = questionSectionIdx === 1;
  const [sceneIdx, setSceneIdx] = useState(questionSectionIdx);
  const effectiveSceneIdx = isTouch1Only ? 0 : isTouch2Only ? 1 : sceneIdx;
  const isSecondSceneVerb = effectiveSceneIdx === 1;

  useEffect(() => {
    setSceneIdx(questionSectionIdx);
  }, [questionSectionIdx]);

  const activeSceneData = useMemo(() => {
    const tbl = tables[effectiveSceneIdx] || tables[0];
    const verb =
      tbl?.verb ||
      sheet.targets?.[effectiveSceneIdx] ||
      sheet.targets?.[0] ||
      "avoir";
    const intro =
      verbIntros.find((i) => i.verb.toLowerCase() === verb.toLowerCase()) ||
      verbIntros[effectiveSceneIdx] ||
      verbIntros[0];

    const imageUrl =
      verbIntroImageUrls[verb.toLowerCase()] ||
      Object.values(verbIntroImageUrls)[effectiveSceneIdx] ||
      Object.values(verbIntroImageUrls)[0];

    const sentence =
      intro?.exampleTarget ||
      `${tbl?.rows?.[0]?.subject || ""} ${tbl?.rows?.[0]?.conjugation || ""}`;
    const translation =
      intro?.exampleNative || tbl?.rows?.[0]?.translation || "";
    const meaning = intro?.meaning || tbl?.meaning || "";

    return { verb, meaning, imageUrl, sentence, translation };
  }, [effectiveSceneIdx, tables, sheet.targets, verbIntros, verbIntroImageUrls]);

  // Explicit submit/validate handler (runs ONLY on Enter or clicking Next/Finish)
  const submitCurrentAndAdvance = () => {
    if (!activeQuestion || scopedQuestions.length === 0) return;

    const rawVal = (answers[activeQuestion.id] || "").trim();
    const matched = isAnswerCorrect(activeQuestion, rawVal);

    if (isPartialTouch) {
      // On Part 1 & Part 2, require an accurate entry before marking complete
      if (!matched) {
        playSfx("wrong");
        setEntryStatuses((prev) => ({
          ...prev,
          [activeQuestion.id]: "incorrect",
        }));
        return;
      }

      playSfx("correct");
      setAnswer(activeQuestion.id, activeQuestion.correctAnswer);

      const nextStatuses: Record<string, EntryStatus> = {
        ...entryStatuses,
        [activeQuestion.id]: "correct",
      };
      setEntryStatuses(nextStatuses);

      const nextUnsolved =
        scopedQuestions.find(
          (q, idx) =>
            idx > activeQuestionIdx &&
            q.id !== activeQuestion.id &&
            nextStatuses[q.id] !== "correct",
        ) ||
        scopedQuestions.find(
          (q) => q.id !== activeQuestion.id && nextStatuses[q.id] !== "correct",
        );

      if (nextUnsolved) {
        setFocusedQuestionId(nextUnsolved.id);
      } else {
        setShowCompletionSpotlight(true);
      }
      return;
    }

    // Touch 3 / Full Sheet: record entry status (mistakes are reviewed by Vox on AI Whiteboard)
    if (!rawVal) {
      playSfx("wrong");
      setEntryStatuses((prev) => ({
        ...prev,
        [activeQuestion.id]: "incorrect",
      }));
      return;
    }

    const nextStatus: EntryStatus = matched ? "correct" : "incorrect";
    if (matched) {
      playSfx("correct");
      setAnswer(activeQuestion.id, activeQuestion.correctAnswer);
    }

    const nextStatuses: Record<string, EntryStatus> = {
      ...entryStatuses,
      [activeQuestion.id]: nextStatus,
    };
    setEntryStatuses(nextStatuses);

    const nextPending =
      scopedQuestions.find(
        (q, idx) =>
          idx > activeQuestionIdx &&
          q.id !== activeQuestion.id &&
          (!answers[q.id]?.trim() || nextStatuses[q.id] === "idle"),
      ) ||
      scopedQuestions.find(
        (q) =>
          q.id !== activeQuestion.id &&
          (!answers[q.id]?.trim() || nextStatuses[q.id] === "idle"),
      );

    if (nextPending) {
      setFocusedQuestionId(nextPending.id);
    } else {
      setShowCompletionSpotlight(true);
    }
  };

  // ONLY render the section(s) the user is pathed to see
  const visibleSectionGroups = useMemo(() => {
    const g1 = {
      groupIdx: 0,
      title:
        s1Questions[0]?.sectionTitle ||
        `SECTION 1 — ${tables[0]?.verb?.toUpperCase() || "SINGULIER"}`,
      items:
        s1Questions.length > 0
          ? s1Questions
          : mixDrillQuestions(questions.slice(0, 6), `${sheet.id}:g1`),
    };
    const g2 = {
      groupIdx: 1,
      title:
        s2Questions[0]?.sectionTitle ||
        `SECTION 2 — ${tables[1]?.verb?.toUpperCase() || "PLURIEL"}`,
      items:
        s2Questions.length > 0
          ? s2Questions
          : mixDrillQuestions(questions.slice(6), `${sheet.id}:g2`),
    };

    if (isTouch1Only) return [g1];
    if (isTouch2Only) return [g2];
    return [g1, g2].filter((g) => g.items.length > 0);
  }, [isTouch1Only, isTouch2Only, s1Questions, s2Questions, questions, tables, sheet.id]);

  const splitPrompt = activeQuestion
    ? (activeQuestion.prompt || "").split(/_{2,}/)
    : ["", ""];

  const activeStatus: EntryStatus = activeQuestion
    ? entryStatuses[activeQuestion.id] || "idle"
    : "idle";

  const remainingUnsolvedCount = useMemo(() => {
    if (!activeQuestion) return 0;
    return scopedQuestions.filter((q) => {
      if (q.id === activeQuestion.id) return false;
      if (isPartialTouch) return entryStatuses[q.id] !== "correct";
      return !answers[q.id]?.trim() || entryStatuses[q.id] === "idle";
    }).length;
  }, [activeQuestion, scopedQuestions, isPartialTouch, entryStatuses, answers]);

  const isOnFinalBlank = remainingUnsolvedCount === 0;
  const totalCorrectFull = s1CorrectCount + s2CorrectCount;
  const mistakesToReview = Math.max(0, questions.length - totalCorrectFull);

  return (
    <div className="flex flex-col justify-between gap-3 p-3.5 sm:p-5 md:h-full">
      {/* 1. COMPACT TOP HEADER */}
      <Reveal
        y={12}
        delay={0.04}
        className="flex shrink-0 flex-wrap items-center justify-between gap-2"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-1 text-[10px] font-black tracking-wider text-indigo-800 uppercase sm:px-3 sm:text-[11px]">
          {isTouch1Only
            ? `Part 1 · Singulars (${correctScopedCount}/${scopedQuestions.length} Correct)`
            : isTouch2Only
              ? `Part 2 · Plurals (${correctScopedCount}/${scopedQuestions.length} Correct)`
              : `Drills (${submittedFullCount}/${questions.length})${activeTouch ? ` · Part ${activeTouch}/3` : ""}`}
        </span>

        {isPartialTouch ? (
          (isTouch1Complete || isTouch2Complete) && (
            <button
              type="button"
              onClick={() =>
                void saveTouchAndReturnToHub(isTouch1Only ? 1 : 2)
              }
              className="inline-flex items-center gap-1 rounded-xl border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-3 py-1 text-[11px] font-black text-white shadow-2xs transition hover:brightness-105"
            >
              <Check className="h-3 w-3 stroke-[3]" />
              <span>
                {isCurrentTouchAlreadyDone ? "Save" : "Save & Unlock"}
              </span>
            </button>
          )
        ) : (
          <div className="grid w-full grid-cols-3 gap-1 text-[10px] font-black sm:flex sm:w-auto sm:items-center sm:gap-1.5 sm:text-[11px]">
            <button
              type="button"
              onClick={() => setShowCompletionSpotlight(false)}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 whitespace-nowrap transition sm:px-2.5 ${
                allFullSubmitted
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-indigo-600 text-white shadow-2xs"
              }`}
            >
              {allFullSubmitted ? (
                <Check className="h-3 w-3 shrink-0 stroke-[3]" />
              ) : (
                <CircleDot className="h-3 w-3 shrink-0 animate-pulse" />
              )}
              <span className="sm:hidden">
                1. {submittedFullCount}/{questions.length}
              </span>
              <span className="hidden sm:inline">
                1. Drills ({submittedFullCount}/{questions.length})
              </span>
            </button>

            <span className="hidden text-slate-300 sm:inline">→</span>

            <button
              type="button"
              onClick={() => {
                if (allFullSubmitted) void checkAnswersAndUnlockAi();
              }}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 whitespace-nowrap transition sm:px-2.5 ${
                isAiStepDone
                  ? "bg-emerald-100 text-emerald-800"
                  : allFullSubmitted
                    ? "animate-pulse bg-indigo-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-400"
              }`}
            >
              {isAiStepDone ? (
                <Check className="h-3 w-3 shrink-0 stroke-[3]" />
              ) : allFullSubmitted ? (
                <Sparkles className="h-3 w-3 shrink-0" />
              ) : null}
              <span className="sm:hidden">2. AI</span>
              <span className="hidden sm:inline">
                2. AI Review
                {allFullSubmitted && !isAiStepDone ? " (Up Next)" : ""}
              </span>
            </button>

            <span className="hidden text-slate-300 sm:inline">→</span>

            <button
              type="button"
              onClick={() => setActiveTab("SUBMIT")}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 whitespace-nowrap transition sm:px-2.5 ${
                isPhotoStepDone
                  ? "bg-emerald-100 text-emerald-800"
                  : isAiStepDone
                    ? "bg-amber-500 text-slate-950 shadow-2xs"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              {isPhotoStepDone ? (
                <Check className="h-3 w-3 shrink-0 stroke-[3]" />
              ) : (
                <Camera className="h-3 w-3 shrink-0" />
              )}
              <span className="sm:hidden">3. Photo</span>
              <span className="hidden sm:inline">
                3. Paper Photo
                {isAiStepDone && !isPhotoStepDone ? " (Optional)" : ""}
              </span>
            </button>
          </div>
        )}
      </Reveal>

      {/* 2. TOP STAGE */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        {/* LEFT 5 COLS: Full unobstructed image on mobile + seamless bottom caption; overlay on sm+ */}
        <Reveal
          y={14}
          delay={0.08}
          className={`group relative flex flex-col overflow-hidden rounded-3xl border-2 border-b-[5px] shadow-xs transition-colors duration-300 sm:min-h-[200px] sm:justify-between sm:p-3.5 lg:col-span-5 ${
            isSecondSceneVerb
              ? "border-purple-200 border-b-purple-400 bg-white sm:bg-purple-100"
              : "border-sky-200 border-b-blue-300 bg-white sm:bg-sky-100"
          }`}
        >
          <div className="relative h-44 w-full shrink-0 overflow-hidden sm:static sm:h-auto">
            {activeSceneData.imageUrl ? (
              <img
                key={activeSceneData.imageUrl}
                src={activeSceneData.imageUrl}
                alt={activeSceneData.verb}
                className="pointer-events-none h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 sm:absolute sm:inset-0"
              />
            ) : (
              <div className="pointer-events-none h-full w-full bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 sm:absolute sm:inset-0" />
            )}

            <div
              className={`pointer-events-none hidden sm:absolute sm:inset-x-0 sm:bottom-0 sm:block sm:h-28 sm:bg-gradient-to-t sm:to-transparent ${
                isSecondSceneVerb
                  ? "from-purple-950/45 via-purple-800/15"
                  : "from-blue-900/45 via-blue-700/15"
              }`}
            />

            <div className="absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2 sm:relative sm:inset-auto">
              {!isPartialTouch && tables.length > 1 ? (
                <div className="inline-flex rounded-xl border border-b-2 border-white/80 border-b-slate-300 bg-white/90 p-0.5 shadow-sm backdrop-blur-md">
                  {tables.map((t, idx) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSceneIdx(idx)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition sm:px-3 sm:text-xs ${
                        effectiveSceneIdx === idx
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
              ) : (
                <span />
              )}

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
          </div>

          <div
            className={`relative z-10 border-t border-slate-100 bg-white px-3.5 py-2.5 text-slate-900 sm:rounded-2xl sm:border sm:border-b-[4px] sm:border-white/90 sm:bg-white/95 sm:py-2 sm:shadow-md sm:backdrop-blur-md ${
              isSecondSceneVerb
                ? "sm:border-b-purple-200/90"
                : "sm:border-b-sky-200/90"
            }`}
          >
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <span
                className={`font-serif text-sm font-black italic sm:text-base ${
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

        {/* RIGHT 7 COLS: Completion Stage OR Active Question */}
        {showCompletionSpotlight && (isTouch1Complete || isTouch2Complete) ? (
          <Reveal
            key="touch-partial-complete"
            y={12}
            className="relative flex flex-col items-center justify-between gap-4 overflow-hidden rounded-3xl border-2 border-b-[5px] border-emerald-200 border-b-emerald-400 bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/50 px-5 py-5 text-center sm:px-6 lg:col-span-7"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-black tracking-wider text-emerald-800 uppercase">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>
                {isTouch1Complete
                  ? "Part 1 of 3 • Singulars Complete!"
                  : "Part 2 of 3 • Plurals Complete!"}
              </span>
            </span>

            <div className="my-auto max-w-md space-y-1.5">
              <h3 className="text-lg font-black tracking-tight text-slate-900 sm:text-2xl">
                {isTouch1Complete
                  ? `You nailed all ${scopedQuestions.length} Singular forms of ${sheet.targets?.[0] || "this verb"}!`
                  : `You nailed all ${scopedQuestions.length} Plural forms of ${sheet.targets?.[0] || "this verb"}!`}
              </h3>
              <p className="text-xs font-semibold leading-relaxed text-slate-500 sm:text-sm">
                {isTouch1Complete
                  ? "Save your Part 1 progress to return to the Learning Hub and continue your milestone!"
                  : "Save your Part 2 progress to return to the Learning Hub — next up is Part 3 with Live AI Review!"}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowCompletionSpotlight(false);
                  if (scopedQuestions[0]) {
                    setFocusedQuestionId(scopedQuestions[0].id);
                  }
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-slate-600 hover:bg-slate-50"
              >
                Edit Answers
              </button>

              <button
                type="button"
                onClick={() =>
                  void saveTouchAndReturnToHub(isTouch1Complete ? 1 : 2)
                }
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-2.5 text-xs font-black text-white shadow-md transition hover:brightness-105 sm:px-6 sm:text-sm"
              >
                <span>
                  {isCurrentTouchAlreadyDone
                    ? "Save & Return to Hub"
                    : isFromHub
                      ? "Save & Return to Hub"
                      : `Save ${isTouch1Complete ? "Singulars" : "Plurals"}`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </Reveal>
        ) : showCompletionSpotlight && allFullSubmitted ? (
          <Reveal
            key="completion-spotlight"
            y={12}
            className="relative flex flex-col justify-between gap-3.5 overflow-hidden rounded-3xl border-2 border-b-[5px] border-emerald-200 border-b-emerald-400 bg-gradient-to-br from-emerald-50/55 via-white to-indigo-50/40 px-4 py-4 sm:px-6 sm:py-5 lg:col-span-7"
          >
            {/* Header + Score Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-black tracking-wider text-emerald-800 uppercase sm:text-[11px]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>
                    {isPhotoStepDone
                      ? "Worksheet Verified"
                      : isAiStepDone
                        ? "AI Review Done"
                        : "Drills Complete"}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-black text-slate-700 ring-1 ring-slate-200/80 sm:text-[11px]">
                  <span>
                    {totalCorrectFull}/{questions.length} Spot-On
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowCompletionSpotlight(false)}
                className="text-xs font-bold text-slate-500 underline hover:text-slate-800"
              >
                Edit Answers
              </button>
            </div>

            {/* Title + Per-Section Mastery Pills */}
            <div className="space-y-2">
              <div>
                <h3 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
                  {isPhotoStepDone
                    ? "All Steps Verified & Locked In! 🏆"
                    : isAiStepDone
                      ? "Optional: Upload Your Handwritten Sheet"
                      : mistakesToReview > 0
                        ? `Ready for Vox to Coach ${mistakesToReview} Ending${mistakesToReview === 1 ? "" : "s"}`
                        : "Perfect Drills! Ready for Live Speaking with Vox"}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {isPhotoStepDone
                    ? "Your written answers, AI coaching, and paper photo are all complete."
                    : isAiStepDone
                      ? "Snap a quick photo of your paper sheet for bonus verification, or head straight back to the hub."
                      : "Lock these forms into spoken memory with 4 rapid rounds on the AI Whiteboard."}
                </p>
              </div>

              {s1Questions.length > 0 && s2Questions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-2.5 py-1 text-[11px] font-black text-blue-700 ring-1 ring-sky-200/80">
                    <Check className="h-3 w-3 stroke-[3]" />
                    <span>
                      Singulier: {s1CorrectCount}/{s1Questions.length}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-purple-50 px-2.5 py-1 text-[11px] font-black text-purple-700 ring-1 ring-purple-200/80">
                    <Check className="h-3 w-3 stroke-[3]" />
                    <span>
                      Pluriel: {s2CorrectCount}/{s2Questions.length}
                    </span>
                  </span>
                </div>
              )}
            </div>

            {/* Vertical 3-Step Column */}
            <div className="flex flex-1 flex-col justify-center gap-2">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-2xs">
                    <Check className="h-4 w-4 stroke-[3]" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-black text-slate-900">
                      1. Written Drills ({submittedFullCount}/{questions.length})
                    </span>
                    <span className="block truncate text-[11px] font-semibold text-emerald-700">
                      All blanks completed &amp; saved
                    </span>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800 uppercase">
                  Done
                </span>
              </div>

              <button
                type="button"
                disabled={isAnalyzingSheet}
                onClick={() =>
                  isAiStepDone
                    ? setActiveTab("WHITEBOARD")
                    : void checkAnswersAndUnlockAi()
                }
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                  isAiStepDone
                    ? "border-emerald-200 bg-emerald-50/75 hover:bg-emerald-50"
                    : "border-indigo-300 bg-indigo-50/90 ring-2 ring-indigo-400/30 hover:bg-indigo-100/80"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs ${
                      isAiStepDone
                        ? "bg-emerald-500"
                        : "bg-gradient-to-b from-indigo-500 to-purple-600"
                    }`}
                  >
                    {isAiStepDone ? (
                      <Check className="h-4 w-4 stroke-[3]" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-black text-slate-900">
                      2. Live 1-on-1 AI Coach Review
                    </span>
                    <span
                      className={`block truncate text-[11px] font-semibold ${
                        isAiStepDone ? "text-emerald-700" : "text-indigo-700"
                      }`}
                    >
                      {isAiStepDone
                        ? "Speaking rounds completed with Vox"
                        : "4 quick speaking & ending rounds with Vox"}
                    </span>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${
                    isAiStepDone
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-indigo-600 text-white"
                  }`}
                >
                  {isAiStepDone ? "Done" : "Up Next"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("SUBMIT")}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                  isPhotoStepDone
                    ? "border-emerald-200 bg-emerald-50/75"
                    : isAiStepDone
                      ? "border-amber-300 bg-amber-50/90 hover:bg-amber-100/70"
                      : "border-slate-200 bg-slate-50/80 hover:bg-slate-100/70"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl shadow-2xs ${
                      isPhotoStepDone
                        ? "bg-emerald-500 text-white"
                        : isAiStepDone
                          ? "bg-amber-400 text-slate-950"
                          : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {isPhotoStepDone ? (
                      <Check className="h-4 w-4 stroke-[3]" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-black text-slate-900">
                      3. Handwritten Paper Photo
                    </span>
                    <span
                      className={`block truncate text-[11px] font-semibold ${
                        isPhotoStepDone
                          ? "text-emerald-700"
                          : isAiStepDone
                            ? "text-amber-800"
                            : "text-slate-500"
                      }`}
                    >
                      {isPhotoStepDone
                        ? "Handwriting verified by AI Vision"
                        : "Optional bonus — write on paper & snap a photo"}
                    </span>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${
                    isPhotoStepDone
                      ? "bg-emerald-100 text-emerald-800"
                      : isAiStepDone
                        ? "bg-amber-200 text-amber-900"
                        : "bg-slate-200/80 text-slate-500"
                  }`}
                >
                  {isPhotoStepDone ? "Verified" : "Optional"}
                </span>
              </button>
            </div>

            {/* Bottom Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              {isPhotoStepDone ? (
                <Link
                  href={isFromHub ? "/learning-hub" : "/sheets"}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-6 py-2.5 text-xs font-black text-white shadow-md transition hover:brightness-105 sm:text-sm"
                >
                  <span>
                    {isFromHub
                      ? "Return to Learning Hub"
                      : "Back to All Spoon Sheets"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : isAiStepDone ? (
                <>
                  <Link
                    href={isFromHub ? "/learning-hub" : "/sheets"}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-slate-600 transition hover:bg-slate-50"
                  >
                    Upload Later · {isFromHub ? "Hub" : "Sheets"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveTab("SUBMIT")}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-2.5 text-xs font-black text-white shadow-md transition hover:brightness-105 sm:text-sm"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Upload Paper Photo</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={isAnalyzingSheet}
                  onClick={() => void checkAnswersAndUnlockAi()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-900 bg-gradient-to-b from-indigo-500 to-purple-600 px-6 py-2.5 text-xs font-black text-white shadow-md transition hover:brightness-105 disabled:opacity-50 sm:text-sm"
                >
                  {isAnalyzingSheet ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Analyzing Sheet...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Check Answers &amp; Start AI Review</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              )}
            </div>
          </Reveal>
        ) : (
          activeQuestion && (
            <Reveal
              y={14}
              delay={0.12}
              className={`relative flex flex-col justify-between gap-3 overflow-hidden rounded-3xl border-2 px-4 py-4 transition-colors duration-300 sm:px-6 lg:col-span-7 ${
                activeStatus === "incorrect"
                  ? "border-rose-300 bg-rose-50/35"
                  : activeStatus === "correct"
                    ? "border-emerald-300 bg-emerald-50/30"
                    : isSecondQuestionVerb
                      ? "border-purple-200/90 bg-purple-50/25"
                      : "border-sky-200/90 bg-sky-50/25"
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute right-4 bottom-2 select-none font-serif text-6xl font-black italic tracking-tighter sm:right-5 sm:text-8xl ${
                  isSecondQuestionVerb
                    ? "text-purple-200/55"
                    : "text-sky-200/65"
                }`}
              >
                #{String(activeQuestionIdx + 1).padStart(2, "0")}
              </span>

              <div className="relative z-10 flex flex-nowrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-black ${
                      isSecondQuestionVerb
                        ? "bg-purple-100 text-purple-700"
                        : "bg-sky-100 text-blue-700"
                    }`}
                  >
                    {activeQuestionIdx + 1} of {scopedQuestions.length}
                  </span>
                  <span className="truncate text-xs font-bold tracking-wide text-slate-500 uppercase">
                    {activeQuestion.sectionTitle || "Drill"} #
                    {activeQuestionIdx + 1}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => askCoachQuestion(activeQuestion)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-b-2 border-slate-200 border-b-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-indigo-300 hover:text-indigo-600 sm:px-3"
                >
                  <HelpCircle
                    className={`h-3.5 w-3.5 ${
                      isSecondQuestionVerb ? "text-purple-500" : "text-blue-500"
                    }`}
                  />
                  <span>Hint</span>
                </button>
              </div>

              <div className="relative z-10 my-auto py-1">
                <div className="text-xl font-black tracking-tight text-slate-900 sm:text-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{splitPrompt[0]}</span>
                    <input
                      type="text"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={answers[activeQuestion.id] || ""}
                      onChange={(e) =>
                        handleEntryChange(activeQuestion.id, e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          submitCurrentAndAdvance();
                        }
                      }}
                      placeholder="verb..."
                      className={`w-32 rounded-2xl border-2 bg-white px-3 py-1 text-center font-serif text-lg font-black italic shadow-inner focus:outline-none sm:w-36 sm:text-2xl ${
                        activeStatus === "incorrect"
                          ? "border-rose-400 text-rose-700 focus:border-rose-600"
                          : activeStatus === "correct"
                            ? "border-emerald-400 text-emerald-700 focus:border-emerald-600"
                            : isSecondQuestionVerb
                              ? "border-purple-400 text-purple-700 focus:border-purple-600"
                              : "border-sky-400 text-blue-700 focus:border-blue-600"
                      }`}
                    />
                  </div>

                  {splitPrompt[1]?.trim() && (
                    <div className="mt-1 block w-full text-slate-900">
                      {splitPrompt[1].trim()}
                    </div>
                  )}
                </div>

                {activeQuestion.translation && (
                  <p className="mt-1.5 text-xs font-medium italic text-slate-500 sm:text-sm">
                    &ldquo;{activeQuestion.translation}&rdquo;
                  </p>
                )}

                {activeStatus === "incorrect" && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {(answers[activeQuestion.id] || "").trim()
                        ? "Not quite — check Page 1 or tap Hint!"
                        : "Type the verb form before continuing."}
                    </span>
                  </p>
                )}
              </div>

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="text-[11px] font-medium text-slate-400 sm:text-xs">
                  <span className="hidden sm:inline">
                    Press{" "}
                    <strong className="font-bold text-slate-600">Enter</strong>{" "}
                    to check •{" "}
                  </span>
                  {isPartialTouch
                    ? `${correctScopedCount}/${scopedQuestions.length} correct`
                    : `${submittedFullCount}/${scopedQuestions.length} checked`}
                </span>

                <button
                  type="button"
                  onClick={submitCurrentAndAdvance}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-b-2 px-4 py-2 text-xs font-black whitespace-nowrap text-white shadow-2xs transition hover:brightness-105 ${
                    isOnFinalBlank
                      ? "border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600"
                      : isSecondQuestionVerb
                        ? "border-purple-900 bg-gradient-to-b from-purple-500 to-indigo-600"
                        : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600"
                  }`}
                >
                  <span>{isOnFinalBlank ? "Finish" : "Next"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </Reveal>
          )
        )}
      </div>

      {/* 3. DRILL LIST: Only renders the pathed section(s) */}
      <div
        className={`grid shrink-0 grid-cols-1 gap-3.5 ${
          visibleSectionGroups.length > 1 ? "lg:grid-cols-2" : "lg:grid-cols-1"
        }`}
      >
        {visibleSectionGroups.map((group, gIdx) => {
          const isSecondGroup = group.groupIdx === 1;
          return (
            <Reveal
              key={group.title}
              y={16}
              delay={0.16 + gIdx * 0.06}
              className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xs"
            >
              <div
                className={`border-b border-slate-100 px-4 py-1.5 text-[11px] font-black tracking-wider uppercase ${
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
                  const status: EntryStatus = entryStatuses[q.id] || "idle";
                  const parts = (q.prompt || "").split(/_{2,}/);
                  const displayNum =
                    group.groupIdx === 1 && !isPartialTouch
                      ? s1Questions.length + qIdx + 1
                      : qIdx + 1;

                  return (
                    <Reveal
                      key={q.id}
                      y={6}
                      delay={0.2 + gIdx * 0.05 + qIdx * 0.02}
                      className={`flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2 text-xs transition sm:px-4 sm:py-1.5 ${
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
                        <span className="w-4 text-slate-400">
                          {displayNum}.
                        </span>
                        <span>{parts[0]}</span>
                        <input
                          type="text"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={answers[q.id] || ""}
                          onFocus={() => {
                            setShowCompletionSpotlight(false);
                            setFocusedQuestionId(q.id);
                          }}
                          onChange={(e) =>
                            handleEntryChange(q.id, e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              submitCurrentAndAdvance();
                            }
                          }}
                          className={`w-24 rounded-full border px-2.5 py-0.5 text-center text-xs font-black transition focus:outline-none ${
                            status === "correct"
                              ? "border-emerald-400 bg-emerald-100/80 text-emerald-900"
                              : status === "incorrect"
                                ? "border-rose-400 bg-rose-50 text-rose-800"
                                : "border-slate-300 bg-slate-50 text-slate-700"
                          }`}
                        />
                        <span>{parts[1]}</span>
                      </div>

                      {status === "correct" && (
                        <Check className="h-4 w-4 shrink-0 stroke-[3] text-emerald-600" />
                      )}
                      {status === "incorrect" && (
                        <X className="h-4 w-4 shrink-0 stroke-[3] text-rose-500" />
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
        y={10}
        delay={0.28}
        className="flex shrink-0 items-center justify-between gap-2 pt-0.5"
      >
        <button
          type="button"
          onClick={() => setActiveTab("PAGE_1")}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black whitespace-nowrap text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="sm:hidden">Page 1: Tables</span>
          <span className="hidden sm:inline">Back to Page 1: Tables</span>
        </button>

        <span className="hidden text-xs font-bold text-slate-400 sm:inline">
          Press Enter or Next to check each blank
        </span>
      </Reveal>
    </div>
  );
}