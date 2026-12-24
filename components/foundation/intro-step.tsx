"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Square,
  ArrowRight,
  Loader2,
  Sparkles,
  Volume2,
  Target,
} from "lucide-react";
import { useS3Media } from "@/context/s3-context";
import { useSprite } from "@/context/sprite-context";
import { FLAG_MAP } from "@/lib/types";
import { useSpeakWord } from "@/components/foundation/word-tap";
import { playSfx } from "@/lib/sfx";

function getLangMeta(
  codeOrName: string | undefined,
  fallbackFlag: string,
  fallbackLabel: string
) {
  if (!codeOrName) return { flag: fallbackFlag, label: fallbackLabel };
  if (FLAG_MAP[codeOrName]) return FLAG_MAP[codeOrName];
  const found = Object.entries(FLAG_MAP).find(
    ([k, v]) =>
      k.toLowerCase().startsWith(codeOrName.toLowerCase().slice(0, 2)) ||
      v.label.toLowerCase() === codeOrName.toLowerCase()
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

  const chunks = handoff.chunks || [];
  const targetSentence = handoff.targetSentence || "";
  const freestyleTopic = handoff.freestyleTopic || "";
  const introNative = handoff.introNative || "";
  const introTarget = handoff.introTarget || "";
  const introNativeAudio = handoff.introNativeAudio || "";
  const introTargetAudio = handoff.introTargetAudio || "";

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
    "Native Briefing"
  );
  const targetMeta = getLangMeta(
    data?.targetLanguage || data?.targetLang || handoff?.targetLanguage,
    "🇫🇷",
    "Target Intro"
  );

  const { urls, isLoading } = useS3Media([introNativeAudio, introTargetAudio]);
  const [nativeUrl, targetUrl] = urls;

  const [activeAudio, setActiveAudio] = useState<"native" | "target" | null>(
    null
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
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-between overflow-y-auto px-4 py-3 sm:px-8 sm:py-6 animate-in fade-in duration-500">
      {/* TOP CONTENT GROUP */}
      <div className="space-y-4 sm:space-y-5">
        {/* 1. Compact Header */}
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-widest text-blue-600 uppercase dark:text-rose-400">
            <Sparkles className="h-3 w-3" />
            Mission Briefing with {spriteName}
          </span>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-zinc-100">
            Lesson Overview
          </h1>
        </div>

        {/* 2. UNBOXED SPRITE HEADER + SPEECH BUBBLE */}
        <div className="relative">
          <div className="flex items-center gap-3.5">
            {/* Compact 3D Sprite Avatar */}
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

            {/* Right: 2-Column Audio Switcher */}
            <div className="flex-1">
              <p className="mb-1.5 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                Listen to {spriteName}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isLoading || !nativeUrl}
                  onClick={() => toggleAudio("native")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-b-[3px] px-2.5 py-2.5 text-xs font-black transition-all active:translate-y-0.5 active:border-b-0 disabled:opacity-40 ${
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
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-b-[3px] px-2.5 py-2.5 text-xs font-black transition-all active:translate-y-0.5 active:border-b-0 disabled:opacity-40 ${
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

          {/* Speech Bubble Tail + Transcript Box */}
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
          className="group w-full rounded-2xl border-2 border-b-4 border-sky-200 bg-gradient-to-b from-sky-50/70 to-white px-4 py-3.5 text-left shadow-2xs transition-all hover:border-sky-400 active:translate-y-0.5 active:border-b-2 sm:p-5 sm:text-center dark:border-rose-500/40 dark:border-b-rose-800 dark:from-rose-950/30 dark:to-zinc-950/80 dark:hover:border-rose-400"
        >
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-sky-100/90 px-2.5 py-0.5 text-[10px] font-black tracking-widest text-blue-700 uppercase dark:bg-rose-500/20 dark:text-rose-300">
            <Volume2 className="h-3 w-3" />
            <span>Target Sentence • Tap to Hear</span>
          </div>
          <p className="text-lg leading-snug font-black text-slate-900 transition-colors group-hover:text-blue-600 sm:text-2xl dark:text-zinc-100 dark:group-hover:text-rose-300">
            &ldquo;{targetSentence}&rdquo;
          </p>
        </button>

        {/* 4. VOCABULARY & CHUNKS TO MASTER */}
        {chunks.length > 0 && (
          <div>
            <h3 className="mb-2 text-[10px] font-black tracking-widest text-slate-400 uppercase dark:text-zinc-500">
              Key Building Blocks
            </h3>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {chunks.map((chunk: string, idx: number) => (
                <span
                  key={idx}
                  className="rounded-xl border border-b-[3px] border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-2xs sm:text-sm dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  {chunk}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 5. COMPACT FOOTER */}
      <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-3.5 sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:pt-4 dark:border-zinc-800">
        {freestyleTopic && (
          <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-100/80 px-3 py-1.5 sm:justify-start sm:bg-transparent sm:p-0 dark:bg-zinc-800 sm:dark:bg-transparent">
            <Target className="h-3.5 w-3.5 shrink-0 text-blue-600 sm:h-4 sm:w-4 dark:text-rose-400" />
            <p className="truncate text-xs font-extrabold text-slate-700 sm:text-sm dark:text-zinc-200">
              <span className="font-black text-blue-600 uppercase dark:text-rose-400">
                Goal:{" "}
              </span>
              {freestyleTopic}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={handleStart}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-8 py-3.5 text-sm font-black text-white shadow-md shadow-blue-500/20 transition-all hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:w-auto sm:py-4 sm:text-base dark:border-rose-950 dark:from-rose-500 dark:to-red-700 dark:shadow-rose-900/40"
        >
          <span>Begin Scene Context</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}