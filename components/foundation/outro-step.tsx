"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Volume2,
  Square,
  Frown,
  Meh,
  Smile,
  Loader2,
  BrainCircuit,
  ChevronRight,
  Sparkles,
  X,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useS3Media } from "@/context/s3-context";
import { useSprite } from "@/context/sprite-context";
import { useSpeakWord } from "@/components/foundation/word-tap";
import { playSfx } from "@/lib/sfx";
import { WordMatrix } from "./matrix/word-matrix";

type Feedback = "hard" | "ok" | "easy";

const FLAG_MAP: Record<string, { flag: string; label: string }> = {
  "en-US": { flag: "🇺🇸", label: "English" },
  "fr-FR": { flag: "🇫🇷", label: "Français" },
  "es-ES": { flag: "🇪🇸", label: "Español" },
  "de-DE": { flag: "🇩🇪", label: "Deutsch" },
  "it-IT": { flag: "🇮🇹", label: "Italiano" },
  "pt-BR": { flag: "🇧🇷", label: "Português" },
  "ja-JP": { flag: "🇯🇵", label: "日本語" },
  "ko-KR": { flag: "🇰🇷", label: "한국어" },
  "zh-CN": { flag: "🇨🇳", label: "中文" },
  "ru-RU": { flag: "🇷🇺", label: "Русский" },
  "ar-SA": { flag: "🇸🇦", label: "العربية" },
};

function getLangMeta(
  codeOrName: string | undefined,
  fallbackFlag: string,
  fallbackLabel: string,
) {
  if (!codeOrName) return { flag: fallbackFlag, label: fallbackLabel };
  if (FLAG_MAP[codeOrName]) return FLAG_MAP[codeOrName];
  const found = Object.entries(FLAG_MAP).find(
    ([k, v]) =>
      k.toLowerCase().startsWith(codeOrName.toLowerCase().slice(0, 2)) ||
      v.label.toLowerCase() === codeOrName.toLowerCase(),
  );
  return found ? found[1] : { flag: fallbackFlag, label: codeOrName };
}

