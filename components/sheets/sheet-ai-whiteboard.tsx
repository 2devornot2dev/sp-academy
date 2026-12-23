// components/sheets/sheet-ai-whiteboard.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Volume2,
  CheckCircle2,
  BookOpen,
  Lightbulb,
  Wrench,
  Zap,
  ArrowRight,
  ArrowLeft,
  Check,
  Camera,
  Upload,
  Trash2,
  Loader2,
  Trophy,
  Printer,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { playSfx } from "@/lib/sfx";
import { useSheet } from "@/context/sheet-context";
import { useSprite } from "@/context/sprite-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { WhiteboardVerbArt } from "./whiteboard-verb-art";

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
    sheet,
    tables,
    questions,
    isFromHub,
    isAiSessionLive,
    activeReviewStep,
    reviewSteps,
    currentReviewStepIdx,
    selectReviewStep,
    acknowledgeAndAdvanceStep,
    isStepSolved,
    setIsStepSolved,
    isAiReviewFinished,
    isAiTimeExhausted,
    highlightedRowId,
    playRowAudio,
    speakText,
    setActiveTab,
    uploadedFiles,
    openFilePicker,
    removeUploadedFile,
    isSubmitting,
    submitPhotoAndGrade,
  } = useSheet();

  const { spriteName } = useSprite();
  const coachName = spriteName || "Vox";
  const returnHref = isFromHub ? "/learning-hub" : "/sheets";

  const isDoneWithAiHelper = isAiReviewFinished || isAiTimeExhausted;
  const [inspectBoardAfterDone, setInspectBoardAfterDone] = useState(false);

  const safeIdx = Math.min(
    currentReviewStepIdx,
    Math.max(0, reviewSteps.length - 1),
  );
  const displayedStep = activeReviewStep || reviewSteps[safeIdx] || null;

  const isSecondVerbStep = Boolean(
    displayedStep?.rowId?.startsWith("t2") ||
      displayedStep?.questionId?.startsWith("s2"),
  );

  const totalSteps = Math.max(1, reviewSteps.length);
  const stepNum = Math.min(totalSteps, safeIdx + 1);

  const isQuizStep =
    displayedStep && displayedStep.stepType !== "MISTAKE_ENDING";
  const revealAnswer = !isQuizStep || isStepSolved || isDoneWithAiHelper;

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
    } else {
      playSfx("wrong");
      toast.info("Not quite — try the other option for this subject!");
    }
  };

  // ==========================================================================
  // GLOBAL COMPLETION & OPTIONAL PAPER PHOTO HANDOFF STAGE
  // ==========================================================================
  if (isDoneWithAiHelper && !inspectBoardAfterDone) {
    const verb1 = tables[0]?.verb || sheet.targets?.[0] || "Verb 1";
    const verb2 = tables[1]?.verb || sheet.targets?.[1] || "Verb 2";
    const base1 = verb1.replace(/\s*\([^)]*\)\s*$/, "").trim();
    const base2 = verb2.replace(/\s*\([^)]*\)\s*$/, "").trim();
    const matrixLabel =
      base1 && base2 && base1.toLowerCase() === base2.toLowerCase()
        ? `${base1} Synced`
        : `${base1} & ${base2} Synced`;

    return (
      <div className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6">
        {/* Top Row: Completion Header + Option to Inspect Board */}
        <Reveal
          y={12}
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-b-2 border-emerald-700 bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-sm">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-black tracking-wider text-emerald-600 uppercase">
                AI Coaching Session Complete
              </span>
              <h2 className="text-lg font-black text-slate-900 sm:text-xl">
                Great work locking in{" "}
                <span className="font-serif italic text-blue-600">{verb1}</span>{" "}
                &amp;{" "}
                <span className="font-serif italic text-purple-600">
                  {verb2}
                </span>
                !
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setInspectBoardAfterDone(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Review Whiteboard Steps</span>
          </button>
        </Reveal>

        {/* 3-Milestone Session Recap Strip */}
        <Reveal
          y={14}
          delay={0.06}
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <div className="flex items-center gap-3 rounded-2xl border-2 border-b-[4px] border-emerald-200 border-b-emerald-300 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/40 px-3.5 py-3 shadow-2xs">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-b-2 border-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-600 text-white shadow-2xs">
              <Check className="h-4 w-4 stroke-[3]" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-black tracking-wider text-emerald-700 uppercase">
                Step 1 &bull; Done
              </span>
              <span className="block truncate text-xs font-black text-slate-900 sm:text-[13px]">
                {questions.length}/{questions.length} Digital Drills
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border-2 border-b-[4px] border-sky-200 border-b-sky-300 bg-gradient-to-br from-sky-50/90 via-white to-blue-50/40 px-3.5 py-3 shadow-2xs">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-b-2 border-blue-700 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs">
              <Check className="h-4 w-4 stroke-[3]" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-black tracking-wider text-blue-700 uppercase">
                Step 2 &bull; Done
              </span>
              <span className="block truncate text-xs font-black text-slate-900 sm:text-[13px]">
                1-on-1 Review with {coachName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border-2 border-b-[4px] border-purple-200 border-b-purple-300 bg-gradient-to-br from-purple-50/90 via-white to-indigo-50/40 px-3.5 py-3 shadow-2xs">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-b-2 border-purple-800 bg-gradient-to-b from-purple-500 to-indigo-600 text-white shadow-2xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-black tracking-wider text-purple-700 uppercase">
                Word Matrix
              </span>
              <span className="block truncate text-xs font-black text-slate-900 sm:text-[13px]">
                {matrixLabel}
              </span>
            </div>
          </div>
        </Reveal>

        {/* Center Main Stage: Optional Handwritten Paper Photo Upload + Print */}
        <Reveal
          y={16}
          delay={0.12}
          className="flex flex-1 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-emerald-300 bg-gradient-to-br from-emerald-50/50 via-white to-sky-50/40 p-6 text-center"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-2xs">
            <Camera className="h-7 w-7" />
          </div>

          <span className="mt-3 rounded-full bg-emerald-100 px-3 py-0.5 text-[10px] font-black tracking-wider text-emerald-800 uppercase">
            Optional Bonus • Handwriting Check
          </span>

          <h3 className="mt-1.5 text-lg font-black text-slate-900 sm:text-xl">
            Upload Your Handwritten Paper Worksheet
          </h3>
          <p className="mt-1 max-w-md text-xs font-semibold leading-relaxed text-slate-500 sm:text-sm">
            Print this sheet or write out your{" "}
            <strong className="text-blue-600">{verb1}</strong> and{" "}
            <strong className="text-purple-600">{verb2}</strong> answers on
            paper, then snap a photo—or upload it later anytime.
          </p>

          {uploadedFiles.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {uploadedFiles.map((file, idx) => (
                <div
                  key={idx}
                  className="group relative h-16 w-16 overflow-hidden rounded-xl border-2 border-emerald-400 bg-white shadow-xs"
                >
                  <img
                    src={file.previewUrl}
                    alt={file.name}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeUploadedFile(idx)}
                    className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-white opacity-0 transition group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex w-full max-w-xs flex-col gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-5 py-3 text-xs font-black text-slate-700 shadow-2xs transition hover:bg-slate-50 sm:text-sm"
            >
              <Printer className="h-4 w-4 text-blue-600" />
              <span>Print Worksheet</span>
            </button>

            <button
              type="button"
              onClick={openFilePicker}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-emerald-300 border-b-emerald-500 bg-emerald-50 px-5 py-3 text-xs font-black text-emerald-900 shadow-2xs transition hover:bg-emerald-100 sm:text-sm"
            >
              <Upload className="h-4 w-4 text-emerald-600" />
              <span>
                {uploadedFiles.length > 0
                  ? "Add Another Photo"
                  : "Choose Paper Photo"}
              </span>
            </button>

            {uploadedFiles.length > 0 && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void submitPhotoAndGrade()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-3 text-xs font-black text-white shadow-md transition hover:brightness-105 disabled:opacity-50 sm:text-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying Handwriting...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Verify &amp; Complete Sheet</span>
                  </>
                )}
              </button>
            )}
          </div>
        </Reveal>

        {/* Bottom Navigation Bar */}
        <Reveal
          y={10}
          delay={0.18}
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <button
            type="button"
            onClick={() => setActiveTab("PAGE_1")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-black text-slate-600 hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Page 1: Tables</span>
          </button>

          <Link
            href={returnHref}
            className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105 sm:text-sm"
          >
            <span>
              {isFromHub ? "Return to Learning Hub" : "Back to All Spoon Sheets"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </div>
    );
  }

  // ==========================================================================
  // LIVE INTERACTIVE WHITEBOARD STAGE
  // ==========================================================================
  return (
    <div className="flex h-full flex-col justify-between gap-3.5 p-4 sm:p-5">
      {/* 1. SINGLE-ROW WHITEBOARD HEADER */}
      <Reveal
        y={10}
        duration={0.3}
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 lg:flex-nowrap"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs ${
              isSecondVerbStep
                ? "bg-gradient-to-br from-purple-500 to-indigo-600"
                : "bg-gradient-to-br from-sky-400 to-blue-600"
            }`}
          >
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-black tracking-wider uppercase ${
                  isSecondVerbStep ? "text-purple-600" : "text-blue-600"
                }`}
              >
                {coachName}&apos;s AI Whiteboard
              </span>
              {isDoneWithAiHelper && (
                <button
                  type="button"
                  onClick={() => setInspectBoardAfterDone(false)}
                  className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800 underline"
                >
                  Back to Completion Screen
                </button>
              )}
            </div>
            <h2 className="truncate text-sm font-black text-slate-900 sm:text-base">
              {displayedStep
                ? `Step ${stepNum} of ${totalSteps}: ${
                    displayedStep.stepType === "MISTAKE_ENDING"
                      ? `Grammar Fix (#${displayedStep.number})`
                      : `Interactive Verb Drill (${displayedStep.verbLabel})`
                  }`
                : "Interactive Verb Conjugation Board"}
            </h2>
          </div>
        </div>

        {reviewSteps.length > 0 && (
          <div className="flex shrink-0 items-center gap-1">
            {reviewSteps.map((s, idx) => {
              const isCurrent = idx === safeIdx;
              const isPast = idx < safeIdx || isDoneWithAiHelper;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectReviewStep(idx)}
                  className={`flex h-7 items-center gap-1 rounded-xl px-2.5 text-xs font-black transition ${
                    isCurrent
                      ? isSecondVerbStep
                        ? "border-b-2 border-purple-900 bg-gradient-to-b from-purple-500 to-indigo-600 text-white shadow-2xs"
                        : "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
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

      {/* 2. MAIN WHITEBOARD STAGE */}
      {displayedStep && masked ? (
        <Reveal
          key={displayedStep.id}
          y={12}
          duration={0.3}
          className={`relative flex flex-1 flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[5px] px-6 py-4 text-slate-900 shadow-2xs transition-colors duration-300 ${
            isSecondVerbStep
              ? "border-purple-200 border-b-purple-300 bg-gradient-to-br from-purple-50/90 via-white to-indigo-50/60"
              : "border-sky-200 border-b-blue-300 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/60"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-black uppercase ${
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

            {revealAnswer && (
              <button
                type="button"
                onClick={() => speakText(displayedStep.fullSentence)}
                className={`inline-flex items-center gap-1.5 rounded-xl border border-b-2 border-slate-200 border-b-slate-300 bg-white px-3 py-1 text-xs font-black shadow-2xs transition ${
                  isSecondVerbStep
                    ? "text-purple-600 hover:bg-purple-50"
                    : "text-blue-600 hover:bg-sky-50"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Hear Audio</span>
              </button>
            )}
          </div>

          {/* Balanced 2-Column Stage: Active Sentence Left | Typographic Verb Art Right */}
          <div className="my-auto grid grid-cols-1 items-center gap-4 py-2 md:grid-cols-12">
            <div className="md:col-span-6">
              <div className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span>{masked.before}</span>
                  {revealAnswer ? (
                    <span className="inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 border-emerald-400 border-b-emerald-600 bg-emerald-50 px-4 py-1 font-serif italic text-emerald-700 shadow-2xs">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      {masked.blank}
                    </span>
                  ) : (
                    <span
                      className={`inline-flex min-w-[110px] items-center justify-center rounded-2xl border-2 border-dashed bg-white px-4 py-1 shadow-inner ${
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
                  <div className="mt-1.5 block w-full text-slate-900">
                    {masked.after.trim()}
                  </div>
                )}
              </div>

              <p className="mt-2 text-sm font-bold text-slate-500">
                English Meaning:{" "}
                <span className="italic text-slate-800">
                  &ldquo;{displayedStep.translation}&rdquo;
                </span>
              </p>
            </div>

            <div className="hidden md:col-span-6 md:flex md:items-center md:justify-center">
              <WhiteboardVerbArt
                tables={tables}
                isSecondVerbStep={isSecondVerbStep}
                activeRowId={displayedStep.rowId || highlightedRowId}
                revealAnswer={revealAnswer}
                onPlayRow={(row, phrase) => void playRowAudio(row, phrase)}
              />
            </div>
          </div>

          {/* Bottom Controls Row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs">
              <Lightbulb className="h-4 w-4 shrink-0 text-amber-500" />
              <span>
                {revealAnswer
                  ? displayedStep.endingTip
                  : "Pick the matching verb for the highlighted pronoun — the answer unlocks once you tap!"}
              </span>
            </div>

            {isAiSessionLive ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/90 px-3 py-1.5 text-[11px] font-black text-slate-500 ring-1 ring-slate-200/80">
                <span>Answer in {coachName}&apos;s dock</span>
                <ArrowRight className="h-3.5 w-3.5 text-blue-600" />
              </span>
            ) : displayedStep.stepType === "MISTAKE_ENDING" ? (
              <button
                type="button"
                onClick={() => void acknowledgeAndAdvanceStep()}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105"
              >
                <Check className="h-4 w-4 stroke-[3]" />
                <span>Got It — Next Step</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex shrink-0 items-center gap-2">
                {[
                  displayedStep.correctAnswer,
                  displayedStep.distractorOption,
                ].map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleWhiteboardPick(opt)}
                    className={`rounded-2xl border-2 border-b-4 px-5 py-2 text-sm font-black transition active:translate-y-0.5 ${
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
          duration={0.3}
          className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-indigo-200 bg-indigo-50/60 p-5 text-center"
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

      {/* 3. FULL VERB CONJUGATION LADDERS */}
      <div className="shrink-0 space-y-2">
        <h3 className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-wider text-slate-400 uppercase">
          <BookOpen className="h-3.5 w-3.5 text-blue-600" />
          <span>
            {revealAnswer
              ? "Full Verb Conjugation Reference (Active Subject Highlighted)"
              : "Full Verb Conjugation Reference (Active Answer Hidden Until Solved)"}
          </span>
        </h3>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {tables.map((table, tIdx) => {
            const isSecondTable = tIdx === 1;
            return (
              <Reveal
                key={table.id}
                delay={0.06 * (tIdx + 1)}
                y={12}
                duration={0.3}
                className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-50/60"
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2">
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

                    // Cover the active conjugation while quizzing so the table doesn't spoil the answer
                    const hideRowAnswer = isRowHighlighted && !revealAnswer;

                    return (
                      <button
                        key={row.id}
                        type="button"
                        disabled={hideRowAnswer}
                        onClick={() => {
                          if (hideRowAnswer) return;
                          void playRowAudio(
                            row,
                            `${row.subject} ${row.conjugation}`,
                          );
                        }}
                        className={`flex w-full items-center justify-between px-4 py-1.5 text-left text-xs transition ${
                          isRowHighlighted
                            ? isSecondTable
                              ? "bg-purple-600 font-black text-white"
                              : "bg-blue-600 font-black text-white"
                            : "font-bold text-slate-700 hover:bg-white"
                        } ${hideRowAnswer ? "cursor-default" : ""}`}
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

                          {hideRowAnswer ? (
                            <span className="inline-flex min-w-[52px] items-center justify-center gap-1 rounded-lg border border-dashed border-white/60 bg-white/15 px-2.5 py-0.5 text-xs font-black text-white">
                              <Lock className="h-3 w-3" />
                              <span>?</span>
                            </span>
                          ) : (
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
                          )}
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
                          {hideRowAnswer ? (
                            <Lock className="h-3.5 w-3.5 opacity-60" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5 opacity-75" />
                          )}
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