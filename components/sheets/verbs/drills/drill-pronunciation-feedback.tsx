"use client";

import React, { useRef } from "react";
import { CheckCircle2, Play, RotateCcw, Volume2, X } from "lucide-react";
import type { PronunciationScore, WordAssessment } from "@/lib/azure/index";

export interface DrillSpeechFeedback {
  result: PronunciationScore;
  /** False when the learner spoke the wrong verb on an unsolved blank (don't spoil the answer) */
  verbMatched: boolean;
  isSolved: boolean;
}

interface DrillPronunciationFeedbackProps {
  feedback: DrillSpeechFeedback;
  targetSentence: string;
  onSpeakWord: (word: string, speed?: number) => void;
  onRetry: () => void;
  onDismiss: () => void;
}

function classifyWord(w: WordAssessment): "good" | "close" | "miss" | "skip" {
  if (w.errorType === "Omission") return "skip";
  if (w.errorType === "Mispronunciation" || w.accuracyScore < 60) return "miss";
  if (w.accuracyScore < 80) return "close";
  return "good";
}

function buildActionableTip(
  result: PronunciationScore,
  verbMatched: boolean,
  isSolved: boolean,
): string {
  if (result.unintelligible) {
    return "Couldn't catch that clearly — speak a bit closer and try again.";
  }

  if (!verbMatched && !isSolved) {
    return result.recognizedText
      ? `Heard “${result.recognizedText}” — check which verb matches this subject.`
      : "Didn't catch the right verb — check Page 1 or tap Hint.";
  }

  const skipped = result.words.find((w) => w.errorType === "Omission");
  if (skipped) {
    return `You skipped “${skipped.word}” — tap it to hear and try the full sentence.`;
  }

  const weakest = [...result.words]
    .filter((w) => w.errorType !== "Insertion")
    .sort((a, b) => a.accuracyScore - b.accuracyScore)[0];

  if (!weakest || weakest.accuracyScore >= 82) {
    return "Clean and clear — tap Your voice to compare with Native.";
  }

  if (weakest.accuracyScore >= 65) {
    return `Almost there — tap “${weakest.word}” to hear it slowly, then retry.`;
  }

  return `Focus on “${weakest.word}”${
    weakest.weakPhoneme ? ` (sound /${weakest.weakPhoneme}/)` : ""
  } — tap it to listen slowly.`;
}

export function DrillPronunciationFeedback({
  feedback,
  targetSentence,
  onSpeakWord,
  onRetry,
  onDismiss,
}: DrillPronunciationFeedbackProps) {
  const { result, verbMatched, isSolved } = feedback;
  const selfAudioRef = useRef<HTMLAudioElement | null>(null);

  const visibleWords = result.words.filter((w) => w.errorType !== "Insertion");
  const allGood =
    !result.unintelligible &&
    verbMatched &&
    visibleWords.length > 0 &&
    visibleWords.every((w) => classifyWord(w) === "good");

  const playSelfRecording = () => {
    if (!result.recordedAudioUrl) return;
    if (selfAudioRef.current) selfAudioRef.current.pause();
    const audio = new Audio(result.recordedAudioUrl);
    selfAudioRef.current = audio;
    void audio.play().catch(() => {});
  };

  const tip = buildActionableTip(result, verbMatched, isSolved);

  return (
    <div
      className={`mt-2.5 rounded-2xl border p-2.5 text-xs shadow-2xs transition ${
        allGood
          ? "border-emerald-200 bg-emerald-50/80"
          : result.unintelligible
            ? "border-amber-200 bg-amber-50/75"
            : !verbMatched && !isSolved
              ? "border-rose-200 bg-rose-50/80"
              : "border-slate-200/90 bg-white/90"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Status + word-by-word chips (only reveal target words once verbMatched or already solved) */}
          {result.unintelligible ? (
            <div className="flex items-center gap-1.5 font-bold text-amber-700">
              <span>Didn’t catch that clearly</span>
            </div>
          ) : verbMatched || isSolved ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {allGood && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              )}
              {visibleWords.map((w, idx) => {
                const tier = classifyWord(w);
                const chipClass =
                  tier === "good"
                    ? "bg-emerald-100/90 text-emerald-900 hover:bg-emerald-200/80"
                    : tier === "close"
                      ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200/80"
                      : tier === "skip"
                        ? "border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:text-slate-700"
                        : "bg-rose-100 text-rose-900 ring-1 ring-rose-300 hover:bg-rose-200/80";

                return (
                  <button
                    key={`${w.word}-${idx}`}
                    type="button"
                    onClick={() =>
                      onSpeakWord(w.word, tier === "good" ? 0.95 : 0.78)
                    }
                    title={`Tap to hear “${w.word}”`}
                    className={`rounded-lg px-2 py-0.5 font-serif text-xs font-bold italic transition sm:text-[13px] ${chipClass}`}
                  >
                    {w.word}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 font-bold text-rose-700">
              <span>Not the right verb yet</span>
            </div>
          )}

          {/* Single actionable tip */}
          <p className="text-[11px] font-medium leading-snug text-slate-600">
            {tip}
          </p>

          {/* Playback comparison + Retry */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {result.recordedAudioUrl && (
              <button
                type="button"
                onClick={playSelfRecording}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700 transition hover:bg-slate-200"
              >
                <Play className="h-2.5 w-2.5 fill-current" />
                Your voice
              </button>
            )}

            {(verbMatched || isSolved) && (
              <button
                type="button"
                onClick={() => onSpeakWord(targetSentence, 0.9)}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700 transition hover:bg-slate-200"
              >
                <Volume2 className="h-3 w-3" />
                Native
              </button>
            )}

            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-slate-700"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Retry
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss pronunciation feedback"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}