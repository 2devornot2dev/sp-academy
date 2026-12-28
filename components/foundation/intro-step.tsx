"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Square,
  ArrowRight,
  Loader2,
  Sparkles,
  Volume2,
  Target,
  Image as ImageIcon,
  BookOpen,
  Mic,
  Headphones,
  PenTool,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useS3Media } from "@/context/s3-context";
import { useSprite } from "@/context/sprite-context";
import { FLAG_MAP } from "@/lib/types";
import { useSpeakWord } from "@/components/foundation/word-tap";
import { playSfx } from "@/lib/sfx";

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

export function IntroStep({
  data,
  onNext,
  spriteGender = "male",
}: {
  data: any;
  onNext: () => void;
  spriteGender?: "male" | "female";
}) {
  const speak = useSpeakWord();
  const {
    profile,
    spriteName: ctxSpriteName,
    avatarSrc: ctxAvatarSrc,
  } = useSprite();
  const handoff = data.lessonHandoff || {};
  const visual = data.visualContent || {};
  const grammar = data.grammarContent || {};
  const pron = data.pronunciationData || {};
  const listening = data.listeningContent || {};
  const quiz = data.quizContent || {};
  const freestyle = data.freestyle || {};

  const rawChunks: string[] =
    grammar?.highlightGroup?.length > 0
      ? grammar.highlightGroup
      : handoff.chunks || [];
  const chunks = rawChunks
    .filter((c) => typeof c === "string" && c.trim() && !c.includes("("))
    .slice(0, 5);

  const targetSentence =
    grammar?.targetSentence || handoff.targetSentence || "";
  const introNative = handoff.introNative || "";
  const introTarget = handoff.introTarget || "";
  const introNativeAudio = handoff.introNativeAudio || "";
  const introTargetAudio = handoff.introTargetAudio || "";

  // Big, readable 1-slide-at-a-time preview of today's drills
  const planSlides = useMemo(() => {
    const focusSound = pron?.focusSounds?.[0]?.sound;
    const quizCount = Array.isArray(quiz?.items) ? quiz.items.length : 4;

    return [
      {
        id: "scene",
        title: "Scene Context",
        summary:
          visual?.sceneDescription ||
          "Listen to your scene partner and pick the natural reply.",
        icon: ImageIcon,
        tint: "bg-sky-100 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300",
      },
      {
        id: "grammar",
        title: "Grammar & Meaning",
        summary: grammar?.nativeSentence
          ? `Break down "${grammar.nativeSentence}" word by word with native audio.`
          : "Explore how every piece of today's phrase fits together.",
        icon: BookOpen,
        tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
      },
      {
        id: "pronunciation",
        title: "Pronunciation Lab",
        summary: focusSound
          ? `Practice speaking out loud — focus sound: ${focusSound}.`
          : "Speak each part out loud with live word-by-word feedback.",
        icon: Mic,
        tint: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
      },
      {
        id: "listening",
        title: "Listening Focus",
        summary: listening?.contrast
          ? `Spot the difference: ${listening.contrast}.`
          : "Train your ear and rebuild the spoken sentence from audio tiles.",
        icon: Headphones,
        tint: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
      },
      {
        id: "quiz",
        title: `Knowledge Check (${quizCount} Qs)`,
        summary:
          "Quick spoken blanks, sentence reorder, and a grammar check.",
        icon: PenTool,
        tint: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
      },
      {
        id: "freestyle",
        title: "Final Mission (3-Turn Chat)",
        summary:
          freestyle?.topic || handoff.freestyleTopic
            ? `Put it into action in a live voice chat: ${freestyle?.topic || handoff.freestyleTopic}.`
            : "Use today's phrases in a quick 3-turn live voice roleplay.",
        icon: Target,
        tint: "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
      },
    ];
  }, [visual, grammar, pron, listening, quiz, freestyle, handoff.freestyleTopic]);

  const [planIdx, setPlanIdx] = useState(0);
  const [planPaused, setPlanPaused] = useState(false);

  useEffect(() => {
    if (planPaused || planSlides.length <= 1) return;
    const t = setInterval(() => {
      setPlanIdx((prev) => (prev + 1) % planSlides.length);
    }, 4500);
    return () => clearInterval(t);
  }, [planPaused, planSlides.length]);

  const activeSlide = planSlides[planIdx] || planSlides[0];
  const SlideIcon = activeSlide.icon;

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
    "Native Briefing",
  );
  const targetMeta = getLangMeta(
    data?.targetLanguage || data?.targetLang || handoff?.targetLanguage,
    "🇫🇷",
    "Target Intro",
  );

  const { urls, isLoading } = useS3Media([introNativeAudio, introTargetAudio]);
  const [nativeUrl, targetUrl] = urls;

  const [activeAudio, setActiveAudio] = useState<"native" | "target" | null>(
    null,
  );
  const [displayedTranscript, setDisplayedTranscript] = useState<
    "native" | "target" | null
  >("native");

  const audioRef = useRef<HTMLAudioElement | null>(null);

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

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(resolvedUrl);
    audioRef.current = audio;
    audio.onended = () => setActiveAudio(null);

    audio.play().catch((err) => {
      console.warn("Audio playback skipped:", err);
      setActiveAudio(null);
    });

    setActiveAudio(type);
  };

  const handleStart = () => {
    if (audioRef.current) audioRef.current.pause();
    onNext();
  };

  const isSpeaking = activeAudio !== null;

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-between overflow-y-auto px-4 pt-4 pb-0 sm:px-8 sm:py-6 animate-in fade-in duration-500">
      {/* TOP CONTENT GROUP */}
      <div className="space-y-4 sm:space-y-5">
        {/* 1. Header */}
        <div className="flex items-end justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-widest text-blue-600 uppercase dark:text-rose-400">
              <Sparkles className="h-3 w-3" />
              Mission Briefing with {spriteName}
            </span>
            <h1 className="mt-0.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-zinc-100">
              Lesson Overview
            </h1>
          </div>
          <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-extrabold text-slate-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            ~5 min
          </span>
        </div>

        {/* 2. SPRITE HEADER + AUDIO SWITCHER + SPEECH BUBBLE */}
        <div className="relative">
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              {isSpeaking && (
                <span className="absolute -inset-1.5 animate-pulse rounded-2xl bg-gradient-to-tr from-sky-400 via-blue-500 to-indigo-500 opacity-35 blur-sm dark:from-rose-500 dark:via-red-500 dark:to-amber-500" />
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
                className="relative h-16 w-16 overflow-hidden rounded-2xl border-2 border-b-4 border-blue-200 bg-gradient-to-b from-sky-100/90 to-white shadow-md sm:h-20 sm:w-20 dark:border-rose-500/40 dark:from-zinc-800 dark:to-zinc-900"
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
                    isSpeaking ? "animate-ping bg-emerald-400" : "bg-sky-400"
                  }`}
                />
                {spriteName}
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <p className="mb-1.5 text-[11px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                Listen to {spriteName}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isLoading || !nativeUrl}
                  onClick={() => toggleAudio("native")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-b-[3px] px-3 py-2.5 text-xs font-black transition-all active:translate-y-0.5 active:border-b-0 disabled:opacity-40 sm:text-sm ${
                    activeAudio === "native"
                      ? "border-rose-700 bg-gradient-to-b from-rose-400 to-rose-600 text-white shadow-sm"
                      : displayedTranscript === "native"
                        ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-sm"
                        : "border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  }`}
                >
                  <span className="text-sm leading-none">{nativeMeta.flag}</span>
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
                      <span className="truncate">Briefing</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isLoading || !targetUrl}
                  onClick={() => toggleAudio("target")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-b-[3px] px-3 py-2.5 text-xs font-black transition-all active:translate-y-0.5 active:border-b-0 disabled:opacity-40 sm:text-sm ${
                    activeAudio === "target"
                      ? "border-rose-700 bg-gradient-to-b from-rose-400 to-rose-600 text-white shadow-sm"
                      : displayedTranscript === "target"
                        ? "border-indigo-800 bg-gradient-to-b from-indigo-500 to-violet-600 text-white shadow-sm"
                        : "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                  }`}
                >
                  <span className="text-sm leading-none">{targetMeta.flag}</span>
                  {isLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : activeAudio === "target" ? (
                    <>
                      <Square className="h-3 w-3 shrink-0 fill-current" />
                      <span className="truncate">Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                      <span className="truncate">In Target</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div
            className={`relative mt-3.5 rounded-2xl border-2 px-4 py-3.5 transition-all duration-300 sm:p-5 ${
              activeAudio === "native"
                ? "border-sky-400 bg-sky-50/30 shadow-sm dark:border-sky-500 dark:bg-sky-950/40"
                : activeAudio === "target"
                  ? "border-indigo-400 bg-indigo-50/40 shadow-sm dark:border-indigo-500 dark:bg-indigo-950/40"
                  : "border-slate-200/90 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-950/70"
            }`}
          >
            <div
              className={`absolute -top-2 left-6 h-3.5 w-3.5 rotate-45 border-t-2 border-l-2 transition-colors duration-300 sm:left-8 ${
                activeAudio === "native"
                  ? "border-sky-400 bg-sky-50 dark:border-sky-500 dark:bg-sky-950"
                  : activeAudio === "target"
                    ? "border-indigo-400 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-950"
                    : "border-slate-200/90 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950"
              }`}
            />

            <AnimatePresence mode="wait">
              {displayedTranscript === "target" && introTarget ? (
                <motion.p
                  key="target-transcript"
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.15 }}
                  className="text-sm leading-relaxed font-bold text-indigo-950 sm:text-base dark:text-indigo-200"
                >
                  {introTarget}
                </motion.p>
              ) : (
                <motion.p
                  key="native-transcript"
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.15 }}
                  className="text-sm leading-relaxed font-semibold text-slate-700 sm:text-base dark:text-zinc-200"
                >
                  {introNative ||
                    `Tap a button above to hear ${spriteName}'s briefing.`}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* 3. MAIN TARGET SENTENCE */}
        <button
          type="button"
          onClick={() =>
            targetSentence && speak(targetSentence, { each: true })
          }
          className="group w-full rounded-2xl border-2 border-b-4 border-sky-200 bg-gradient-to-b from-sky-50/70 to-white px-4 py-3.5 text-center shadow-2xs transition-all hover:border-sky-400 active:translate-y-0.5 active:border-b-2 sm:p-5 dark:border-rose-500/40 dark:border-b-rose-800 dark:from-rose-950/30 dark:to-zinc-950/80 dark:hover:border-rose-400"
        >
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-sky-100/90 px-2.5 py-0.5 text-[10px] font-black tracking-widest text-blue-700 uppercase dark:bg-rose-500/20 dark:text-rose-300">
            <Volume2 className="h-3 w-3" />
            <span>Target Sentence • Tap to Hear</span>
          </div>
          <p className="text-lg leading-snug font-black text-slate-900 transition-colors group-hover:text-blue-600 sm:text-2xl dark:text-zinc-100 dark:group-hover:text-rose-300">
            &ldquo;{targetSentence}&rdquo;
          </p>
        </button>

        {/* 4. KEY CHUNKS */}
        {chunks.length > 0 && (
          <div>
            <h3 className="mb-2 text-[11px] font-black tracking-widest text-slate-400 uppercase dark:text-zinc-500">
              Key Building Blocks
            </h3>
            <div className="flex flex-wrap gap-2">
              {chunks.map((chunk: string, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => speak(chunk)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-b-[3px] border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-sky-300 hover:text-blue-600 active:translate-y-0.5 active:border-b sm:text-sm dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-rose-500/50"
                >
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-blue-500 dark:text-rose-400" />
                  <span>{chunk}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 5. CLEAN, READABLE CLASS PLAN CAROUSEL (Single card + dots, no micro-tabs) */}
        <div
          onMouseEnter={() => setPlanPaused(true)}
          onMouseLeave={() => setPlanPaused(false)}
          className="rounded-2xl border-2 border-slate-200/90 bg-slate-50/70 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-950/70"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-[11px] font-black tracking-widest text-slate-400 uppercase dark:text-zinc-500">
              Today&apos;s Class Plan • {planIdx + 1} of {planSlides.length}
            </span>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                {planSlides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`View ${s.title}`}
                    onClick={() => {
                      playSfx("tap");
                      setPlanPaused(true);
                      setPlanIdx(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === planIdx
                        ? "w-4 bg-blue-600 dark:bg-rose-500"
                        : "w-1.5 bg-slate-300 hover:bg-slate-400 dark:bg-zinc-700 dark:hover:bg-zinc-500"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous step"
                  onClick={() => {
                    playSfx("tap");
                    setPlanPaused(true);
                    setPlanIdx(
                      (i) => (i - 1 + planSlides.length) % planSlides.length,
                    );
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:text-blue-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-rose-500/50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next step"
                  onClick={() => {
                    playSfx("tap");
                    setPlanPaused(true);
                    setPlanIdx((i) => (i + 1) % planSlides.length);
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:text-blue-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-rose-500/50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="min-h-[56px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.16 }}
                className="flex items-start gap-3"
              >
                <span
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${activeSlide.tint}`}
                >
                  <SlideIcon className="h-5 w-5" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-slate-900 sm:text-base dark:text-zinc-100">
                    {activeSlide.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed font-semibold text-slate-600 sm:text-sm dark:text-zinc-300">
                    {activeSlide.summary}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* 6. STICKY MOBILE FOOTER (Clean CTA only) */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-4 flex justify-end border-t border-slate-100 bg-white/95 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:mt-6 sm:bg-transparent sm:px-0 sm:pt-4 sm:pb-0 dark:border-zinc-800 dark:bg-zinc-900/95 sm:dark:bg-transparent">
        <button
          type="button"
          onClick={handleStart}
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-8 py-3.5 text-sm font-black whitespace-nowrap text-white shadow-md shadow-blue-500/20 transition-all hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:w-auto sm:py-4 sm:text-base dark:border-rose-950 dark:from-rose-500 dark:to-red-700 dark:shadow-rose-900/40"
        >
          <span>Begin Scene Context</span>
          <ArrowRight size={18} className="shrink-0" />
        </button>
      </div>
    </div>
  );
}