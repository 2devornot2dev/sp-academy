"use client";

import { usePronunciation } from "@/context/pronunciation-context";
import { useSpeak } from "@/hooks/use-speak";
import { useWordAudio } from "@/context/word-audio-context";
import { useMatrix } from "@/context/matrix-context";
import { cleanWord } from "@/components/foundation/word-tap";
import { playSfx } from "@/lib/sfx";
import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Mic,
  Square,
  Volume2,
  ArrowRight,
  Activity,
  AlertCircle,
  CheckCircle2,
  Ear,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
  Zap,
  SkipForward,
} from "lucide-react";

type WordResult = { score: number; omitted: boolean };
type VoicePhase = "waiting" | "speaking" | "wrapping_up";

type PracticeChunk = {
  text: string;
  phonetic?: string | null;
  hint?: string | null;
  isFullSentence?: boolean;
};

const PASSING_SCORE = 60;
const WEAK_WORD_THRESHOLD = 65;
const MAX_REQUIRED_ATTEMPTS = 2;
const AUTO_ADVANCE_DELAY_MS = 850;

const tone = (score: number, omitted: boolean) => {
  if (omitted || score < 60)
    return "text-rose-700 bg-rose-100/90 ring-1 ring-rose-300 dark:text-rose-300 dark:bg-rose-500/20 dark:ring-rose-500/40";
  if (score < 80)
    return "text-amber-800 bg-amber-100/90 ring-1 ring-amber-300 dark:text-amber-300 dark:bg-amber-500/20 dark:ring-amber-500/40";
  return "text-emerald-800 bg-emerald-100/90 ring-1 ring-emerald-300 dark:text-emerald-300 dark:bg-emerald-500/20 dark:ring-emerald-500/40";
};

