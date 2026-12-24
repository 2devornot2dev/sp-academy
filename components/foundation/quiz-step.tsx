"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Mic,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Square,
  HelpCircle,
  Layers,
  Sparkles,
  Check,
  Lock,
} from "lucide-react";
import { useSpeech } from "@/context/speech-context";
import { useWordAudio } from "@/context/word-audio-context";
import { useMatrix } from "@/context/matrix-context";
import { playSfx } from "@/lib/sfx";

const foldForSpeechMatch = (s: string) =>
  (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’\-.,!?;:«»"()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function upgradeClozeToHalfSentence(item: any, questionIndex: number) {
  const rawAnswer = (item?.acceptableAnswers?.[0] || "").trim();
  const prompt = (item?.prompt || "").trim();
  if (!rawAnswer || !prompt.includes("___")) return item;

  const answerWords = rawAnswer.split(/\s+/).filter(Boolean);
  if (answerWords.length >= 2) return item;

  const fullSentence = prompt.replace("___", rawAnswer).trim();
  const trailingPunctMatch = fullSentence.match(/([.!?]+)$/);
  const trailingPunct = trailingPunctMatch ? trailingPunctMatch[1] : ".";
  const cleanFull = fullSentence.replace(/[.!?]+$/, "").trim();
  const tokens = cleanFull.split(/\s+/).filter(Boolean);

  if (tokens.length <= 3) return item;

  const mid = Math.ceil(tokens.length / 2);
  const firstHalf = tokens.slice(0, mid).join(" ");
  const secondHalf = tokens.slice(mid).join(" ");

  const useFirstHalf = questionIndex === 0;
  const targetHalf = useFirstHalf ? firstHalf : secondHalf;
  const newPrompt = useFirstHalf
    ? `___ ${secondHalf}${trailingPunct}`
    : `${firstHalf} ___${trailingPunct}`;

  return {
    ...item,
    prompt: newPrompt,
    acceptableAnswers: [targetHalf, fullSentence],
  };
}

