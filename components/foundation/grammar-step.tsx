"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Volume2,
  Loader2,
  ArrowRight,
  Check,
  Play,
  Lock,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import { ScrollArea, ScrollBar } from "../ui/scroll-area";
import { useSpeak } from "@/hooks/use-speak";
import { useWordAudio } from "@/context/word-audio-context";
import { useMatrix } from "@/context/matrix-context";
import { playSfx } from "@/lib/sfx";

export function GrammarStep({
  data,
  onNext,
}: {
  data: any;
  onNext: () => void;
}) {
  const { speak, isLoading: isSentenceLoading } = useSpeak();

  const {
    playWord,
    activeWord,
    isPlaying: isWordPlaying,
    targetLang,
  } = useWordAudio();

  const { trackInteraction } = useMatrix();
  const hasTrackedSeen = useRef(false);
  const unlockedRef = useRef(false);

  const [hasPlayedSentence, setHasPlayedSentence] = useState(false);
  const [heardWords, setHeardWords] = useState<Set<string>>(new Set());

  const uniqueWords = useMemo(() => {
    if (!data?.words) return [];
    return Array.from(new Set(data.words.map((w: any) => w.word))) as string[];
  }, [data?.words]);

  useEffect(() => {
    if (!hasTrackedSeen.current && uniqueWords.length > 0) {
      uniqueWords.forEach((word) => {
        trackInteraction(word, { seen: 1 });
      });
      hasTrackedSeen.current = true;
    }
  }, [uniqueWords, trackInteraction]);

  const handlePlaySentence = async () => {
    setHasPlayedSentence(true);
    await speak(data.targetSentence, targetLang);
  };

  const handleWordClick = (word: string) => {
    playWord(word, "m");

    if (!heardWords.has(word)) {
      trackInteraction(word, { heard: 1 });
      setHeardWords((prev) => new Set(prev).add(word));
    }
  };

  const allWordsHeard =
    uniqueWords.length > 0 && heardWords.size === uniqueWords.length;
  const isNextEnabled = hasPlayedSentence && allWordsHeard;
  const showScrollHint = !allWordsHeard && (data?.words?.length ?? 0) > 4;

  useEffect(() => {
    if (isNextEnabled && !unlockedRef.current) {
      unlockedRef.current = true;
      playSfx("spark");
    }
  }, [isNextEnabled]);

  return (
    <div className="flex h-full flex-col justify-between overflow-y-auto p-6 sm:p-10 animate-in fade-in duration-500">
      {/* 1. Header */}
      <div className="mb-6 shrink-0">
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-zinc-100">
          Grammar &amp; Meaning
        </h2>
        <p className="mt-1 text-sm sm:text-base font-medium text-slate-500 dark:text-zinc-400">
          Listen to the full sentence first, then tap each word tile below to
          unlock the next stage.
        </p>
      </div>

      {/* 2. STEP 1: 3D Full Sentence Audio Card */}
      <div className="mb-7 shrink-0">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-[11px] font-black tracking-widest text-slate-400 uppercase dark:text-zinc-500">
            Step 1 • Full Sentence Audio
          </h3>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-black ${
              hasPlayedSentence
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                : "animate-pulse bg-sky-100 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300"
            }`}
          >
            {hasPlayedSentence ? (
              <>
                <Check size={12} strokeWidth={3.5} /> Played
              </>
            ) : (
              "Tap Card Below"
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={handlePlaySentence}
          disabled={isSentenceLoading}
          className={`group relative w-full overflow-hidden rounded-3xl border-2 border-b-[6px] p-6 sm:p-7 text-left transition-all duration-150 focus:outline-none ${
            hasPlayedSentence
              ? "border-emerald-500 bg-gradient-to-b from-emerald-50/50 via-white to-white shadow-md hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 dark:border-emerald-500/70 dark:from-emerald-950/40 dark:via-zinc-900 dark:to-zinc-950"
              : "border-sky-400 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/50 shadow-lg shadow-blue-500/10 hover:-translate-y-0.5 hover:border-blue-500 active:translate-y-0.5 active:border-b-2 dark:border-rose-500/50 dark:border-b-rose-800 dark:from-rose-950/30 dark:via-zinc-900 dark:to-zinc-950 dark:hover:border-rose-400"
          }`}
        >
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex-1">
              <div className="mb-2.5 flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10px] font-black tracking-wider uppercase ${
                    hasPlayedSentence
                      ? "bg-emerald-500 text-white"
                      : "bg-blue-600 text-white dark:bg-rose-600"
                  }`}
                >
                  {isSentenceLoading ? (
                    <>
                      <Loader2 className="animate-spin" size={12} />
                      Loading Audio...
                    </>
                  ) : hasPlayedSentence ? (
                    <>
                      <Check size={12} strokeWidth={3.5} />
                      Sentence Heard • Tap to Replay
                    </>
                  ) : (
                    <>
                      <Volume2 size={12} />
                      Tap Here to Listen First
                    </>
                  )}
                </span>
              </div>

              <p className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-zinc-100">
                {data.targetSentence}
              </p>
              <p className="mt-1 text-base sm:text-lg font-semibold text-slate-500 dark:text-zinc-400">
                {data.nativeSentence}
              </p>
            </div>

            <div
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3.5 text-sm font-black transition-all ${
                hasPlayedSentence
                  ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-sm"
                  : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md shadow-blue-500/25 group-hover:scale-105 dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
              }`}
            >
              {isSentenceLoading ? (
                <Loader2 className="animate-spin" size={18} />
              ) : hasPlayedSentence ? (
                <>
                  <Volume2 size={18} />
                  <span>Replay</span>
                </>
              ) : (
                <>
                  <Play size={16} className="fill-current" />
                  <span>Play Sentence</span>
                </>
              )}
            </div>
          </div>

          {data.highlightGroup && data.highlightGroup.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-4 dark:border-zinc-800">
              <span className="mr-1 text-xs font-black tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                Key Chunks:
              </span>
              {data.highlightGroup.map((chunk: string, idx: number) => (
                <span
                  key={idx}
                  className="rounded-xl bg-amber-50 px-3 py-1 text-xs font-black text-amber-900 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30"
                >
                  {chunk}
                </span>
              ))}
            </div>
          )}
        </button>
      </div>

      {/* 3. STEP 2: 3D Word-by-Word Breakdown List */}
      <div className="mb-6 flex-1">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-[11px] font-black tracking-widest text-slate-400 uppercase dark:text-zinc-500">
            Step 2 • Word-by-Word Breakdown
          </h3>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-black ${
              allWordsHeard
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                : "bg-sky-100 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300"
            }`}
          >
            {allWordsHeard && <Check size={12} strokeWidth={3.5} />}
            {heardWords.size} / {uniqueWords.length} Words Heard
          </span>
        </div>

        <div className="relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
          <ScrollArea className="h-[260px] pr-4">
            <div className="grid grid-cols-1 gap-3 pt-1.5 pb-6 md:grid-cols-2">
              {data.words.map((wordObj: any, idx: number) => {
                const isThisWordPlaying =
                  isWordPlaying && activeWord === wordObj.word;
                const hasBeenHeard = heardWords.has(wordObj.word);

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleWordClick(wordObj.word)}
                    disabled={isWordPlaying}
                    className={`group flex items-center gap-3.5 rounded-2xl border-2 border-b-[4px] p-3.5 text-left transition-all duration-150 ${
                      isThisWordPlaying
                        ? "-translate-y-0.5 border-blue-600 bg-sky-50 shadow-md dark:border-sky-400 dark:bg-sky-950/50"
                        : hasBeenHeard
                          ? "border-emerald-400 bg-emerald-50/30 hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 dark:border-emerald-500/60 dark:bg-emerald-950/30"
                          : "border-slate-200 border-b-slate-300 bg-white hover:-translate-y-0.5 hover:border-sky-400 hover:bg-sky-50/40 active:translate-y-0.5 active:border-b-2 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:hover:border-sky-500/60 dark:hover:bg-zinc-700"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-b-[3px] transition-all ${
                        isThisWordPlaying
                          ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                          : hasBeenHeard
                            ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                            : "border-sky-200 bg-sky-50 text-blue-600 group-hover:border-blue-800 group-hover:bg-gradient-to-b group-hover:from-sky-400 group-hover:to-blue-600 group-hover:text-white dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300"
                      }`}
                    >
                      {isThisWordPlaying ? (
                        <Loader2 className="animate-spin" size={14} />
                      ) : hasBeenHeard ? (
                        <Check size={14} strokeWidth={3.5} />
                      ) : (
                        <Volume2 size={14} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="text-base font-black text-slate-900 dark:text-zinc-100">
                          {wordObj.word}
                        </span>
                        <span className="text-xs font-bold text-slate-400 dark:text-zinc-400">
                          = {wordObj.gloss}
                        </span>
                      </div>

                      <span className="mt-0.5 block text-[10px] font-extrabold tracking-widest text-blue-600/80 uppercase dark:text-sky-400">
                        {wordObj.role}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <ScrollBar
              orientation="vertical"
              className="w-2.5 rounded-full bg-slate-200/80 p-0.5 opacity-100 [&>div]:rounded-full [&>div]:bg-slate-400 hover:[&>div]:bg-blue-500 dark:bg-zinc-800 dark:[&>div]:bg-zinc-600"
            />
          </ScrollArea>

          {showScrollHint && (
            <div className="pointer-events-none absolute right-4 bottom-2 left-2 flex justify-center bg-gradient-to-t from-slate-50 via-slate-50/80 to-transparent pt-4 pb-0.5 dark:from-zinc-950 dark:via-zinc-950/80">
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-white/95 px-3 py-0.5 text-[10px] font-extrabold tracking-wide text-blue-600 shadow-xs dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-sky-400">
                <span>Scroll for more words</span>
                <ChevronDown size={12} className="animate-bounce" />
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 4. Footer */}
      <div className="mt-auto flex shrink-0 flex-col items-center justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePlaySentence}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ring-1 transition-all ${
              hasPlayedSentence
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30"
                : "bg-sky-50 text-blue-700 ring-sky-200 hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30 dark:hover:bg-sky-500/25"
            }`}
          >
            {hasPlayedSentence ? (
              <Check size={13} strokeWidth={3.5} />
            ) : (
              <Volume2 size={13} />
            )}
            1. Play Sentence
          </button>

          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ring-1 ${
              allWordsHeard
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30"
                : "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700"
            }`}
          >
            {allWordsHeard ? (
              <Check size={13} strokeWidth={3.5} />
            ) : (
              <Sparkles size={13} />
            )}
            2. Tap All Words ({heardWords.size}/{uniqueWords.length})
          </span>
        </div>

        <button
          type="button"
          onClick={onNext}
          disabled={!isNextEnabled}
          className={`inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl px-8 py-4 text-base font-black transition-all ${
            isNextEnabled
              ? "border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/25 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              : "cursor-not-allowed bg-slate-200/80 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500"
          }`}
        >
          {!isNextEnabled && <Lock size={16} />}
          <span>Next: Pronunciation Lab</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}