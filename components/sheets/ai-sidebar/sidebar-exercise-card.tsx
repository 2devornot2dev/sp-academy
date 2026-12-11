// components/sheets/ai-sidebar/sidebar-exercise-card.tsx
"use client";

import React, { useMemo } from "react";
import {
  ArrowRight,
  Check,
  MessageSquare,
  Volume2,
  Wrench,
  Zap,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";
import type { GuidedReviewStep } from "@/context/sheet-context";

function maskTargetVerb(fullSentence: string, targetVerb: string) {
  if (!fullSentence || !targetVerb) {
    return { before: fullSentence, answer: targetVerb, after: "" };
  }
  const escaped = targetVerb.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = fullSentence.match(new RegExp(`\\b(${escaped})\\b`, "i"));
  if (!match || match.index === undefined) {
    return { before: fullSentence, answer: targetVerb, after: "" };
  }
  return {
    before: fullSentence.slice(0, match.index),
    answer: match[0],
    after: fullSentence.slice(match.index + match[0].length),
  };
}

export function CoachSubtitleBubble({
  coachName,
  spokenText,
  translationText,
  onHearAgain,
}: {
  coachName: string;
  spokenText: string;
  translationText?: string;
  onHearAgain: () => void;
}) {
  return (
    <Reveal
      key={spokenText}
      y={8}
      duration={0.25}
      className="rounded-2xl border-2 border-sky-200 bg-white p-3.5 shadow-2xs"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-blue-600 uppercase">
          <MessageSquare className="h-3 w-3" />
          {coachName} Says (Live Subtitle)
        </span>
        <button
          type="button"
          onClick={onHearAgain}
          className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[10px] font-black text-blue-700 hover:bg-sky-100"
        >
          <Volume2 className="h-3 w-3" />
          <span>Replay</span>
        </button>
      </div>

      <p className="text-xs sm:text-sm font-bold leading-relaxed text-slate-900">
        &ldquo;{spokenText}&rdquo;
      </p>

      {translationText && (
        <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-xs font-semibold italic text-slate-500">
          🇬🇧 Meaning: &ldquo;{translationText}&rdquo;
        </p>
      )}
    </Reveal>
  );
}

export function SidebarExerciseCard({
  step,
  practicePicked,
  isSolved,
  onPickOption,
  onAcknowledgeMistake,
  onSpeakSentence,
}: {
  step: GuidedReviewStep;
  practicePicked: string | null;
  isSolved: boolean;
  onPickOption: (opt: string, isCorrect: boolean) => void;
  onAcknowledgeMistake: () => void;
  onSpeakSentence: (text: string) => void;
}) {
  const isMistakeReview = step.stepType === "MISTAKE_ENDING";
  const masked = maskTargetVerb(step.fullSentence, step.correctAnswer);
  const showFilledAnswer = isMistakeReview || isSolved;

  const options = useMemo(() => {
    const a = step.correctAnswer || "";
    const b =
      step.distractorOption &&
      step.distractorOption.toLowerCase() !== a.toLowerCase()
        ? step.distractorOption
        : a.toLowerCase() === "suis"
          ? "sont"
          : "suis";
    return [a, b];
  }, [step.correctAnswer, step.distractorOption]);

  return (
    <Reveal
      key={step.id}
      y={12}
      duration={0.3}
      className="flex flex-col gap-3 rounded-2xl border-2 border-b-4 border-slate-200 bg-white p-4 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-black uppercase ${
            isMistakeReview
              ? "bg-amber-100 text-amber-900"
              : "bg-indigo-100 text-indigo-800"
          }`}
        >
          {isMistakeReview ? (
            <>
              <Wrench className="h-3 w-3" />
              Question #{step.number} • Grammar Fix
            </>
          ) : (
            <>
              <Zap className="h-3 w-3" />
              Fill in the Blank • {step.verbLabel}
            </>
          )}
        </span>

        <button
          type="button"
          onClick={() =>
            onSpeakSentence(
              showFilledAnswer ? step.fullSentence : step.correctAnswer,
            )
          }
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-700 hover:bg-slate-200"
        >
          <Volume2 className="h-3 w-3" />
          <span>Hear Target</span>
        </button>
      </div>

      <p className="text-xs font-bold text-slate-600">
        {isMistakeReview
          ? "Review the correct verb ending below, then click Got It:"
          : "Choose, say, or type the correct verb to complete this sentence:"}
      </p>

      <div className="rounded-xl border-2 border-slate-200 bg-slate-50 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5 text-base sm:text-lg font-black text-slate-900">
          <span>{masked.before}</span>
          {showFilledAnswer ? (
            <span className="inline-flex items-center gap-1 rounded-lg border-2 border-emerald-500 bg-emerald-100 px-2.5 py-0.5 text-emerald-900">
              <Check className="h-4 w-4 stroke-[3] text-emerald-600" />
              {masked.answer}
            </span>
          ) : (
            <span className="inline-flex min-w-[72px] items-center justify-center rounded-lg border-2 border-dashed border-indigo-400 bg-indigo-50 px-3 py-0.5 text-sm font-black text-indigo-600">
              ?
            </span>
          )}
          <span>{masked.after}</span>
        </div>

        <p className="mt-1.5 text-xs font-bold text-slate-500">
          🇬🇧 Translation:{" "}
          <span className="italic text-slate-700">
            &ldquo;{step.translation}&rdquo;
          </span>
        </p>
      </div>

      <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-2.5 text-xs font-bold leading-snug text-indigo-950">
        {showFilledAnswer ? (
          <span>💡 {step.endingTip}</span>
        ) : (
          <span>
            💡 <strong>Clue:</strong> Match the subject pronoun to the verb form
            below.
          </span>
        )}
      </div>

      {isMistakeReview ? (
        <button
          type="button"
          onClick={onAcknowledgeMistake}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-3 text-xs sm:text-sm font-black text-white shadow-sm transition hover:brightness-105"
        >
          <Check className="h-4 w-4 stroke-[3]" />
          <span>Got It — Next Step</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          {options.map((opt, idx) => {
            const isCorrect =
              opt.trim().toLowerCase() ===
              step.correctAnswer.trim().toLowerCase();
            const wasPickedWrong = practicePicked === opt && !isCorrect;
            const wasPickedRight = isSolved && isCorrect;

            return (
              <button
                key={opt}
                type="button"
                onClick={() => onPickOption(opt, isCorrect)}
                className={`flex items-center justify-center rounded-xl border-2 border-b-4 py-2.5 text-sm font-black transition active:translate-y-0.5 ${
                  wasPickedRight
                    ? "border-emerald-700 bg-emerald-500 text-white"
                    : wasPickedWrong
                      ? "border-rose-300 bg-rose-50 text-rose-700"
                      : idx === 0
                        ? "border-sky-500 border-b-blue-700 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                        : "border-indigo-500 border-b-indigo-800 bg-gradient-to-b from-indigo-500 to-purple-600 text-white"
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}
    </Reveal>
  );
}