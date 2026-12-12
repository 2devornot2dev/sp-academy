// components/sheets/sheet-ai-whiteboard.tsx
"use client";

import React from "react";
import {
  Sparkles,
  Volume2,
  CheckCircle2,
  BookOpen,
  Lightbulb,
  Wrench,
  Zap,
  ArrowRight,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { playSfx } from "@/lib/sfx";
import { useSheet } from "@/context/sheet-context";
import { useSprite } from "@/context/sprite-context";
import { Reveal } from "@/components/ui/misc/reveal";

function buildMaskedSentence(fullSentence: string, targetVerb: string) {
  if (!fullSentence || !targetVerb) {
    return { before: fullSentence, blank: "___", after: "" };
  }
  const escaped = targetVerb.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`\\b(${escaped})\\b`, "i");
  const match = fullSentence.match(regex);

  if (!match || match.index === undefined) {
    return { before: fullSentence, blank: targetVerb, after: "" };
  }

  return {
    before: fullSentence.slice(0, match.index),
    blank: match[0],
    after: fullSentence.slice(match.index + match[0].length),
  };
}

export function SheetAiWhiteboard() {
  const {
    tables,
    activeReviewStep,
    reviewSteps,
    currentReviewStepIdx,
    selectReviewStep,
    acknowledgeAndAdvanceStep,
    isStepSolved,
    setIsStepSolved,
    isAiReviewFinished,
    whiteboardCoachCard,
    highlightedRowId,
    playRowAudio,
    speakText,
    setActiveTab,
  } = useSheet();

  const { spriteName } = useSprite();
  const coachName = spriteName || "Vox";

  const displayedStep =
    activeReviewStep ||
    reviewSteps[
      Math.min(currentReviewStepIdx, Math.max(0, reviewSteps.length - 1))
    ] ||
    null;

  const isSecondVerbStep = Boolean(
    displayedStep?.rowId?.startsWith("t2") ||
      displayedStep?.questionId?.startsWith("s2"),
  );

  const totalSteps = Math.max(1, reviewSteps.length);
  const stepNum = Math.min(totalSteps, currentReviewStepIdx + 1);

  const isQuizStep =
    displayedStep && displayedStep.stepType !== "MISTAKE_ENDING";
  const revealAnswer = !isQuizStep || isStepSolved || isAiReviewFinished;

  const masked = displayedStep
    ? buildMaskedSentence(
        displayedStep.fullSentence,
        displayedStep.correctAnswer,
      )
    : null;

  const handleWhiteboardPick = (opt: string) => {
    if (!displayedStep) return;
    const isCorrect =
      opt.trim().toLowerCase() ===
      displayedStep.correctAnswer.trim().toLowerCase();

    if (isCorrect) {
      setIsStepSolved(true);
      playSfx("correct");
      speakText(displayedStep.fullSentence);
      setTimeout(() => {
        void acknowledgeAndAdvanceStep();
      }, 950);
    } else {
      playSfx("wrong");
      toast.info(
        `Look at the highlighted row below—use "${displayedStep.correctAnswer}" for this subject!`,
      );
    }
  };

  return (
    <div className="flex flex-col gap-5 p-5 sm:p-6">
      {/* 1. WHITEBOARD HEADER + STEP PROGRESS PILLS */}
      <Reveal
        y={10}
        duration={0.3}
        className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4"
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm ${
              isSecondVerbStep
                ? "bg-gradient-to-br from-purple-500 to-indigo-600"
                : "bg-gradient-to-br from-sky-400 to-blue-600"
            }`}
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-[11px] font-black tracking-wider uppercase ${
                  isSecondVerbStep ? "text-purple-600" : "text-blue-600"
                }`}
              >
                {coachName}&apos;s Interactive AI Whiteboard
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800 uppercase">
                Live Teaching Stage
              </span>
            </div>
            <h2 className="text-base font-black text-slate-900 sm:text-lg">
              {displayedStep
                ? `Step ${stepNum} of ${totalSteps}: ${
                    displayedStep.stepType === "MISTAKE_ENDING"
                      ? `Grammar Fix (Question #${displayedStep.number})`
                      : `Interactive Verb Drill (${displayedStep.verbLabel})`
                  }`
                : "Interactive Verb Conjugation & Grammar Board"}
            </h2>
          </div>
        </div>

        {reviewSteps.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {reviewSteps.map((s, idx) => {
              const isCurrent = idx === currentReviewStepIdx;
              const isPast = idx < currentReviewStepIdx || isAiReviewFinished;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectReviewStep(idx)}
                  className={`flex h-8 items-center gap-1 rounded-xl px-3 text-xs font-black transition ${
                    isCurrent
                      ? isSecondVerbStep
                        ? "border-b-2 border-purple-900 bg-gradient-to-b from-purple-500 to-indigo-600 text-white shadow-xs"
                        : "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-xs"
                      : isPast
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                  }`}
                >
                  {isPast && <Check className="h-3 w-3 stroke-[3]" />}
                  <span>Step {idx + 1}</span>
                </button>
              );
            })}
          </div>
        )}
      </Reveal>

      {/* 2. MAIN WHITEBOARD STAGE: Color-Matched to Verb 1 (Blue) vs Verb 2 (Purple) + Forced 2-Line Sentence Break */}
      {displayedStep && masked ? (
        <Reveal
          key={displayedStep.id}
          y={14}
          duration={0.35}
          className={`relative overflow-hidden rounded-3xl border-2 border-b-[6px] p-5 text-slate-900 shadow-sm transition-colors duration-300 sm:p-7 ${
            isSecondVerbStep
              ? "border-purple-200 border-b-purple-300 bg-gradient-to-br from-purple-50/90 via-white to-indigo-50/60"
              : "border-sky-200 border-b-blue-300 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/60"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-black uppercase ${
                displayedStep.stepType === "MISTAKE_ENDING"
                  ? "border border-amber-300 bg-amber-100 text-amber-900"
                  : isSecondVerbStep
                    ? "border border-purple-200 bg-purple-100 text-purple-800"
                    : "border border-sky-200 bg-sky-100 text-blue-800"
              }`}
            >
              {displayedStep.stepType === "MISTAKE_ENDING" ? (
                <>
                  <Wrench className="h-3.5 w-3.5" />
                  Ending Breakdown • Question #{displayedStep.number}
                </>
              ) : (
                <>
                  <Zap className="h-3.5 w-3.5" />
                  Complete the Sentence • {displayedStep.verbLabel}
                </>
              )}
            </span>

            <button
              type="button"
              onClick={() =>
                speakText(
                  revealAnswer
                    ? displayedStep.fullSentence
                    : displayedStep.correctAnswer,
                )
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border border-b-2 border-slate-200 border-b-slate-300 bg-white px-3 py-1.5 text-xs font-black shadow-2xs transition ${
                isSecondVerbStep
                  ? "text-purple-600 hover:bg-purple-50"
                  : "text-blue-600 hover:bg-sky-50"
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Hear Audio</span>
            </button>
          </div>

          {/* FORCED 2-LINE SENTENCE BREAK: Line 1 = Subject + Verb Blank | Line 2 = Rest of Sentence */}
          <div className="mt-6 text-2xl font-black tracking-tight text-slate-900 sm:text-4xl">
            <div className="flex flex-wrap items-center gap-3">
              <span>{masked.before}</span>
              {revealAnswer ? (
                <span className="inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 border-emerald-400 border-b-emerald-600 bg-emerald-50 px-5 py-1.5 font-serif italic text-emerald-700 shadow-xs">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                  {masked.blank}
                </span>
              ) : (
                <span
                  className={`inline-flex min-w-[120px] items-center justify-center rounded-2xl border-2 border-dashed bg-white px-5 py-1.5 shadow-inner ${
                    isSecondVerbStep
                      ? "border-purple-400 text-purple-600"
                      : "border-sky-400 text-blue-600"
                  }`}
                >
                  ?
                </span>
              )}
            </div>

            {masked.after?.trim() && (
              <div className="mt-2 block w-full text-slate-900">
                {masked.after.trim()}
              </div>
            )}
          </div>

          {/* ENGLISH TRANSLATION SUBTITLE */}
          <p className="mt-3 text-base font-bold text-slate-500">
            English Meaning:{" "}
            <span className="italic text-slate-800">
              &ldquo;{displayedStep.translation}&rdquo;
            </span>
          </p>

          {/* INTERACTIVE WHITEBOARD CONTROLS OR MEMORY RULE */}
          <div className="mt-6 flex flex-col gap-4 border-t border-slate-200/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs sm:text-sm">
              <Lightbulb className="h-4 w-4 shrink-0 text-amber-500" />
              <span>
                {revealAnswer
                  ? displayedStep.endingTip
                  : "Match the subject pronoun above to the highlighted row in the verb table below!"}
              </span>
            </div>

            {displayedStep.stepType === "MISTAKE_ENDING" ? (
              <button
                type="button"
                onClick={() => void acknowledgeAndAdvanceStep()}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-3 text-xs font-black text-white shadow-md transition hover:brightness-105 sm:text-sm"
              >
                <Check className="h-4 w-4 stroke-[3]" />
                <span>Got It — Next Step</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex shrink-0 items-center gap-2.5">
                {[
                  displayedStep.correctAnswer,
                  displayedStep.distractorOption,
                ].map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleWhiteboardPick(opt)}
                    className={`rounded-2xl border-2 border-b-4 px-6 py-2.5 text-sm font-black transition active:translate-y-0.5 ${
                      idx === 0
                        ? "border-sky-400 border-b-blue-700 bg-gradient-to-b from-sky-400 to-blue-600 text-white hover:brightness-105"
                        : "border-purple-400 border-b-purple-800 bg-gradient-to-b from-purple-500 to-indigo-600 text-white hover:brightness-105"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Reveal>
      ) : (
        <Reveal
          y={12}
          duration={0.35}
          className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/60 p-5 text-center"
        >
          <p className="text-sm font-black text-indigo-950">
            Complete your answers on Page 2 to launch {coachName}&apos;s live
            step-by-step whiteboard!
          </p>
          <button
            type="button"
            onClick={() => setActiveTab("PAGE_2")}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700"
          >
            <span>Go to Page 2: Drills</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </Reveal>
      )}

      {/* OPTIONAL: AI PUSHED COACH PRONUNCIATION CARD */}
      {whiteboardCoachCard && (
        <Reveal
          key={whiteboardCoachCard.targetPhrase}
          y={10}
          duration={0.3}
          className="flex items-center justify-between gap-4 rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-4"
        >
          <div className="space-y-0.5">
            <span className="text-[10px] font-black tracking-wider text-indigo-600 uppercase">
              {whiteboardCoachCard.emoji || "🗣️"} Coach Spotlight Phrase
            </span>
            <p className="text-lg font-black text-slate-900">
              {whiteboardCoachCard.targetPhrase}
            </p>
            {whiteboardCoachCard.meaning && (
              <p className="text-xs font-bold text-slate-600">
                Meaning: &ldquo;{whiteboardCoachCard.meaning}&rdquo;
              </p>
            )}
            {whiteboardCoachCard.pronunciationTip && (
              <p className="text-xs font-semibold text-indigo-700">
                Tip: {whiteboardCoachCard.pronunciationTip}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => speakText(whiteboardCoachCard.targetPhrase)}
            className="rounded-xl border border-indigo-200 bg-white p-2.5 text-indigo-700 shadow-2xs hover:bg-indigo-100"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </Reveal>
      )}

      {/* 3. FULL VERB CONJUGATION LADDERS (Table 1 = Blue highlight, Table 2 = Purple highlight) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="inline-flex items-center gap-1.5 text-xs font-black tracking-wider text-slate-500 uppercase">
            <BookOpen className="h-3.5 w-3.5 text-blue-600" />
            <span>
              Full Verb Conjugation Reference (Active Subject Highlighted)
            </span>
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tables.map((table, tIdx) => {
            const isSecondTable = tIdx === 1;
            return (
              <Reveal
                key={table.id}
                delay={0.08 * (tIdx + 1)}
                y={14}
                duration={0.35}
                className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-50/60"
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
                  <div>
                    <span
                      className={`text-sm font-black uppercase ${
                        isSecondTable ? "text-purple-700" : "text-blue-700"
                      }`}
                    >
                      {table.verb}
                    </span>
                    <span className="ml-2 text-xs font-bold text-slate-500">
                      ({table.meaning})
                    </span>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${
                      isSecondTable
                        ? "bg-purple-100 text-purple-700"
                        : "bg-sky-100 text-blue-700"
                    }`}
                  >
                    {table.tense || "Présent"}
                  </span>
                </div>

                <div className="divide-y divide-slate-200/70">
                  {(table.rows || []).map((row) => {
                    const isRowHighlighted = displayedStep?.rowId
                      ? displayedStep.rowId === row.id
                      : highlightedRowId === row.id;

                    return (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() =>
                          void playRowAudio(
                            row,
                            `${row.subject} ${row.conjugation}`,
                          )
                        }
                        className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-xs transition ${
                          isRowHighlighted
                            ? isSecondTable
                              ? "bg-purple-600 font-black text-white"
                              : "bg-blue-600 font-black text-white"
                            : "font-bold text-slate-700 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-16 ${
                              isRowHighlighted
                                ? "text-white/85"
                                : "text-slate-500"
                            }`}
                          >
                            {row.subject}
                          </span>
                          <span
                            className={`rounded-lg px-2.5 py-0.5 text-xs font-black ${
                              isRowHighlighted
                                ? isSecondTable
                                  ? "bg-white text-purple-700 shadow-2xs"
                                  : "bg-white text-blue-700 shadow-2xs"
                                : isSecondTable
                                  ? "bg-purple-50 text-purple-700"
                                  : "bg-sky-50 text-blue-700"
                            }`}
                          >
                            {row.conjugation}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={
                              isRowHighlighted
                                ? "text-white/85"
                                : "text-slate-400"
                            }
                          >
                            {row.translation}
                          </span>
                          <Volume2 className="h-3.5 w-3.5 opacity-75" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </div>
  );
}
