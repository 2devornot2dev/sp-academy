// components/sheets/verbs/drills/drill-inputs.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  HelpCircle,
  Loader2,
  Mic,
  Square,
  X,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";
import { usePronunciation } from "@/context/pronunciation-context";
import {
  DrillPronunciationFeedback,
  type DrillSpeechFeedback,
} from "./drill-pronunciation-feedback";

export type EntryStatus = "idle" | "correct" | "incorrect";

export interface DrillBorderFlash {
  kind: "correct" | "incorrect";
  nonce: number;
}

export interface DrillQuestionItem {
  id: string;
  prompt?: string | null;
  translation?: string | null;
  sectionTitle?: string | null;
  correctAnswer?: string | null;
  fullAnswerSentence?: string | null;
}

interface DrillActiveCardProps {
  question: DrillQuestionItem;
  questionIdx: number;
  scopedCount: number;
  answerValue: string;
  status: EntryStatus;
  borderFlash?: DrillBorderFlash | null; // <-- ADD THIS
  isSecondQuestionVerb: boolean;
  isPartialTouch: boolean;
  progressCount: number;
  isOnFinalBlank: boolean;
  targetLangCode: string;
  onSpeak: (text: string, speed?: number) => void;
  onVoiceSolved: (questionId: string, correctAnswer: string) => void;
  onChangeAnswer: (value: string) => void;
  onSubmit: () => void;
  onAskHint: () => void;
}