function buildPracticeSteps(
  rawBreakdown: PracticeChunk[],
  referenceText: string
): PracticeChunk[] {
  const refWords = (referenceText || "").trim().split(/\s+/).filter(Boolean);

  if (refWords.length <= 3 || !rawBreakdown || rawBreakdown.length === 0) {
    const combinedPhonetic = rawBreakdown
      ?.map((b) => b.phonetic?.trim())
      .filter(Boolean)
      .join(" ");
    const firstHint = rawBreakdown?.find((b) => b.hint)?.hint || null;
    return [
      {
        text: referenceText,
        phonetic: combinedPhonetic || null,
        hint: firstHint,
        isFullSentence: true,
      },
    ];
  }

  let halves: PracticeChunk[] = rawBreakdown;

  if (
    rawBreakdown.length === 1 &&
    rawBreakdown[0].text.trim().toLowerCase() ===
      referenceText.trim().replace(/[.,!?;:]+$/, "").toLowerCase()
  ) {
    return [
      {
        text: referenceText,
        phonetic: rawBreakdown[0].phonetic || null,
        hint: rawBreakdown[0].hint || null,
        isFullSentence: true,
      },
    ];
  }

  if (rawBreakdown.length > 2) {
    const mid = Math.ceil(rawBreakdown.length / 2);
    const firstGroup = rawBreakdown.slice(0, mid);
    const secondGroup = rawBreakdown.slice(mid);

    const mergeGroup = (group: PracticeChunk[]): PracticeChunk => ({
      text: group.map((g) => g.text.trim()).join(" "),
      phonetic:
        group
          .map((g) => g.phonetic?.trim())
          .filter(Boolean)
          .join(" ") || null,
      hint: group.find((g) => g.hint)?.hint || null,
    });

    halves = [mergeGroup(firstGroup), mergeGroup(secondGroup)];
  }

  return [
    ...halves.map((h) => ({ ...h, isFullSentence: false })),
    {
      text: referenceText,
      phonetic: null,
      hint: "Put both halves together smoothly!",
      isFullSentence: true,
    },
  ];
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-white p-2.5 sm:p-3 ring-1 ring-slate-200/70 dark:bg-zinc-900 dark:ring-zinc-800">
      <div className="flex items-center justify-between text-[10px] sm:text-xs font-black tracking-wider uppercase">
        <span className="text-slate-500 dark:text-zinc-400">{label}</span>
        <span
          className={
            value >= 80
              ? "text-emerald-600 dark:text-emerald-400"
              : value >= 60
                ? "text-amber-600 dark:text-amber-400"
                : "text-rose-600 dark:text-rose-400"
          }
        >
          {Math.round(value)}%
        </span>
      </div>
      <div className="h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-zinc-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${
            value >= 80
              ? "bg-emerald-500"
              : value >= 60
                ? "bg-amber-400"
                : "bg-rose-500"
          }`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function LiveWaveform({
  onPhaseChange,
}: {
  onPhaseChange?: (phase: VoicePhase) => void;
}) {
  const BAR_COUNT = 28;
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hasSpokenRef = useRef(false);
  const phaseRef = useRef<VoicePhase>("waiting");
  const silenceStartRef = useRef<number | null>(null);

  useEffect(() => {
    let audioCtx: AudioContext | null = null;
    let stream: MediaStream | null = null;
    let rafId: number | null = null;
    let isCancelled = false;

    const setPhase = (next: VoicePhase) => {
      if (phaseRef.current !== next) {
        phaseRef.current = next;
        onPhaseChange?.(next);
      }
    };

    async function setupMic() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        if (isCancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audioCtx = new AudioContextClass();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();

        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.75;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const half = Math.floor(BAR_COUNT / 2);

        const updateWaveform = () => {
          analyser.getByteFrequencyData(dataArray);

          let sum = 0;
          const vocalBins = Math.min(20, dataArray.length);
          for (let i = 1; i < vocalBins; i++) {
            sum += dataArray[i];
          }
          const avg = sum / vocalBins;
          const isSpeakingNow = avg > 18;
          const now = performance.now();

          if (isSpeakingNow) {
            hasSpokenRef.current = true;
            silenceStartRef.current = null;
            setPhase("speaking");
          } else if (hasSpokenRef.current) {
            if (!silenceStartRef.current) {
              silenceStartRef.current = now;
            } else if (now - silenceStartRef.current > 400) {
              setPhase("wrapping_up");
            }
          }

          for (let i = 0; i < half; i++) {
            const value = dataArray[i + 1] ?? 0;
            const normalized = Math.min(1, value / 200);
            const heightPx = Math.max(6, Math.round(normalized * 44));

            const leftIdx = half - 1 - i;
            const rightIdx = half + i;

            const leftBar = barRefs.current[leftIdx];
            const rightBar = barRefs.current[rightIdx];

            if (leftBar) {
              leftBar.style.height = `${heightPx}px`;
              leftBar.style.opacity = `${0.35 + normalized * 0.65}`;
            }
            if (rightBar) {
              rightBar.style.height = `${heightPx}px`;
              rightBar.style.opacity = `${0.35 + normalized * 0.65}`;
            }
          }

          rafId = requestAnimationFrame(updateWaveform);
        };

        rafId = requestAnimationFrame(updateWaveform);
      } catch (err) {
        console.warn("Waveform mic access unavailable:", err);
      }
    }

    setupMic();

    return () => {
      isCancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (audioCtx && audioCtx.state !== "closed") {
        audioCtx.close().catch(() => {});
      }
    };
  }, [onPhaseChange]);

  return (
    <div
      className="flex h-12 items-center justify-center gap-1 px-4"
      aria-hidden="true"
    >
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            barRefs.current[i] = el;
          }}
          style={{ height: "6px", opacity: 0.35 }}
          className="w-1.5 rounded-full bg-indigo-600 transition-[height,opacity] duration-75 ease-out dark:bg-rose-400"
        />
      ))}
    </div>
  );
}

export function PronunciationStep({
  data,
  onNext,
}: {
  data: any;
  onNext: () => void;
}) {
  const { speak, isPlaying: isPlayingTTS, stop: stopTTS } = useSpeak();
  const {
    playWord,
    isPlaying: isPlayingWord,
    stopAudio: stopWordAudio,
    targetLang: contextLang,
  } = useWordAudio();
  const {
    status,
    isRecording,
    score,
    error,
    assessSpeech,
    cancelAssessment,
    reset,
  } = usePronunciation();

  const { trackInteraction } = useMatrix();
  const trackedSeen = useRef<Set<string>>(new Set());
  const trackedHeard = useRef<Set<string>>(new Set());
  const lastTrackedScore = useRef<unknown>(null);
  const autoAdvanceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoMicTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [assessedText, setAssessedText] = useState<string | null>(null);
  const [voicePhase, setVoicePhase] = useState<VoicePhase>("waiting");
  const [stepAttempts, setStepAttempts] = useState<number>(0);
  const [isAutoAdvancing, setIsAutoAdvancing] = useState(false);

  const [autoMicEnabled, setAutoMicEnabled] = useState(true);
  const [awaitingAutoMic, setAwaitingAutoMic] = useState(false);

  const [retryWord, setRetryWord] = useState<string | null>(null);
  const [weakWordsFromSentence, setWeakWordsFromSentence] = useState<string[]>(
    []
  );

  const isListening = status === "listening";
  const isAnalyzing = status === "analyzing";
  const isBusy = isListening || isAnalyzing || isRecording;

  const targetLang = contextLang || data.targetLang || "fr-FR";

  const steps = useMemo(
    () => buildPracticeSteps(data.breakdown || [], data.referenceText || ""),
    [data.breakdown, data.referenceText]
  );

  const totalSteps = steps.length;
  const activeStep = steps[currentIndex] || steps[0];
  const isFullSentenceStep = !!activeStep?.isFullSentence;

  const currentText = retryWord || activeStep?.text || "";
  const currentPhonetic = retryWord ? null : activeStep?.phonetic;
  const currentHint = retryWord
    ? "Quick word retry — or click Continue below whenever you're ready!"
    : activeStep?.hint;

  const activeFocusSound = useMemo(() => {
    const list = data.focusSounds || [];
    if (!list.length) return null;
    if (isFullSentenceStep || retryWord) return list[0];

    const refText = (data.referenceText || "").toLowerCase();
    const chunkText = (currentText || "").toLowerCase();
    const chunkStart = chunkText ? refText.indexOf(chunkText) : -1;
    const chunkEnd = chunkStart !== -1 ? chunkStart + chunkText.length : -1;

    return (
      list.find(
        (fs: any) =>
          fs.positions?.includes(currentIndex) ||
          (chunkStart !== -1 &&
            fs.positions?.some(
              (pos: number) => pos >= chunkStart && pos < chunkEnd
            ))
      ) || list[0]
    );
  }, [
    data.focusSounds,
    data.referenceText,
    isFullSentenceStep,
    retryWord,
    currentText,
    currentIndex,
  ]);

  const isAudioActive = isPlayingTTS || isPlayingWord;
  const tokens: string[] = (currentText ?? "").split(/\s+/).filter(Boolean);
  const scoreIsForThisStep = !!score && assessedText === currentText;

  const clearTimers = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (autoMicTimerRef.current) {
      clearTimeout(autoMicTimerRef.current);
      autoMicTimerRef.current = null;
    }
    setIsAutoAdvancing(false);
    setAwaitingAutoMic(false);
  }, []);

  const stopAllAudio = useCallback(() => {
    try {
      stopTTS();
      stopWordAudio();
    } catch (e) {
      console.warn("Error stopping audio:", e);
    }
  }, [stopTTS, stopWordAudio]);

  const playTargetAudio = useCallback(
    async (textToPlay: string, isSentence: boolean) => {
      if (!textToPlay) return;
      if (isSentence) {
        await speak(textToPlay, targetLang);
      } else {
        await playWord(textToPlay, "m");
      }
    },
    [speak, playWord, targetLang]
  );

  const handleNextWord = useCallback(() => {
    clearTimers();
    stopAllAudio();
    setRetryWord(null);
    if (currentIndex < totalSteps - 1) {
      playSfx("tap");
      setCurrentIndex((prev) => prev + 1);
    } else {
      onNext();
    }
  }, [clearTimers, stopAllAudio, currentIndex, totalSteps, onNext]);

  useEffect(() => {
    if (!isListening) setVoicePhase("waiting");
  }, [isListening]);

  const wordResults = useMemo(() => {
    const map = new Map<string, WordResult>();
    if (!score) return map;
    for (const w of score.words ?? []) {
      const key = cleanWord(w.word);
      if (!key) continue;
      const omitted = w.errorType === "Omission";
      map.set(key, { score: omitted ? 0 : w.accuracyScore, omitted });
    }
    return map;
  }, [score]);

  const resultFor = (token: string): WordResult | null => {
    if (!score) return null;
    const key = cleanWord(token);
    if (!key) return null;
    return (
      wordResults.get(key) ?? {
        score: score.pronunciationScore,
        omitted: false,
      }
    );
  };

  useEffect(() => {
    tokens.forEach((t) => {
      const key = cleanWord(t);
      if (key && !trackedSeen.current.has(key)) {
        trackInteraction(key, { seen: 1 });
        trackedSeen.current.add(key);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentText]);

  useEffect(() => {
    clearTimers();
    reset();
    setAssessedText(null);
    setVoicePhase("waiting");
    setStepAttempts(0);
    setRetryWord(null);
    stopAllAudio();

    const stepText = steps[currentIndex]?.text;
    const isSentence = !!steps[currentIndex]?.isFullSentence;
    if (!stepText) return;

    const playTimer = setTimeout(async () => {
      tokens.forEach((t) => {
        const key = cleanWord(t);
        if (key && !trackedHeard.current.has(key)) {
          trackInteraction(key, { heard: 1 });
          trackedHeard.current.add(key);
        }
      });

      await playTargetAudio(stepText, isSentence);
      if (autoMicEnabled) {
        setAwaitingAutoMic(true);
      }
    }, 240);

    return () => clearTimeout(playTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  useEffect(() => {
    if (!awaitingAutoMic || !autoMicEnabled) return;
    if (isAudioActive || isBusy || scoreIsForThisStep) return;

    autoMicTimerRef.current = setTimeout(() => {
      setAwaitingAutoMic(false);
      if (!isBusy && currentText && targetLang) {
        setAssessedText(currentText);
        void assessSpeech(currentText, targetLang);
      }
    }, 260);

    return () => {
      if (autoMicTimerRef.current) {
        clearTimeout(autoMicTimerRef.current);
      }
    };
  }, [
    awaitingAutoMic,
    autoMicEnabled,
    isAudioActive,
    isBusy,
    scoreIsForThisStep,
    currentText,
    targetLang,
    assessSpeech,
  ]);

  useEffect(() => {
    if (!score || score === lastTrackedScore.current) return;
    if (assessedText !== currentText) return;
    lastTrackedScore.current = score;

    const nextAttempts = stepAttempts + 1;
    setStepAttempts(nextAttempts);

    tokens.forEach((t) => {
      const key = cleanWord(t);
      if (!key) return;
      const r = wordResults.get(key);
      trackInteraction(key, {
        spokenAttempt: true,
        spokenScore: r ? r.score : score.pronunciationScore,
      });
    });

    const overall = Math.round(score.pronunciationScore);
    const passed = overall >= PASSING_SCORE;

    if (passed) {
      playSfx(overall >= 85 ? "spark" : "correct");
    } else {
      playSfx("wrong");
    }

    if (isFullSentenceStep && !retryWord) {
      const weak: string[] = [];
      tokens.forEach((tok) => {
        const key = cleanWord(tok);
        const res = key ? wordResults.get(key) : null;
        if (res && (res.omitted || res.score < WEAK_WORD_THRESHOLD)) {
          const cleanDisplay = tok.replace(/[.,!?;:«»"']/g, "");
          if (cleanDisplay && !weak.includes(cleanDisplay)) {
            weak.push(cleanDisplay);
          }
        }
      });
      setWeakWordsFromSentence(weak);
    } else if (retryWord && passed) {
      setWeakWordsFromSentence((prev) => prev.filter((w) => w !== retryWord));
    }

    if (passed && !isFullSentenceStep) {
      clearTimers();
      setIsAutoAdvancing(true);
      autoAdvanceTimerRef.current = setTimeout(() => {
        setIsAutoAdvancing(false);
        setCurrentIndex((prev) => Math.min(prev + 1, totalSteps - 1));
      }, AUTO_ADVANCE_DELAY_MS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score]);

  useEffect(() => {
    return () => {
      clearTimers();
      stopAllAudio();
    };
  }, [clearTimers, stopAllAudio]);

  const handleStartRecording = async (overrideText?: string) => {
    if (isBusy) return;
    playSfx("tap");
    clearTimers();
    stopAllAudio();

    const textToAssess = overrideText || currentText;
    if (!textToAssess || !targetLang) return;

    setAssessedText(textToAssess);
    await assessSpeech(textToAssess, targetLang);
  };

  const handlePlayAudio = async () => {
    if (isBusy) return;
    playSfx("tap");
    clearTimers();

    if (isAudioActive) {
      stopAllAudio();
      return;
    }

    stopAllAudio();

    tokens.forEach((t) => {
      const key = cleanWord(t);
      if (key && !trackedHeard.current.has(key)) {
        trackInteraction(key, { heard: 1 });
        trackedHeard.current.add(key);
      }
    });

    await playTargetAudio(currentText, isFullSentenceStep && !retryWord);
  };

  const handleSelectWeakWordRetry = async (word: string) => {
    if (isBusy) return;
    playSfx("tap");
    clearTimers();
    stopAllAudio();
    reset();
    setRetryWord(word);
    setAssessedText(null);
    await playWord(word, "m");
    if (autoMicEnabled) {
      setAwaitingAutoMic(true);
    }
  };

  const overallScore =
    scoreIsForThisStep && score ? Math.round(score.pronunciationScore) : null;
  const hasPassedStep =
    overallScore !== null && overallScore >= PASSING_SCORE;
  const canContinue =
    hasPassedStep ||
    stepAttempts >= MAX_REQUIRED_ATTEMPTS ||
    (isFullSentenceStep && stepAttempts >= 1);

  return (
    <div className="flex h-full flex-col justify-between overflow-y-auto p-4 sm:p-10 animate-in fade-in duration-500">
      {/* 1. Header, Auto-Mic Toggle & Progress */}
      <div className="mb-4 sm:mb-6 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between shrink-0 dark:border-zinc-800">
        <div>
          <span className="text-[11px] font-black tracking-wider text-blue-600 uppercase dark:text-rose-400">
            {retryWord
              ? `Bonus Word Fix • "${retryWord}"`
              : isFullSentenceStep
                ? totalSteps === 1
                  ? "Full Phrase • Auto-Mic Active"
                  : "Final Step • Full Sentence"
                : `Half ${currentIndex + 1} of ${totalSteps - 1} • Auto-Flows on Pass`}
          </span>
          <h2 className="mt-0.5 text-xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-zinc-100">
            Pronunciation Lab
          </h2>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              playSfx("tap");
              setAutoMicEnabled((prev) => !prev);
              setAwaitingAutoMic(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-all ${
              autoMicEnabled
                ? "bg-indigo-100 text-indigo-700 ring-1 ring-indigo-300 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/40"
                : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"
            }`}
            title="Automatically opens the microphone right after the audio finishes playing"
          >
            <Zap
              size={13}
              className={
                autoMicEnabled
                  ? "fill-indigo-600 text-indigo-600 dark:fill-rose-400 dark:text-rose-400"
                  : ""
              }
            />
            Auto-Mic: {autoMicEnabled ? "ON" : "OFF"}
          </button>

          <div className="flex items-center gap-2">
            {steps.map((step, idx) => {
              const isSelectable = idx <= currentIndex && !isBusy;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!isSelectable}
                  onClick={() => {
                    if (isSelectable) {
                      playSfx("tap");
                      clearTimers();
                      setRetryWord(null);
                      setCurrentIndex(idx);
                    }
                  }}
                  title={step.isFullSentence ? "Full Sentence" : step.text}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    idx === currentIndex
                      ? "w-8 sm:w-9 bg-gradient-to-r from-sky-400 to-blue-600 dark:from-rose-500 dark:to-amber-500"
                      : idx < currentIndex
                        ? "w-4 sm:w-5 cursor-pointer bg-emerald-500 hover:bg-emerald-600"
                        : "w-4 sm:w-5 cursor-not-allowed bg-slate-200 dark:bg-zinc-800"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. 3D Target Flashcard Stage */}
      <div
        key={`${currentIndex}-${retryWord || "main"}`}
        className={`relative mb-4 sm:mb-5 overflow-hidden rounded-3xl border-2 border-b-[6px] bg-white p-5 sm:p-10 text-center transition-all duration-300 animate-in fade-in slide-in-from-right-3 dark:bg-zinc-950/70 ${
          isListening
            ? "border-indigo-500 ring-4 ring-indigo-500/10"
            : isAnalyzing
              ? "border-amber-400 bg-amber-50/10 dark:border-amber-500 dark:bg-amber-950/20"
              : hasPassedStep
                ? "border-emerald-500 shadow-lg shadow-emerald-500/10"
                : scoreIsForThisStep
                  ? "border-amber-400 dark:border-amber-500"
                  : "border-slate-200 shadow-sm dark:border-zinc-800"
        }`}
      >
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-100/70 dark:text-zinc-800/40">
          <Mic size={130} />
        </div>

        {retryWord && (
          <div className="relative z-10 mb-3 flex justify-center">
            <button
              type="button"
              onClick={() => {
                setRetryWord(null);
                reset();
              }}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              ← Back to Full Sentence
            </button>
          </div>
        )}

        <p className="relative z-10 mb-2.5 flex flex-wrap justify-center gap-x-2 gap-y-1.5 text-2xl sm:text-5xl font-black leading-snug tracking-tight text-slate-900 dark:text-zinc-100">
          {tokens.map((token, i) => {
            const r = scoreIsForThisStep ? resultFor(token) : null;
            return (
              <span
                key={i}
                onClick={() => {
                  if (!isBusy) {
                    clearTimers();
                    playWord(token, "m");
                  }
                }}
                title={
                  r
                    ? r.omitted
                      ? "Skipped — tap to hear"
                      : `${Math.round(r.score)}% — tap to hear`
                    : "Tap to hear"
                }
                className={`cursor-pointer rounded-xl px-2 py-0.5 sm:px-2.5 sm:py-1 transition-all hover:scale-105 ${
                  r
                    ? `${tone(r.score, r.omitted)} ${
                        r.omitted ? "line-through decoration-2" : ""
                      }`
                    : "hover:bg-sky-50 hover:text-blue-600 dark:hover:bg-sky-500/15 dark:hover:text-sky-300"
                }`}
              >
                {token}
              </span>
            );
          })}
        </p>

        {currentPhonetic && (
          <p className="relative z-10 mb-3.5 font-mono text-sm sm:text-lg font-bold text-slate-400 dark:text-zinc-500">
            /{currentPhonetic}/
          </p>
        )}

        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
          {activeFocusSound && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-1 text-xs sm:text-sm font-black text-purple-700 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-300">
              <Ear size={14} /> Focus: {activeFocusSound.sound}
            </div>
          )}
          {currentHint && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1 text-xs sm:text-sm font-bold text-blue-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
              <Activity size={14} /> {currentHint}
            </div>
          )}
        </div>
      </div>

      {/* 3. Voice Telemetry + Optional Weak-Word Retry Pills */}
      {scoreIsForThisStep && score && !isBusy && (
        <div className="mb-4 sm:mb-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-slate-50/90 p-3 sm:p-4 animate-in slide-in-from-bottom-2 dark:border-zinc-800 dark:bg-zinc-950/70">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Activity className="text-blue-600 dark:text-rose-400" size={16} />
              <h3 className="text-xs font-black text-slate-900 uppercase dark:text-zinc-100">
                Voice Telemetry
              </h3>
            </div>
            {hasPassedStep ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                <CheckCircle2 size={12} />{" "}
                {isAutoAdvancing ? "Passed! Next part..." : "Great job!"}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                Aim for {PASSING_SCORE}%+ ({stepAttempts}/{MAX_REQUIRED_ATTEMPTS})
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
            <ScoreBar label="Overall" value={score.pronunciationScore} />
            <ScoreBar label="Accuracy" value={score.accuracyScore} />
            <ScoreBar label="Fluency" value={score.fluencyScore} />
          </div>

          {isFullSentenceStep && weakWordsFromSentence.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-500/30 dark:bg-amber-950/30">
              <span className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                Want a quick retry on a tricky word, or skip ahead?
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {weakWordsFromSentence.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => handleSelectWeakWordRetry(w)}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-2.5 py-1 text-xs font-black text-amber-900 shadow-sm hover:bg-amber-100 dark:border-amber-500/40 dark:bg-zinc-900 dark:text-amber-200 dark:hover:bg-amber-500/20"
                  >
                    <Mic size={12} className="text-amber-600 dark:text-amber-400" />
                    Try &ldquo;{w}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Interactive 3D Recorder & Replay Controls */}
      <div className="mb-4 sm:mb-6 flex flex-col items-center">
        {!isListening && !isAnalyzing && (
          <div className="flex w-full max-w-2xl flex-col items-center gap-2">
            <div className="flex w-full flex-row gap-2.5 sm:gap-3.5">
              <button
                type="button"
                onClick={() => handleStartRecording()}
                className={`flex-[1.4] inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-3.5 sm:px-6 sm:py-4 text-sm sm:text-base font-black text-white shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 ${
                  scoreIsForThisStep && !hasPassedStep
                    ? "border-orange-700 bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 shadow-amber-500/25"
                    : scoreIsForThisStep
                      ? "border-slate-700 bg-gradient-to-b from-slate-700 to-slate-900 dark:border-zinc-950 dark:from-zinc-700 dark:to-zinc-800"
                      : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 shadow-blue-500/25 dark:border-rose-950 dark:from-rose-500 dark:to-red-700 dark:shadow-rose-900/40"
                }`}
              >
                {scoreIsForThisStep || error ? (
                  <>
                    <RotateCcw size={18} />
                    <span>
                      {hasPassedStep ? "Practice Again" : "Try Again"}
                    </span>
                  </>
                ) : (
                  <>
                    <Mic size={20} />
                    <span>
                      {isAudioActive && autoMicEnabled
                        ? "Listening after audio..."
                        : "Tap to Speak"}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePlayAudio}
                disabled={isBusy}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-3.5 py-3.5 sm:px-5 sm:py-4 text-xs sm:text-sm font-black transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 disabled:opacity-50 ${
                  isAudioActive
                    ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md"
                    : "border-slate-200 border-b-slate-300 bg-white text-slate-700 hover:border-sky-400 hover:bg-sky-50/40 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-sky-500/60 dark:hover:bg-zinc-700"
                }`}
              >
                {isAudioActive ? (
                  <Square size={16} className="fill-current" />
                ) : (
                  <Volume2 size={18} className="text-blue-600 dark:text-sky-400" />
                )}
                <span>{isAudioActive ? "Playing..." : "Replay"}</span>
              </button>
            </div>

            <p className="text-center text-[11px] sm:text-xs font-semibold text-slate-400 dark:text-zinc-500">
              {isAutoAdvancing
                ? "Nice! Moving to the next part automatically..."
                : autoMicEnabled
                  ? "Hands-Free: Mic opens automatically right after the audio plays"
                  : "Tap to Speak and pause when finished"}
            </p>
          </div>
        )}

        {isListening && (
          <div className="flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-indigo-200 bg-indigo-50/60 px-5 py-4 animate-in fade-in zoom-in-95 duration-200 dark:border-indigo-500/30 dark:bg-indigo-950/30">
            <LiveWaveform onPhaseChange={setVoicePhase} />

            <div className="mt-2.5 flex items-center gap-2 text-xs sm:text-sm font-extrabold">
              {voicePhase === "waiting" && (
                <>
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-500" />
                  <span className="text-indigo-900 dark:text-indigo-200">
                    {retryWord
                      ? `Say "${retryWord}" now...`
                      : isFullSentenceStep
                        ? "Speak the full sentence now..."
                        : "Say this half clearly now..."}
                  </span>
                </>
              )}

              {voicePhase === "speaking" && (
                <>
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-emerald-500" />
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Hearing you — pause when you&apos;re done
                  </span>
                </>
              )}

              {voicePhase === "wrapping_up" && (
                <>
                  <Sparkles
                    size={16}
                    className="animate-spin text-indigo-600 dark:text-indigo-400"
                  />
                  <span className="text-indigo-700 dark:text-indigo-300">
                    Got it! Scoring your pronunciation...
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={cancelAssessment}
              className="mt-2.5 inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X size={14} /> Cancel
            </button>
          </div>
        )}

        {isAnalyzing && (
          <div className="flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-amber-200 bg-amber-50/60 px-5 py-5 text-center animate-in fade-in duration-200 dark:border-amber-500/30 dark:bg-amber-950/30">
            <Loader2
              size={28}
              className="mb-2 animate-spin text-amber-600 dark:text-amber-400"
            />
            <p className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-zinc-100">
              Analyzing your pronunciation...
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
              Grading accuracy and fluency
            </p>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && !isBusy && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm font-bold text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="shrink-0" size={16} />
            <p>{error}</p>
          </div>
          <button
            type="button"
            onClick={() => handleStartRecording()}
            className="shrink-0 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-black text-white hover:bg-rose-700"
          >
            Retry Mic
          </button>
        </div>
      )}

      {/* 5. Bottom CTA Bar */}
      <div className="sticky bottom-0 z-20 -mx-4 -mb-4 mt-auto flex items-center justify-between gap-3 border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:mb-0 sm:bg-transparent sm:px-0 sm:pt-5 sm:pb-0 dark:border-zinc-800 dark:bg-zinc-900/95 sm:dark:bg-transparent">
        {!canContinue ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={handleNextWord}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-40 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <SkipForward size={14} />
            Skip
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={handleNextWord}
          disabled={isBusy || !canContinue}
          className={`inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl px-8 py-3.5 sm:py-4 text-sm sm:text-base font-black transition-all ${
            !isBusy && canContinue
              ? "border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/25 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              : "cursor-not-allowed bg-slate-200/80 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500"
          }`}
        >
          <span>
            {isFullSentenceStep
              ? weakWordsFromSentence.length > 0 && !retryWord
                ? "Skip Fix & Continue"
                : "Next: Listening Focus"
              : "Next Part"}
          </span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}