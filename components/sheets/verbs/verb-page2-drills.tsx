"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Camera, Check, CircleDot, Sparkles } from "lucide-react";
import { playSfx } from "@/lib/sfx";
import { useSheet, foldAccents } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { DrillSceneCard } from "./drills/drill-scene-card";
import {
  FullCompletionCard,
  PartialCompletionCard,
} from "./drills/drill-completion-card";
import {
  DrillActiveCard,
  DrillList,
  type DrillBorderFlash,
  type EntryStatus,
} from "./drills/drill-inputs";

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
    targetLangCode,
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

  const [entryStatuses, setEntryStatuses] = useState<
    Record<string, EntryStatus>
  >(() => {
    const init: Record<string, EntryStatus> = {};
    questions.forEach((q) => {
      const val = (answers[q.id] || "").trim();
      init[q.id] =
        val && foldAccents(val) === foldAccents((q.correctAnswer || "").trim())
          ? "correct"
          : "idle";
    });
    return init;
  });

  const [borderFlash, setBorderFlash] = useState<DrillBorderFlash | null>(null);

  const triggerBorderFlash = (kind: "correct" | "incorrect") => {
    setBorderFlash((prev) => ({ kind, nonce: (prev?.nonce ?? 0) + 1 }));
  };

  useEffect(() => {
    if (!borderFlash) return;
    const timer = window.setTimeout(() => setBorderFlash(null), 650);
    return () => window.clearTimeout(timer);
  }, [borderFlash]);

  const handleEntryChange = (questionId: string, value: string) => {
    setAnswer(questionId, value);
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
  }, [
    effectiveSceneIdx,
    tables,
    sheet.targets,
    verbIntros,
    verbIntroImageUrls,
  ]);

  const submitCurrentAndAdvance = () => {
    if (!activeQuestion || scopedQuestions.length === 0) return;

    const rawVal = (answers[activeQuestion.id] || "").trim();
    const matched = isAnswerCorrect(activeQuestion, rawVal);

    if (isPartialTouch) {
      if (!matched) {
        playSfx("wrong");
        triggerBorderFlash("incorrect");
        setEntryStatuses((prev) => ({
          ...prev,
          [activeQuestion.id]: "incorrect",
        }));
        return;
      }

      playSfx("correct");
      triggerBorderFlash("correct");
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

    if (!rawVal) {
      playSfx("wrong");
      triggerBorderFlash("incorrect");
      setEntryStatuses((prev) => ({
        ...prev,
        [activeQuestion.id]: "incorrect",
      }));
      return;
    }

    const nextStatus: EntryStatus = matched ? "correct" : "incorrect";
    if (matched) {
      playSfx("correct");
      triggerBorderFlash("correct");
      setAnswer(activeQuestion.id, activeQuestion.correctAnswer);
    } else {
      playSfx("wrong");
      triggerBorderFlash("incorrect");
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
  }, [
    isTouch1Only,
    isTouch2Only,
    s1Questions,
    s2Questions,
    questions,
    tables,
    sheet.id,
  ]);

  const remainingUnsolvedCount = useMemo(() => {
    if (!activeQuestion) return 0;
    return scopedQuestions.filter((q) => {
      if (q.id === activeQuestion.id) return false;
      if (isPartialTouch) return entryStatuses[q.id] !== "correct";
      return !answers[q.id]?.trim() || entryStatuses[q.id] === "idle";
    }).length;
  }, [activeQuestion, scopedQuestions, isPartialTouch, entryStatuses, answers]);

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
        <DrillSceneCard
          scene={activeSceneData}
          tables={tables}
          effectiveSceneIdx={effectiveSceneIdx}
          isSecondSceneVerb={isSecondSceneVerb}
          isPartialTouch={isPartialTouch}
          onSelectScene={setSceneIdx}
          onSpeak={speakText}
        />

        {showCompletionSpotlight && (isTouch1Complete || isTouch2Complete) ? (
          <PartialCompletionCard
            isTouch1Complete={isTouch1Complete}
            scopedCount={scopedQuestions.length}
            verbLabel={sheet.targets?.[0] || "this verb"}
            isCurrentTouchAlreadyDone={isCurrentTouchAlreadyDone}
            isFromHub={isFromHub}
            onEditAnswers={() => {
              setShowCompletionSpotlight(false);
              if (scopedQuestions[0]) {
                setFocusedQuestionId(scopedQuestions[0].id);
              }
            }}
            onSave={() =>
              void saveTouchAndReturnToHub(isTouch1Complete ? 1 : 2)
            }
          />
        ) : showCompletionSpotlight && allFullSubmitted ? (
          <FullCompletionCard
            isPhotoStepDone={isPhotoStepDone}
            isAiStepDone={isAiStepDone}
            isAnalyzingSheet={isAnalyzingSheet}
            isFromHub={isFromHub}
            totalQuestions={questions.length}
            submittedFullCount={submittedFullCount}
            totalCorrectFull={totalCorrectFull}
            mistakesToReview={mistakesToReview}
            s1Count={s1Questions.length}
            s1CorrectCount={s1CorrectCount}
            s2Count={s2Questions.length}
            s2CorrectCount={s2CorrectCount}
            onEditAnswers={() => setShowCompletionSpotlight(false)}
            onCheckAnswersAndUnlockAi={() => void checkAnswersAndUnlockAi()}
            onOpenWhiteboard={() => setActiveTab("WHITEBOARD")}
            onOpenSubmit={() => setActiveTab("SUBMIT")}
          />
        ) : (
          activeQuestion && (
            <DrillActiveCard
              question={activeQuestion}
              questionIdx={activeQuestionIdx}
              scopedCount={scopedQuestions.length}
              answerValue={answers[activeQuestion.id] || ""}
              status={entryStatuses[activeQuestion.id] || "idle"}
              borderFlash={borderFlash}
              isSecondQuestionVerb={isSecondQuestionVerb}
              isPartialTouch={isPartialTouch}
              progressCount={
                isPartialTouch ? correctScopedCount : submittedFullCount
              }
              isOnFinalBlank={remainingUnsolvedCount === 0}
              targetLangCode={targetLangCode}
              onSpeak={speakText}
              onVoiceSolved={(qId, correctAnswer) => {
                playSfx("correct");
                triggerBorderFlash("correct");
                setAnswer(qId, correctAnswer);
                setEntryStatuses((prev) => ({ ...prev, [qId]: "correct" }));
              }}
              onChangeAnswer={(value) =>
                handleEntryChange(activeQuestion.id, value)
              }
              onSubmit={submitCurrentAndAdvance}
              onAskHint={() => askCoachQuestion(activeQuestion)}
            />
          )
        )}
      </div>

      {/* 3. DRILL LIST */}
      <DrillList
        groups={visibleSectionGroups}
        answers={answers}
        entryStatuses={entryStatuses}
        activeQuestionId={activeQuestion?.id}
        showCompletionSpotlight={showCompletionSpotlight}
        isPartialTouch={isPartialTouch}
        s1Count={s1Questions.length}
        onFocusQuestion={(id) => {
          setShowCompletionSpotlight(false);
          setFocusedQuestionId(id);
        }}
        onChangeAnswer={handleEntryChange}
        onSubmit={submitCurrentAndAdvance}
      />

      {/* 4. PAGE 2 FOOTER (Desktop only — mobile uses unified bottom dock) */}
      <Reveal
        y={10}
        delay={0.28}
        className="hidden shrink-0 items-center justify-between gap-2 pt-0.5 md:flex"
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