function foldWord(str: string) {
  return (str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function didSpeakTargetVerb(
  recognizedText: string,
  promptBeforeBlank: string,
  correctAnswer: string,
): boolean {
  const corr = foldWord(correctAnswer);
  const heard = foldWord(recognizedText);
  if (!corr || !heard) return false;

  const heardWords = heard.split(" ");
  if (heardWords.includes(corr)) return true;

  // Handle French elisions like "J'" + "ai" -> "j'ai"
  const beforeTokens = foldWord(promptBeforeBlank).split(" ").filter(Boolean);
  const lastBefore = beforeTokens[beforeTokens.length - 1] || "";
  if (lastBefore.endsWith("'")) {
    const elided = `${lastBefore}${corr}`;
    if (heardWords.includes(elided)) return true;
  }

  return false;
}

export function DrillActiveCard({
  question,
  questionIdx,
  scopedCount,
  answerValue,
  status,
  borderFlash, // <-- ADD THIS
  isSecondQuestionVerb,
  isPartialTouch,
  progressCount,
  isOnFinalBlank,
  targetLangCode,
  onSpeak,
  onVoiceSolved,
  onChangeAnswer,
  onSubmit,
  onAskHint,
}: DrillActiveCardProps) {
  const splitPrompt = (question.prompt || "").split(/_{2,}/);
  const {
    status: micStatus,
    error: micError,
    assessSpeech,
    stopRecording,
    cancelAssessment,
    reset: resetPronunciation,
  } = usePronunciation();

  const [speechFeedback, setSpeechFeedback] =
    useState<DrillSpeechFeedback | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const audioUrlRef = useRef<string | undefined>(undefined);

  const targetSentence = useMemo(() => {
    if (question.fullAnswerSentence) return question.fullAnswerSentence.trim();
    const corr = (question.correctAnswer || "").trim();
    if (!question.prompt || !corr) return "";
    return question.prompt.replace(/_{2,}/, corr).replace(/\s+/g, " ").trim();
  }, [question.fullAnswerSentence, question.prompt, question.correctAnswer]);

  const clearFeedback = () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = undefined;
    }
    setSpeechFeedback(null);
    setLocalError(null);
  };

  useEffect(() => {
    cancelAssessment();
    clearFeedback();
    return () => {
      cancelAssessment();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = undefined;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  const handleTrySpeak = async () => {
    if (!targetSentence) return;

    if (micStatus === "listening") {
      stopRecording();
      return;
    }
    if (micStatus === "analyzing") return;

    clearFeedback();
    resetPronunciation();

    const result = await assessSpeech(targetSentence, targetLangCode);
    if (!result) return;

    audioUrlRef.current = result.recordedAudioUrl;

    const corr = (question.correctAnswer || "").trim();
    const verbMatched =
      !result.unintelligible &&
      didSpeakTargetVerb(result.recognizedText, splitPrompt[0] || "", corr);

    const alreadySolved = status === "correct";
    if (!alreadySolved && verbMatched && corr) {
      onVoiceSolved(question.id, corr);
    }

    setSpeechFeedback({
      result,
      verbMatched,
      isSolved: alreadySolved || verbMatched,
    });
  };

  const isListening = micStatus === "listening";
  const isAnalyzing = micStatus === "analyzing";
  const activeMicError = localError || micError;

  return (
    <Reveal
      y={14}
      delay={0.12}
      className={`relative flex flex-col justify-between gap-3 overflow-hidden rounded-3xl border-2 px-4 py-4 transition-all duration-300 sm:px-6 lg:col-span-7 ${
        borderFlash?.kind === "correct"
          ? "border-emerald-500 bg-emerald-50/60 ring-4 ring-emerald-400/45 shadow-[0_0_24px_rgba(16,185,129,0.28)] dark:border-emerald-400 dark:bg-emerald-950/45 dark:ring-emerald-400/40"
          : borderFlash?.kind === "incorrect"
            ? "border-rose-500 bg-rose-50/60 ring-4 ring-rose-400/45 shadow-[0_0_24px_rgba(244,63,94,0.28)] dark:border-rose-400 dark:bg-rose-950/45 dark:ring-rose-400/40"
            : status === "incorrect"
              ? "border-rose-300 bg-rose-50/35 dark:border-rose-500/60 dark:bg-rose-950/30"
              : status === "correct"
                ? "border-emerald-300 bg-emerald-50/30 dark:border-emerald-500/60 dark:bg-emerald-950/25"
                : isSecondQuestionVerb
                  ? "border-purple-200/90 bg-purple-50/25 dark:border-purple-500/30 dark:bg-zinc-900"
                  : "border-sky-200/90 bg-sky-50/25 dark:border-sky-500/30 dark:bg-zinc-900"
      }`}
    >
      {borderFlash && (
        <span
          key={borderFlash.nonce}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-20 animate-pulse rounded-3xl border-2 ${
            borderFlash.kind === "correct"
              ? "border-emerald-400 bg-emerald-400/10"
              : "border-rose-400 bg-rose-400/10"
          }`}
        />
      )}
      <span
        aria-hidden="true"
        className={`pointer-events-none hidden select-none font-serif font-black italic tracking-tighter sm:absolute sm:right-5 sm:top-14 sm:block sm:text-7xl ${
          isSecondQuestionVerb
            ? "text-purple-200/55 dark:text-purple-500/10"
            : "text-sky-200/65 dark:text-sky-500/10"
        }`}
      >
        #{String(questionIdx + 1).padStart(2, "0")}
      </span>

      <div className="relative z-10 flex flex-nowrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-black ${
              isSecondQuestionVerb
                ? "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300"
                : "bg-sky-100 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300"
            }`}
          >
            {questionIdx + 1} of {scopedCount}
          </span>
          <span className="truncate text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-zinc-400">
            {question.sectionTitle || "Drill"} #{questionIdx + 1}
          </span>
        </div>

        <button
          type="button"
          onClick={onAskHint}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-b-2 border-slate-200 border-b-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-indigo-300 hover:text-indigo-600 sm:px-3 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-sky-500/50 dark:hover:text-sky-300"
        >
          <HelpCircle
            className={`h-3.5 w-3.5 ${
              isSecondQuestionVerb
                ? "text-purple-500 dark:text-purple-400"
                : "text-blue-500 dark:text-sky-400"
            }`}
          />
          <span>Hint</span>
        </button>
      </div>

      <div className="relative z-10 my-auto py-1">
        <div className="text-xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-zinc-100">
          <div className="flex flex-wrap items-center gap-2">
            <span>{splitPrompt[0]}</span>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmit();
              }}
              className="inline-flex"
            >
              <input
                type="text"
                inputMode="text"
                enterKeyHint={isOnFinalBlank ? "done" : "go"}
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={answerValue}
                onChange={(e) => onChangeAnswer(e.target.value)}
                placeholder="verb..."
                className={`w-32 rounded-2xl border-2 bg-white px-3 py-1 text-center font-serif text-lg font-black italic shadow-inner focus:outline-none sm:w-36 sm:text-2xl dark:bg-zinc-950 ${
                  status === "incorrect"
                    ? "border-rose-400 text-rose-700 focus:border-rose-600 dark:border-rose-500 dark:text-rose-300"
                    : status === "correct"
                      ? "border-emerald-400 text-emerald-700 focus:border-emerald-600 dark:border-emerald-500 dark:text-emerald-300"
                      : isSecondQuestionVerb
                        ? "border-purple-400 text-purple-700 focus:border-purple-600 dark:border-purple-500/70 dark:text-purple-300"
                        : "border-sky-400 text-blue-700 focus:border-blue-600 dark:border-sky-500/70 dark:text-sky-300"
                }`}
              />
              <button
                type="submit"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
              >
                Submit
              </button>
            </form>
          </div>

          {splitPrompt[1]?.trim() && (
            <div className="mt-1 block w-full text-slate-900 dark:text-zinc-100">
              {splitPrompt[1].trim()}
            </div>
          )}
        </div>

        {question.translation && (
          <p className="mt-1.5 text-xs font-medium italic text-slate-500 sm:text-sm dark:text-zinc-400">
            &ldquo;{question.translation}&rdquo;
          </p>
        )}

        {isListening && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-500/40">
            <span className="h-2 w-2 animate-ping rounded-full bg-rose-500" />
            <span>Say the full sentence out loud...</span>
          </p>
        )}

        {!isListening && activeMicError && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-500/40">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{activeMicError}</span>
          </p>
        )}

        {!isListening && speechFeedback && (
          <DrillPronunciationFeedback
            feedback={speechFeedback}
            targetSentence={targetSentence}
            onSpeakWord={onSpeak}
            onRetry={() => void handleTrySpeak()}
            onDismiss={clearFeedback}
          />
        )}

        {status === "incorrect" && !speechFeedback && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              {answerValue.trim()
                ? "Not quite — check Page 1 or tap Hint!"
                : "Type the verb form before continuing."}
            </span>
          </p>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-400 sm:text-xs dark:text-zinc-500">
          <span className="hidden sm:inline">
            Press{" "}
            <strong className="font-bold text-slate-600 dark:text-zinc-300">
              Enter
            </strong>{" "}
            to check •{" "}
          </span>
          {isPartialTouch
            ? `${progressCount}/${scopedCount} correct`
            : `${progressCount}/${scopedCount} checked`}
        </span>

        <div className="flex shrink-0 items-center gap-2">
          {targetSentence && (
            <button
              type="button"
              onClick={() => void handleTrySpeak()}
              disabled={isAnalyzing}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-b-2 px-3.5 py-2 text-xs font-black whitespace-nowrap shadow-2xs transition hover:brightness-105 disabled:opacity-60 sm:px-4 ${
                isListening
                  ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-500 to-red-600 text-white"
                  : isAnalyzing
                    ? "border-slate-300 bg-slate-100 text-slate-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
                    : "border-orange-700 bg-gradient-to-b from-amber-400 to-orange-500 text-white"
              }`}
              title={
                status === "correct"
                  ? "Practice saying this sentence"
                  : "Say the full sentence out loud"
              }
            >
              {isAnalyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isListening ? (
                <Square className="h-3 w-3 fill-current" />
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
              <span>
                {isAnalyzing ? "Checking" : isListening ? "Stop" : "Try"}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onSubmit}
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
      </div>
    </Reveal>
  );
}

interface DrillListProps {
  groups: { groupIdx: number; title: string; items: DrillQuestionItem[] }[];
  answers: Record<string, string>;
  entryStatuses: Record<string, EntryStatus>;
  activeQuestionId?: string;
  showCompletionSpotlight: boolean;
  isPartialTouch: boolean;
  s1Count: number;
  onFocusQuestion: (questionId: string) => void;
  onChangeAnswer: (questionId: string, value: string) => void;
  onSubmit: () => void;
}

export function DrillList({
  groups,
  answers,
  entryStatuses,
  activeQuestionId,
  showCompletionSpotlight,
  isPartialTouch,
  s1Count,
  onFocusQuestion,
  onChangeAnswer,
  onSubmit,
}: DrillListProps) {
  return (
    <div
      className={`grid shrink-0 grid-cols-1 gap-3.5 ${
        groups.length > 1 ? "lg:grid-cols-2" : "lg:grid-cols-1"
      }`}
    >
      {groups.map((group, gIdx) => {
        const isSecondGroup = group.groupIdx === 1;
        return (
          <Reveal
            key={group.title}
            y={16}
            delay={0.16 + gIdx * 0.06}
            className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div
              className={`border-b border-slate-100 px-4 py-1.5 text-[11px] font-black tracking-wider uppercase dark:border-zinc-800 ${
                isSecondGroup
                  ? "bg-purple-50/70 text-purple-900 dark:bg-purple-950/40 dark:text-purple-300"
                  : "bg-sky-50/70 text-blue-900 dark:bg-sky-950/40 dark:text-sky-300"
              }`}
            >
              {group.title}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {group.items.map((q, qIdx) => {
                const isFocused =
                  !showCompletionSpotlight && activeQuestionId === q.id;
                const status: EntryStatus = entryStatuses[q.id] || "idle";
                const parts = (q.prompt || "").split(/_{2,}/);
                const displayNum =
                  group.groupIdx === 1 && !isPartialTouch
                    ? s1Count + qIdx + 1
                    : qIdx + 1;

                return (
                  <Reveal
                    key={q.id}
                    y={6}
                    delay={0.2 + gIdx * 0.05 + qIdx * 0.02}
                    className={`flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2 text-xs transition sm:px-4 sm:py-1.5 ${
                      isFocused
                        ? isSecondGroup
                          ? "bg-purple-50/70 ring-1 ring-inset ring-purple-400 dark:bg-purple-950/35 dark:ring-purple-500/60"
                          : "bg-sky-50/70 ring-1 ring-inset ring-blue-400 dark:bg-sky-950/35 dark:ring-sky-500/60"
                        : "hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <div
                      onClick={() => onFocusQuestion(q.id)}
                      className="flex flex-1 flex-wrap items-center gap-1.5 font-bold text-slate-800 dark:text-zinc-200"
                    >
                      <span className="w-4 text-slate-400 dark:text-zinc-500">
                        {displayNum}.
                      </span>
                      <span>{parts[0]}</span>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          onSubmit();
                        }}
                        className="inline-flex"
                      >
                        <input
                          type="text"
                          inputMode="text"
                          enterKeyHint="go"
                          autoComplete="off"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={answers[q.id] || ""}
                          onFocus={() => onFocusQuestion(q.id)}
                          onChange={(e) => onChangeAnswer(q.id, e.target.value)}
                          className={`w-24 rounded-full border px-2.5 py-0.5 text-center text-xs font-black transition focus:outline-none ${
                            status === "correct"
                              ? "border-emerald-400 bg-emerald-100/80 text-emerald-900 dark:border-emerald-500/60 dark:bg-emerald-500/20 dark:text-emerald-300"
                              : status === "incorrect"
                                ? "border-rose-400 bg-rose-50 text-rose-800 dark:border-rose-500/60 dark:bg-rose-950/40 dark:text-rose-300"
                                : "border-slate-300 bg-slate-50 text-slate-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                          }`}
                        />
                        <button
                          type="submit"
                          className="sr-only"
                          tabIndex={-1}
                          aria-hidden="true"
                        >
                          Submit
                        </button>
                      </form>
                      <span>{parts[1]}</span>
                    </div>

                    {status === "correct" && (
                      <Check className="h-4 w-4 shrink-0 stroke-[3] text-emerald-600 dark:text-emerald-400" />
                    )}
                    {status === "incorrect" && (
                      <X className="h-4 w-4 shrink-0 stroke-[3] text-rose-500 dark:text-rose-400" />
                    )}
                  </Reveal>
                );
              })}
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}