export function OutroStep({
  data,
  userId,
  targetLang = "fr-FR",
  spriteGender = "male",
  onFinish,
}: {
  data: any;
  userId: string;
  targetLang?: string;
  spriteGender?: "male" | "female";
  onFinish: (feedback: Feedback) => Promise<void>;
}) {
  const speak = useSpeakWord();
  const {
    profile,
    spriteName: ctxSpriteName,
    avatarSrc: ctxAvatarSrc,
  } = useSprite();
  const handoff = data.lessonHandoff || {};
  const { urls, isLoading } = useS3Media([
    handoff.outroNativeAudio,
    handoff.outroTargetAudio,
  ]);
  const [nativeUrl, targetUrl] = urls;

  const targetSentence =
    data.grammarContent?.targetSentence || handoff.targetSentence || "";
  const spoonNum = data.orderIndex || 1;

  const isVivi =
    profile?.sprite?.slug === "vivi" ||
    ctxSpriteName?.toLowerCase() === "vivi" ||
    spriteGender === "female";
  const spriteName = ctxSpriteName || (isVivi ? "Vivi" : "Vox");
  const spriteSrc =
    ctxAvatarSrc ||
    data?.user?.spriteUrl ||
    (isVivi ? "/sprite-f.png" : "/sprite-m.png");

  const nativeMeta = getLangMeta(
    data?.nativeLanguage || data?.nativeLang || handoff?.nativeLanguage,
    "🇺🇸",
    "Native Debrief",
  );
  const targetMeta = getLangMeta(
    targetLang ||
      data?.targetLanguage ||
      data?.targetLang ||
      handoff?.targetLanguage,
    "🇫🇷",
    "Target Debrief",
  );

  const [activeAudio, setActiveAudio] = useState<"native" | "target" | null>(
    null,
  );
  const [displayedTranscript, setDisplayedTranscript] = useState<
    "native" | "target" | null
  >("native");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [isFinishing, setIsFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [matrixStats, setMatrixStats] = useState({
    totalWords: 0,
    avgMastery: 0,
    topWords: [] as any[],
  });
  const [isMatrixLoading, setIsMatrixLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await fetch(`/api/users/${userId}/matrix/${targetLang}`);
        if (res.ok) {
          const { words } = await res.json();
          if (words && words.length > 0) {
            const sorted = words.sort(
              (a: any, b: any) => b.masteryScore - a.masteryScore,
            );
            const avg = Math.round(
              words.reduce((acc: number, w: any) => acc + w.masteryScore, 0) /
                words.length,
            );
            setMatrixStats({
              totalWords: words.length,
              avgMastery: avg,
              topWords: sorted.slice(0, 5),
            });
          }
        }
      } catch (e) {
        console.error("Failed to load mini matrix:", e);
      } finally {
        setIsMatrixLoading(false);
      }
    };
    fetchSummary();
  }, [userId, targetLang]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  const toggleAudio = (type: "native" | "target") => {
    playSfx("tap");
    setDisplayedTranscript(type);

    if (activeAudio === type) {
      audioRef.current?.pause();
      setActiveAudio(null);
      return;
    }
    const resolvedUrl = type === "native" ? nativeUrl : targetUrl;
    if (!resolvedUrl) return;
    if (audioRef.current) audioRef.current.pause();

    const audio = new Audio(resolvedUrl);
    audioRef.current = audio;
    audio.onended = () => setActiveAudio(null);
    audio.play().catch(() => setActiveAudio(null));
    setActiveAudio(type);
  };

  const handleSelectFeedback = (val: Feedback) => {
    playSfx("like");
    setFeedback(val);
  };

  const handleFinish = async () => {
    if (isFinishing || !feedback) return;
    playSfx("victory");
    audioRef.current?.pause();
    setIsFinishing(true);
    setFinishError(null);
    try {
      await onFinish(feedback);
    } catch (e) {
      setFinishError(e instanceof Error ? e.message : "Something went wrong");
      setIsFinishing(false);
    }
  };

  const isSpeaking = activeAudio !== null;

  return (
    <>
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-between overflow-y-auto px-3.5 pt-3 pb-0 sm:px-8 sm:py-6 animate-in fade-in duration-500">
        {/* TOP CONTENT */}
        <div className="space-y-3 sm:space-y-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-black tracking-widest text-emerald-600 uppercase dark:text-emerald-400">
                <Sparkles className="h-3 w-3" />
                Mission Debrief with {spriteName}
              </span>
              <h1 className="mt-0.5 text-xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-zinc-100">
                Mission Accomplished!
              </h1>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Spoon {spoonNum}
            </span>
          </div>

          {/* SPRITE DEBRIEF */}
          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                {isSpeaking && (
                  <span className="absolute -inset-1.5 animate-pulse rounded-2xl bg-gradient-to-tr from-emerald-400 via-teal-500 to-sky-500 opacity-35 blur-sm" />
                )}

                <motion.div
                  animate={
                    isSpeaking
                      ? { y: [0, -3, 0], scale: [1, 1.03, 1] }
                      : { y: 0, scale: 1 }
                  }
                  transition={{
                    repeat: isSpeaking ? Infinity : 0,
                    duration: 1.4,
                    ease: "easeInOut",
                  }}
                  className="relative h-14 w-14 overflow-hidden rounded-2xl border-2 border-b-4 border-emerald-200 bg-gradient-to-b from-emerald-100/90 to-white shadow-md sm:h-20 sm:w-20 dark:border-emerald-500/40 dark:from-zinc-800 dark:to-zinc-900"
                >
                  <img
                    src={spriteSrc}
                    alt={spriteName}
                    className="h-full w-full object-cover object-top"
                  />
                </motion.div>

                <div className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border-b-2 border-slate-950 bg-slate-900 px-2 py-0.5 text-[9px] font-black tracking-wider text-white uppercase shadow dark:border-black dark:bg-zinc-950 dark:ring-1 dark:ring-zinc-700">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSpeaking ? "animate-ping bg-emerald-400" : "bg-teal-400"
                    }`}
                  />
                  {spriteName}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="mb-1 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                  Listen to {spriteName}&apos;s Debrief
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isLoading || !nativeUrl}
                    onClick={() => toggleAudio("native")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-b-[3px] px-2.5 py-2 text-xs font-black transition-all active:translate-y-0.5 active:border-b-0 disabled:opacity-40 sm:py-2.5 ${
                      activeAudio === "native"
                        ? "border-rose-700 bg-gradient-to-b from-rose-400 to-rose-600 text-white shadow-sm"
                        : displayedTranscript === "native"
                          ? "border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-sm"
                          : "border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    }`}
                  >
                    <span className="text-sm leading-none">
                      {nativeMeta.flag}
                    </span>
                    {isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : activeAudio === "native" ? (
                      <>
                        <Square className="h-3 w-3 shrink-0 fill-current" />
                        <span className="truncate">Stop</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Debrief</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isLoading || !targetUrl}
                    onClick={() => toggleAudio("target")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-b-[3px] px-2.5 py-2 text-xs font-black transition-all active:translate-y-0.5 active:border-b-0 disabled:opacity-40 sm:py-2.5 ${
                      activeAudio === "target"
                        ? "border-rose-700 bg-gradient-to-b from-rose-400 to-rose-600 text-white shadow-sm"
                        : displayedTranscript === "target"
                          ? "border-teal-800 bg-gradient-to-b from-teal-500 to-emerald-600 text-white shadow-sm"
                          : "border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25"
                    }`}
                  >
                    <span className="text-sm leading-none">
                      {targetMeta.flag}
                    </span>
                    {isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : activeAudio === "target" ? (
                      <>
                        <Square className="h-3 w-3 shrink-0 fill-current" />
                        <span className="truncate">Stop</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 shrink-0 fill-current" />
                        <span className="truncate">In Target</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div
              className={`relative mt-3 rounded-2xl border-2 px-3.5 py-2.5 transition-all duration-300 sm:mt-3.5 sm:p-4 ${
                activeAudio === "native"
                  ? "border-emerald-400 bg-emerald-50/40 shadow-sm dark:border-emerald-500 dark:bg-emerald-950/40"
                  : activeAudio === "target"
                    ? "border-teal-400 bg-teal-50/40 shadow-sm dark:border-teal-500 dark:bg-teal-950/40"
                    : "border-slate-200/90 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-950/70"
              }`}
            >
              <div
                className={`absolute -top-2 left-5 h-3.5 w-3.5 rotate-45 border-t-2 border-l-2 transition-colors duration-300 sm:left-8 ${
                  activeAudio === "native"
                    ? "border-emerald-400 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950"
                    : activeAudio === "target"
                      ? "border-teal-400 bg-teal-50 dark:border-teal-500 dark:bg-teal-950"
                      : "border-slate-200/90 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950"
                }`}
              />

              <AnimatePresence mode="wait">
                {displayedTranscript === "target" && handoff.outroTarget ? (
                  <motion.p
                    key="target-transcript"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                    transition={{ duration: 0.15 }}
                    className="text-xs leading-relaxed font-bold text-teal-950 sm:text-base dark:text-teal-200"
                  >
                    {handoff.outroTarget}
                  </motion.p>
                ) : (
                  <motion.p
                    key="native-transcript"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                    transition={{ duration: 0.15 }}
                    className="text-xs leading-relaxed font-semibold text-slate-700 sm:text-base dark:text-zinc-200"
                  >
                    {handoff.outroNative ||
                      `Tap a button above to hear ${spriteName}'s mission debrief.`}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* MASTERED PHRASE RECAP (Tap-to-hear) */}
          {targetSentence && (
            <button
              type="button"
              onClick={() => speak(targetSentence, { each: true })}
              className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 text-left transition hover:border-emerald-400 dark:border-emerald-500/30 dark:bg-emerald-950/25 dark:hover:border-emerald-500/60"
            >
              <div className="min-w-0 flex-1">
                <span className="block text-[9px] font-black tracking-widest text-emerald-700 uppercase dark:text-emerald-400">
                  Today&apos;s Mastered Phrase • Tap to Hear
                </span>
                <p className="truncate text-sm font-black text-slate-900 sm:text-base dark:text-zinc-100">
                  &ldquo;{targetSentence}&rdquo;
                </p>
              </div>
              <Volume2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            </button>
          )}

          {/* MINI MATRIX BANNER */}
          <div
            onClick={() => {
              if (!isMatrixLoading) {
                playSfx("tap");
                setIsDrawerOpen(true);
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (!isMatrixLoading) {
                  playSfx("tap");
                  setIsDrawerOpen(true);
                }
              }
            }}
            className="group relative cursor-pointer overflow-hidden rounded-2xl bg-slate-900 p-3.5 shadow-md transition-all hover:brightness-105 active:scale-[0.99] sm:p-4 dark:bg-zinc-950 dark:ring-1 dark:ring-zinc-800"
          >
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-black tracking-widest text-sky-400 uppercase">
                  <span className="inline-flex items-center gap-1">
                    <BrainCircuit size={13} />
                    <span>Matrix Synced</span>
                  </span>
                  {!isMatrixLoading && matrixStats.avgMastery > 0 && (
                    <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[9px] text-emerald-300">
                      {matrixStats.avgMastery}% Avg Mastery
                    </span>
                  )}
                </div>

                {isMatrixLoading ? (
                  <div className="mt-1 flex items-center gap-2 text-xs font-semibold text-slate-400">
                    <Loader2 size={14} className="animate-spin" />
                    <span>Compiling stats...</span>
                  </div>
                ) : (
                  <h3 className="mt-0.5 text-base font-black text-white sm:text-xl">
                    {matrixStats.totalWords} Words Tracked
                  </h3>
                )}
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-black text-slate-900 shadow-2xs transition-transform group-hover:translate-x-0.5 sm:px-4 sm:py-2">
                <span>Details</span>
                <ChevronRight size={14} />
              </span>
            </div>

            {!isMatrixLoading && matrixStats.topWords.length > 0 && (
              <div className="relative z-10 mt-2.5 flex flex-wrap gap-1.5">
                {matrixStats.topWords.slice(0, 3).map((w, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg border border-slate-700/80 bg-slate-800/90 px-2 py-0.5 text-[11px] font-semibold text-slate-200 dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    {w.word}
                  </span>
                ))}
                {matrixStats.topWords.slice(3, 5).map((w, idx) => (
                  <span
                    key={`sm-${idx}`}
                    className="hidden sm:inline-block rounded-lg border border-slate-700/80 bg-slate-800/90 px-2 py-0.5 text-[11px] font-semibold text-slate-200 dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    {w.word}
                  </span>
                ))}
                {matrixStats.totalWords > 3 && (
                  <span className="rounded-lg border border-slate-700/80 bg-slate-800/90 px-2 py-0.5 text-[11px] font-semibold text-slate-400 dark:border-zinc-700 dark:bg-zinc-900">
                    +{matrixStats.totalWords - 3} more
                  </span>
                )}
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-r from-sky-600/20 to-emerald-600/20 opacity-50 blur-xl transition-opacity group-hover:opacity-100" />
          </div>
        </div>

        {/* STICKY MOBILE FEEDBACK & COMPLETE BAR */}
        <div className="sticky bottom-0 z-20 -mx-3.5 mt-4 border-t border-slate-100 bg-white/95 px-3.5 py-3 backdrop-blur-md sm:static sm:mx-0 sm:mt-5 sm:bg-transparent sm:px-0 sm:pt-4 sm:pb-0 dark:border-zinc-800 dark:bg-zinc-900/95 sm:dark:bg-transparent">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[11px] font-black tracking-wider text-slate-700 uppercase sm:text-xs dark:text-zinc-300">
              How was today&apos;s Spoon?
            </h3>
            {!feedback && (
              <span className="text-[10px] font-bold text-slate-400 sm:text-[11px] dark:text-zinc-500">
                Select one to finish
              </span>
            )}
          </div>

          <div className="mb-2.5 grid grid-cols-3 gap-2 sm:mb-3 sm:gap-3">
            <button
              type="button"
              onClick={() => handleSelectFeedback("hard")}
              disabled={isFinishing}
              className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-b-4 py-2 px-2.5 transition-all active:translate-y-0.5 active:border-b-2 sm:gap-2 sm:py-2.5 sm:px-3 ${
                feedback === "hard"
                  ? "border-rose-600 bg-rose-50 text-rose-700 shadow-xs dark:border-rose-500 dark:bg-rose-500/20 dark:text-rose-300"
                  : "border-slate-200 bg-white text-slate-500 hover:border-rose-200 hover:bg-rose-50/40 hover:text-rose-600 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-rose-500/50 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
              }`}
            >
              <Frown size={18} className="shrink-0" />
              <span className="text-[11px] font-black tracking-wider uppercase sm:text-xs">
                Hard
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectFeedback("ok")}
              disabled={isFinishing}
              className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-b-4 py-2 px-2.5 transition-all active:translate-y-0.5 active:border-b-2 sm:gap-2 sm:py-2.5 sm:px-3 ${
                feedback === "ok"
                  ? "border-blue-600 bg-blue-50 text-blue-700 shadow-xs dark:border-sky-500 dark:bg-sky-500/20 dark:text-sky-300"
                  : "border-slate-200 bg-white text-slate-500 hover:border-blue-200 hover:bg-blue-50/40 hover:text-blue-600 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-sky-500/50 dark:hover:bg-sky-950/30 dark:hover:text-sky-300"
              }`}
            >
              <Meh size={18} className="shrink-0" />
              <span className="text-[11px] font-black tracking-wider uppercase sm:text-xs">
                OK
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectFeedback("easy")}
              disabled={isFinishing}
              className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-b-4 py-2 px-2.5 transition-all active:translate-y-0.5 active:border-b-2 sm:gap-2 sm:py-2.5 sm:px-3 ${
                feedback === "easy"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-700 shadow-xs dark:border-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-500 hover:border-emerald-200 hover:bg-emerald-50/40 hover:text-emerald-600 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-emerald-500/50 dark:hover:bg-emerald-950/30 dark:hover:text-emerald-300"
              }`}
            >
              <Smile size={18} className="shrink-0" />
              <span className="text-[11px] font-black tracking-wider uppercase sm:text-xs">
                Easy
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleFinish}
            disabled={!feedback || isFinishing}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-8 py-3 text-sm font-black whitespace-nowrap transition-all sm:py-3.5 sm:text-base ${
              feedback && !isFinishing
                ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md shadow-blue-500/20 hover:brightness-105 active:translate-y-0.5 active:border-b-0 dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
                : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-500"
            }`}
          >
            {isFinishing ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                <span>Preparing your next step...</span>
              </>
            ) : (
              <>
                <span>Complete Spoon {spoonNum}</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>

          {finishError && (
            <p className="mt-2 text-center text-xs font-semibold text-rose-600 sm:text-sm dark:text-rose-400">
              {finishError}
            </p>
          )}
        </div>
      </div>

      {/* FULL MATRIX SLIDE-OVER DRAWER */}
      <AnimatePresence>
        {isDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm dark:bg-black/70"
              onClick={() => {
                playSfx("tap");
                setIsDrawerOpen(false);
              }}
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 260 }}
              className="relative flex h-full w-full max-w-3xl flex-col bg-slate-50 shadow-2xl dark:bg-zinc-950"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/85 px-4 py-3.5 shadow-xs backdrop-blur-md sm:px-6 sm:py-4 dark:border-zinc-800 dark:bg-zinc-900/90">
                <div className="flex items-center gap-2 font-black text-slate-900 dark:text-zinc-100">
                  <BrainCircuit className="text-sky-500 dark:text-sky-400" />
                  <h2>Detailed Neural Matrix</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("tap");
                    setIsDrawerOpen(false);
                  }}
                  className="rounded-full bg-slate-100 p-2 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
                <WordMatrix userId={userId} targetLang={targetLang} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}