// --------------------------------------------------------
// 1. VERBAL CLOZE COMPONENT
// --------------------------------------------------------
function VerbalClozeQuestion({
  item,
  questionIndex,
  targetLang,
  onResolve,
}: {
  item: any;
  questionIndex: number;
  targetLang: string;
  onResolve: (status: "idle" | "correct" | "incorrect", msg: string) => void;
}) {
  const effectiveItem = useMemo(
    () => upgradeClozeToHalfSentence(item, questionIndex),
    [item, questionIndex]
  );

  const {
    startRecording,
    stopRecording,
    isRecording,
    transcript,
    resetSpeechState,
  } = useSpeech();
  const [localStatus, setLocalStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle");
  const [attempts, setAttempts] = useState(0);

  const { trackInteraction } = useMatrix();
  const hasTrackedSeen = useRef(false);
  const targetChunk = effectiveItem.acceptableAnswers[0];

  useEffect(() => {
    if (!hasTrackedSeen.current && targetChunk) {
      trackInteraction(targetChunk, { seen: 1 });
      hasTrackedSeen.current = true;
    }
  }, [targetChunk, trackInteraction]);

  useEffect(() => {
    if (!isRecording || !transcript) return;

    const spokenFolded = foldForSpeechMatch(transcript);
    if (!spokenFolded) return;

    const isMatch = effectiveItem.acceptableAnswers.some((ans: string) => {
      const targetFolded = foldForSpeechMatch(ans);
      return targetFolded && spokenFolded.includes(targetFolded);
    });

    if (isMatch) {
      stopRecording();
      playSfx("correct");
      setLocalStatus("correct");

      trackInteraction(targetChunk, {
        tappedCorrect: 1,
        spokenAttempt: true,
        spokenScore: 100,
      });

      onResolve(
        "correct",
        "Excellent pronunciation! You nailed the missing half."
      );
    }
  }, [
    transcript,
    isRecording,
    effectiveItem,
    stopRecording,
    onResolve,
    targetChunk,
    trackInteraction,
  ]);

  const handleToggleMic = async () => {
    if (isRecording) {
      await stopRecording();
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);

      if (nextAttempts >= 2) {
        playSfx("tap");
        setLocalStatus("correct");
        onResolve(
          "correct",
          `Target phrase: "${targetChunk}". Unlocked to continue!`
        );
        return;
      }

      playSfx("wrong");
      setLocalStatus("incorrect");
      trackInteraction(targetChunk, {
        tappedWrong: 1,
        spokenAttempt: true,
        spokenScore: 0,
      });

      onResolve(
        "incorrect",
        `Heard: "${
          transcript || "Nothing detected"
        }". Try saying "${targetChunk}" once more!`
      );
    } else {
      playSfx("tap");
      resetSpeechState();
      setLocalStatus("idle");
      onResolve("idle", "");
      await startRecording(targetLang);
    }
  };

  const promptParts = (effectiveItem.prompt || "").split("___");
  const hasBlank = promptParts.length > 1;

  return (
    <div className="flex w-full flex-col items-center animate-in fade-in duration-300">
      <div
        className={`relative mb-4 sm:mb-6 w-full overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-b-[5px] sm:border-b-[6px] bg-white p-5 sm:p-10 text-center transition-all duration-300 dark:bg-zinc-950/70 ${
          isRecording
            ? "border-indigo-500 ring-4 ring-indigo-500/10"
            : localStatus === "correct"
              ? "border-emerald-500 bg-emerald-50/20 shadow-lg shadow-emerald-500/10 dark:border-emerald-500/70 dark:bg-emerald-950/30"
              : localStatus === "incorrect"
                ? "border-rose-400 bg-rose-50/10 dark:border-rose-500 dark:bg-rose-950/30"
                : "border-slate-200 shadow-sm dark:border-zinc-800"
        }`}
      >
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-100/70 dark:text-zinc-800/40">
          <Mic className="size-28 sm:size-36" />
        </div>

        <p className="relative z-10 mb-2.5 sm:mb-3 text-[10px] sm:text-[11px] font-black tracking-widest text-blue-600 uppercase dark:text-rose-400">
          Speak the Highlighted Half Out Loud
        </p>

        <div className="relative z-10 mb-4 sm:mb-6 text-xl sm:text-4xl font-black tracking-tight leading-snug text-slate-900 dark:text-zinc-100">
          {hasBlank ? (
            <>
              {promptParts[0]}
              <span
                className={`mx-1.5 inline-block rounded-xl sm:rounded-2xl border-b-4 px-3 py-0.5 sm:px-4 sm:py-1 transition-colors ${
                  localStatus === "correct"
                    ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                    : "border-slate-300 bg-slate-100 text-slate-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                <span
                  className={
                    localStatus === "correct" ? "" : "opacity-55 select-none"
                  }
                >
                  {targetChunk}
                </span>
              </span>
              {promptParts.slice(1).join("___")}
            </>
          ) : (
            <span>{effectiveItem.prompt}</span>
          )}
        </div>

        {effectiveItem.hint && (
          <div className="relative z-10 inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-sm font-black text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
            <AlertCircle
              size={15}
              className="shrink-0 text-amber-600 dark:text-amber-400"
            />
            <span>Hint: {effectiveItem.hint}</span>
          </div>
        )}
      </div>

      <div className="flex w-full max-w-md flex-col items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={handleToggleMic}
          disabled={localStatus === "correct"}
          className={`inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border-b-4 px-6 py-3.5 sm:py-4 text-sm sm:text-base font-black text-white shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 ${
            localStatus === "correct"
              ? "cursor-default border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600"
              : isRecording
                ? "border-rose-800 bg-gradient-to-b from-rose-500 to-rose-600 ring-4 ring-rose-100 dark:ring-rose-900/50"
                : localStatus === "incorrect"
                  ? "border-orange-700 bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950"
                  : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 shadow-blue-500/25 dark:border-rose-950 dark:from-rose-500 dark:to-red-700 dark:shadow-rose-900/40"
          }`}
        >
          {localStatus === "correct" ? (
            <>
              <CheckCircle2 size={20} />
              <span>Pronunciation Verified</span>
            </>
          ) : isRecording ? (
            <>
              <Square size={16} className="fill-current" />
              <span>Tap When Done Speaking</span>
            </>
          ) : (
            <>
              <Mic size={20} />
              <span>
                {localStatus === "incorrect"
                  ? "Try Speaking Again"
                  : "Start Speaking"}
              </span>
            </>
          )}
        </button>

        <div className="min-h-[20px] text-center">
          {isRecording ? (
            <p className="animate-pulse text-xs font-black text-blue-600 dark:text-rose-400">
              Listening:{" "}
              <span className="italic text-slate-800 dark:text-zinc-100">
                &ldquo;{transcript || "..."}&rdquo;
              </span>
            </p>
          ) : (
            <p className="text-[11px] sm:text-xs font-semibold text-slate-400 dark:text-zinc-500">
              {localStatus === "correct"
                ? "Click Next Question below to continue"
                : "Say the highlighted phrase clearly — matches automatically"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------------
// 2. TRUE/FALSE COMPONENT
// --------------------------------------------------------
function TrueFalseQuestion({
  item,
  onResolve,
}: {
  item: any;
  onResolve: (status: "idle" | "correct" | "incorrect", msg: string) => void;
}) {
  const [guessed, setGuessed] = useState<boolean | null>(null);

  const isTrueAnswer =
    typeof item.isTrue === "boolean"
      ? item.isTrue
      : String(item.isTrue).toLowerCase() === "true";

  const { trackInteraction } = useMatrix();
  const hasTrackedSeen = useRef(false);
  const targetWord = item.targetWord || item.targetChunk;

  useEffect(() => {
    if (targetWord && !hasTrackedSeen.current) {
      trackInteraction(targetWord, { seen: 1 });
      hasTrackedSeen.current = true;
    }
  }, [targetWord, trackInteraction]);

  const isCorrectGuess = guessed !== null && guessed === isTrueAnswer;

  const handleGuess = (guess: boolean) => {
    setGuessed(guess);
    if (guess === isTrueAnswer) {
      playSfx("correct");
      if (targetWord) trackInteraction(targetWord, { tappedCorrect: 1 });
      onResolve("correct", "Spot on! You caught the grammar nuance.");
    } else {
      playSfx("wrong");
      if (targetWord) trackInteraction(targetWord, { tappedWrong: 1 });
      onResolve(
        "incorrect",
        "Not quite — check the tip above and tap the other option."
      );
    }
  };

  const isLongStatement = (item.statement || "").length > 75;

  return (
    <div className="flex w-full flex-col animate-in fade-in duration-300">
      <div
        className={`relative mb-4 sm:mb-6 w-full overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-b-[5px] sm:border-b-[6px] bg-white p-5 sm:p-9 text-center transition-all duration-300 dark:bg-zinc-950/70 ${
          guessed === null
            ? "border-slate-200 shadow-sm dark:border-zinc-800"
            : isCorrectGuess
              ? "border-emerald-500 bg-emerald-50/20 shadow-lg shadow-emerald-500/10 dark:border-emerald-500/70 dark:bg-emerald-950/30"
              : "border-rose-400 bg-rose-50/10 dark:border-rose-500 dark:bg-rose-950/30"
        }`}
      >
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-100/70 dark:text-zinc-800/40">
          <HelpCircle className="size-28 sm:size-36" />
        </div>

        <p className="relative z-10 mb-2.5 text-[10px] sm:text-[11px] font-black tracking-widest text-blue-600 uppercase dark:text-rose-400">
          True or False?
        </p>

        <p
          className={`relative z-10 mx-auto max-w-2xl font-black leading-snug text-slate-900 dark:text-zinc-100 ${
            isLongStatement ? "text-base sm:text-2xl" : "text-xl sm:text-3xl"
          }`}
        >
          &ldquo;{item.statement}&rdquo;
        </p>
      </div>

      <div className="grid w-full grid-cols-2 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => handleGuess(true)}
          disabled={isCorrectGuess || guessed === true}
          className={`rounded-2xl border-2 border-b-[5px] px-4 py-3.5 sm:px-6 sm:py-4 text-base sm:text-lg font-black transition-all duration-150 ${
            guessed === true && isTrueAnswer
              ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/25"
              : guessed === true && !isTrueAnswer
                ? "cursor-not-allowed border-rose-300 bg-rose-50 text-rose-700 opacity-65 dark:border-rose-500/50 dark:bg-rose-950/40 dark:text-rose-300"
                : "border-slate-200 border-b-slate-300 bg-white text-slate-800 hover:-translate-y-0.5 hover:border-sky-400 hover:bg-sky-50/40 active:translate-y-0.5 active:border-b-2 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-rose-500/60 dark:hover:bg-zinc-700"
          }`}
        >
          True
        </button>

        <button
          type="button"
          onClick={() => handleGuess(false)}
          disabled={isCorrectGuess || guessed === false}
          className={`rounded-2xl border-2 border-b-[5px] px-4 py-3.5 sm:px-6 sm:py-4 text-base sm:text-lg font-black transition-all duration-150 ${
            guessed === false && !isTrueAnswer
              ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/25"
              : guessed === false && isTrueAnswer
                ? "cursor-not-allowed border-rose-300 bg-rose-50 text-rose-700 opacity-65 dark:border-rose-500/50 dark:bg-rose-950/40 dark:text-rose-300"
                : "border-slate-200 border-b-slate-300 bg-white text-slate-800 hover:-translate-y-0.5 hover:border-sky-400 hover:bg-sky-50/40 active:translate-y-0.5 active:border-b-2 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-rose-500/60 dark:hover:bg-zinc-700"
          }`}
        >
          False
        </button>
      </div>

      {guessed !== null && item.explanation && (
        <div
          className={`mt-4 flex items-start gap-3 rounded-2xl border p-3.5 sm:p-4 text-xs sm:text-sm font-semibold leading-relaxed animate-in fade-in slide-in-from-top-2 duration-200 ${
            isCorrectGuess
              ? "border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200"
          }`}
        >
          {isCorrectGuess ? (
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
            />
          ) : (
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
            />
          )}
          <div>
            <span className="mb-0.5 block font-black">
              {isCorrectGuess ? "Why this is right:" : "Quick tip:"}
            </span>
            <span>{item.explanation}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------------
// 3. REORDER COMPONENT
// --------------------------------------------------------
function ReorderQuestion({
  item,
  onResolve,
}: {
  item: any;
  onResolve: (status: "idle" | "correct" | "incorrect", msg: string) => void;
}) {
  const { playWord } = useWordAudio();
  const { trackInteraction } = useMatrix();
  const hasTrackedSeen = useRef(false);
  const heardWords = useRef<Set<string>>(new Set());

  const [availableWords, setAvailableWords] = useState<string[]>(
    item.scrambledBank
  );
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [localStatus, setLocalStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle");

  useEffect(() => {
    if (!hasTrackedSeen.current && item.scrambledBank) {
      item.scrambledBank.forEach((w: string) =>
        trackInteraction(w, { seen: 1 })
      );
      hasTrackedSeen.current = true;
    }
  }, [item.scrambledBank, trackInteraction]);

  const handleAddWord = (word: string, idx: number) => {
    void playWord(word, "m");

    if (!heardWords.current.has(word)) {
      trackInteraction(word, { heard: 1 });
      heardWords.current.add(word);
    }

    setLocalStatus("idle");
    onResolve("idle", "");
    setSelectedWords([...selectedWords, word]);
    const newAvailable = [...availableWords];
    newAvailable.splice(idx, 1);
    setAvailableWords(newAvailable);
  };

  const handleRemoveWord = (word: string, idx: number) => {
    if (localStatus === "correct") return;
    playSfx("tap");
    setLocalStatus("idle");
    onResolve("idle", "");
    const newSelected = [...selectedWords];
    newSelected.splice(idx, 1);
    setSelectedWords(newSelected);
    setAvailableWords([...availableWords, word]);
  };

  const handleReset = () => {
    playSfx("tap");
    setLocalStatus("idle");
    onResolve("idle", "");
    setSelectedWords([]);
    setAvailableWords(item.scrambledBank);
  };

  useEffect(() => {
    if (selectedWords.length === item.expectedWords.length) {
      selectedWords.forEach((word, i) => {
        if (word === item.expectedWords[i]) {
          trackInteraction(word, { tappedCorrect: 1 });
        } else {
          trackInteraction(word, { tappedWrong: 1 });
        }
      });

      const isPerfectMatch = selectedWords.every(
        (word, i) => word === item.expectedWords[i]
      );
      if (isPerfectMatch) {
        playSfx("correct");
        setLocalStatus("correct");
        onResolve("correct", "Spot on! Perfect sentence order.");
      } else {
        playSfx("wrong");
        setLocalStatus("incorrect");
        onResolve(
          "incorrect",
          "Green tiles are in the right spot! Tap any red tile to fix the order."
        );
      }
    }
  }, [selectedWords, item.expectedWords, onResolve, trackInteraction]);

  return (
    <div className="flex w-full flex-col animate-in fade-in duration-300">
      <div className="relative mb-4 sm:mb-5 w-full overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-b-[5px] border-slate-200 bg-white p-4 sm:p-7 text-center shadow-xs dark:border-zinc-800 dark:bg-zinc-950/70">
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-100/70 dark:text-zinc-800/40">
          <Layers className="size-24 sm:size-36" />
        </div>

        <p className="relative z-10 mb-1.5 text-[10px] sm:text-[11px] font-black tracking-widest text-blue-600 uppercase dark:text-rose-400">
          Build the Sentence
        </p>
        <h3 className="relative z-10 text-base sm:text-2xl font-black text-slate-900 dark:text-zinc-100">
          {item.prompt}
        </h3>
      </div>

      <div
        className={`mb-4 sm:mb-5 flex min-h-[68px] sm:min-h-[84px] w-full flex-wrap items-center justify-center gap-2 sm:gap-2.5 rounded-2xl sm:rounded-3xl border-2 border-dashed p-3 sm:p-4 transition-colors ${
          localStatus === "correct"
            ? "border-emerald-400 bg-emerald-50/60 dark:border-emerald-500/60 dark:bg-emerald-950/40"
            : localStatus === "incorrect"
              ? "border-rose-300 bg-rose-50/50 dark:border-rose-500/60 dark:bg-rose-950/40"
              : "border-slate-300 bg-slate-50/70 dark:border-zinc-700 dark:bg-zinc-950/50"
        }`}
      >
        {selectedWords.length === 0 && (
          <span className="w-full text-center text-xs sm:text-sm font-bold text-slate-400 dark:text-zinc-500">
            Tap the 3D word tiles below in the right order...
          </span>
        )}
        {selectedWords.map((word, idx) => {
          const isCorrectPos = word === item.expectedWords[idx];
          let tileClass =
            "border-blue-700 bg-gradient-to-b from-sky-400 to-blue-600 text-white";

          if (localStatus === "correct" || isCorrectPos) {
            tileClass =
              "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white";
          } else if (localStatus === "incorrect" && !isCorrectPos) {
            tileClass =
              "border-rose-700 bg-gradient-to-b from-rose-400 to-rose-600 text-white";
          }

          return (
            <button
              key={`sel-${idx}`}
              type="button"
              onClick={() => handleRemoveWord(word, idx)}
              disabled={localStatus === "correct"}
              className={`inline-flex items-center gap-1 rounded-xl sm:rounded-2xl border-2 border-b-4 px-3 py-1.5 sm:px-4 sm:py-2 text-sm sm:text-lg font-black shadow-sm transition-all active:translate-y-0.5 active:border-b-2 ${tileClass}`}
              title="Tap to remove"
            >
              <span>{word}</span>
              {(localStatus === "correct" || isCorrectPos) && (
                <Check size={14} className="shrink-0 stroke-[3.5]" />
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-slate-50/50 p-3 sm:p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
          {availableWords.map((word, idx) => (
            <button
              key={`bank-${idx}`}
              type="button"
              onClick={() => handleAddWord(word, idx)}
              className="rounded-xl sm:rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-3 py-1.5 sm:px-4 sm:py-2.5 text-sm sm:text-lg font-black text-slate-800 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:bg-sky-50/40 active:translate-y-0.5 active:border-b-2 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-sky-500/60 dark:hover:bg-zinc-700"
            >
              {word}
            </button>
          ))}
          {availableWords.length === 0 && (
            <div className="flex items-center gap-3 py-1">
              <span className="text-xs sm:text-sm font-bold text-slate-400 dark:text-zinc-500">
                All words placed!
              </span>
              {localStatus === "incorrect" && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-xl border-b-2 border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-black text-rose-600 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/50"
                >
                  <RotateCcw size={13} />
                  <span>Reset Order</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------------
// MAIN PARENT COMPONENT
// --------------------------------------------------------
export function QuizStep({
  data,
  targetLang,
  onNext,
}: {
  data: any;
  targetLang: string;
  onNext: () => void;
}) {
  const { stopAudio } = useWordAudio();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [status, setStatus] = useState<"idle" | "correct" | "incorrect">(
    "idle"
  );
  const [feedback, setFeedback] = useState<string>("");

  const totalQuestions = data.items.length;
  const currentItem = data.items[currentIndex];

  const handleResolve = (
    newStatus: "idle" | "correct" | "incorrect",
    msg: string
  ) => {
    setStatus(newStatus);
    setFeedback(msg);
  };

  const handleNextQuestion = () => {
    stopAudio();
    if (currentIndex < totalQuestions - 1) {
      playSfx("tap");
      setCurrentIndex(currentIndex + 1);
      setStatus("idle");
      setFeedback("");
    } else {
      onNext();
    }
  };

  return (
    <div className="flex h-full flex-col justify-between overflow-y-auto p-4 sm:p-8 md:p-10 animate-in fade-in duration-500">
      <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:gap-4 border-b border-slate-100 pb-3.5 sm:pb-5 sm:flex-row sm:items-center sm:justify-between shrink-0 dark:border-zinc-800">
        <div>
          <span className="text-[10px] sm:text-[11px] font-black tracking-wider text-blue-600 uppercase dark:text-rose-400">
            Question {currentIndex + 1} of {totalQuestions}
          </span>
          <h2 className="mt-0.5 text-xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-zinc-100">
            Knowledge Check
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {data.items.map((_: any, idx: number) => (
            <div
              key={idx}
              className={`h-2 sm:h-2.5 rounded-full transition-all duration-300 ${
                idx === currentIndex
                  ? "w-8 sm:w-9 bg-gradient-to-r from-sky-400 to-blue-600 dark:from-rose-500 dark:to-amber-500"
                  : idx < currentIndex
                    ? "w-4 sm:w-5 bg-emerald-500"
                    : "w-4 sm:w-5 bg-slate-200 dark:bg-zinc-800"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="mx-auto my-auto flex w-full max-w-3xl flex-1 flex-col justify-center">
        {currentItem.type === "verbal_cloze" && (
          <VerbalClozeQuestion
            key={`cloze-${currentIndex}`}
            item={currentItem}
            questionIndex={currentIndex}
            targetLang={targetLang}
            onResolve={handleResolve}
          />
        )}
        {currentItem.type === "true_false" && (
          <TrueFalseQuestion
            key={`tf-${currentIndex}`}
            item={currentItem}
            onResolve={handleResolve}
          />
        )}
        {currentItem.type === "reorder" && (
          <ReorderQuestion
            key={`reorder-${currentIndex}`}
            item={currentItem}
            onResolve={handleResolve}
          />
        )}
      </div>

      <div className="mt-4 sm:mt-6 flex min-h-[72px] sm:min-h-[80px] shrink-0 flex-col items-center justify-between gap-3 sm:gap-4 rounded-2xl sm:rounded-3xl bg-slate-50 p-3.5 sm:flex-row sm:px-6 ring-1 ring-slate-200/80 dark:bg-zinc-950/80 dark:ring-zinc-800">
        <div className="flex items-center gap-2.5 text-center sm:text-left">
          {status === "correct" ? (
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          ) : status === "incorrect" ? (
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          ) : null}

          <p
            className={`text-xs sm:text-base font-extrabold ${
              status === "correct"
                ? "text-emerald-800 dark:text-emerald-300"
                : status === "incorrect"
                  ? "text-rose-700 dark:text-rose-300"
                  : "text-slate-400 dark:text-zinc-500"
            }`}
          >
            {feedback || "Complete the challenge above to unlock the next step."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleNextQuestion}
          disabled={status !== "correct"}
          className={`inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 sm:px-8 sm:py-4 text-sm sm:text-base font-black transition-all ${
            status === "correct"
              ? "border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/25 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              : "cursor-not-allowed bg-slate-200/80 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500"
          }`}
        >
          {status !== "correct" && <Lock size={15} />}
          <span>
            {currentIndex === totalQuestions - 1
              ? "Enter Final Mission"
              : "Next Question"}
          </span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}