// components/foundation/visual-step.tsx
"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  MapPin,
  Play,
  Square,
  Loader2,
  ArrowRight,
  User,
  Check,
  Volume2,
  Lock,
} from "lucide-react";
import { useS3Media } from "@/context/s3-context";
import { useMatrix } from "@/context/matrix-context";
import { useSpeakWord } from "@/components/foundation/word-tap";
import { playSfx } from "@/lib/sfx";

export function VisualStep({
  data,
  onNext,
}: {
  data: any;
  onNext: () => void;
}) {
  const speak = useSpeakWord();
  const { urls, isLoading: isMediaLoading } = useS3Media([
    data.imageS3Key,
    data.npcAudioS3Key,
  ]);
  const [imageUrl, audioUrl] = urls;

  const [isPlaying, setIsPlaying] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [selectedReply, setSelectedReply] = useState<string | null>(null);

  const { trackInteraction } = useMatrix();

  const hasTrackedSeen = useRef(false);
  const hasTrackedHeard = useRef(false);

  const npcNativeLine: string | undefined =
    data.nativeNpcLine || data.npcLineNative || undefined;

  useEffect(() => {
    if (data.constraint?.requiredChunk && !hasTrackedSeen.current) {
      trackInteraction(data.constraint.requiredChunk, { seen: 1 });
      hasTrackedSeen.current = true;
    }
  }, [data.constraint?.requiredChunk, trackInteraction]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  const toggleAudio = () => {
    playSfx("tap");
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }
    if (!audioUrl) return;

    if (data.constraint?.requiredChunk && !hasTrackedHeard.current) {
      trackInteraction(data.constraint.requiredChunk, { heard: 1 });
      hasTrackedHeard.current = true;
    }

    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    audio.onended = () => setIsPlaying(false);
    audio.play().catch((e) => {
      console.warn("Audio playback skipped:", e);
      setIsPlaying(false);
    });
    setIsPlaying(true);
  };

  const handleSelectReply = (reply: string) => {
    playSfx("correct");
    setSelectedReply(reply);
    speak(reply, { each: true });
  };

  const handleNext = () => {
    if (audioRef.current) audioRef.current.pause();

    if (selectedReply && data.constraint?.requiredChunk) {
      trackInteraction(data.constraint.requiredChunk, { tappedCorrect: 1 });
    }

    onNext();
  };

  return (
    <div className="flex h-full flex-col justify-between overflow-y-auto p-4 sm:p-10 animate-in fade-in duration-500">
      {/* 1. Header & Scene Location Pill */}
      <div className="mb-4 sm:mb-5 shrink-0 space-y-2.5 sm:space-y-3">
        <div>
          <h2 className="text-xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-zinc-100">
            Setting the Scene
          </h2>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-base font-medium text-slate-500 dark:text-zinc-400">
            Listen to the NPC and choose your response using the target chunk.
          </p>
        </div>

        {data.sceneDescription && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 px-3.5 py-2.5 sm:px-4 sm:py-3 text-slate-700 ring-1 ring-slate-200/80 dark:bg-zinc-950/70 dark:text-zinc-200 dark:ring-zinc-800">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-rose-400" />
            <p className="text-xs sm:text-sm font-semibold leading-snug">
              {data.sceneDescription}
            </p>
          </div>
        )}
      </div>

      {/* 2. Scene Image + NPC Dialogue Dock */}
      <div className="relative mb-5 sm:mb-6 flex w-full shrink-0 flex-col overflow-hidden rounded-3xl bg-white shadow-lg ring-1 ring-slate-200 lg:aspect-[16/9] lg:bg-slate-900 dark:bg-zinc-950 dark:ring-zinc-800">
        <div className="relative flex aspect-[16/10] sm:aspect-[16/9] w-full items-center justify-center overflow-hidden bg-slate-900 lg:absolute lg:inset-0 lg:aspect-auto">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={data.altText}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              {isMediaLoading ? (
                <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
              ) : (
                <span className="text-sm font-semibold text-slate-400">
                  Image not found
                </span>
              )}
            </div>
          )}

          <div className="pointer-events-none hidden lg:block absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
        </div>

        <div
          className={`relative z-10 border-t border-slate-200/80 p-3.5 sm:p-4 transition-all duration-300 lg:absolute lg:inset-x-5 lg:bottom-4 lg:rounded-2xl lg:border-0 dark:border-zinc-800 ${
            isPlaying
              ? "bg-sky-50/90 lg:bg-white/98 lg:shadow-2xl lg:ring-2 lg:ring-sky-400 dark:bg-zinc-900 lg:dark:bg-zinc-900/95 lg:dark:ring-rose-500"
              : "bg-white lg:bg-white/92 lg:hover:bg-white/96 lg:shadow-xl lg:backdrop-blur-md dark:bg-zinc-900 lg:dark:bg-zinc-900/88 lg:dark:hover:bg-zinc-900/95"
          }`}
        >
          <div className="flex items-start justify-between gap-2.5 sm:gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                onClick={toggleAudio}
                disabled={isMediaLoading || !audioUrl}
                className={`flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl border-b-4 transition-all active:translate-y-0.5 active:border-b-0 disabled:opacity-40 ${
                  isPlaying
                    ? "border-rose-700 bg-gradient-to-b from-rose-400 to-rose-600 text-white shadow-md"
                    : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md hover:-translate-y-0.5"
                }`}
              >
                {isMediaLoading && audioUrl === undefined ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : isPlaying ? (
                  <Square size={16} className="fill-current" />
                ) : (
                  <Play size={18} className="ml-0.5 fill-current" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-black tracking-wider text-blue-800 uppercase dark:bg-sky-500/20 dark:text-sky-300">
                  <Volume2 className="h-3 w-3" />
                  NPC Says
                </span>
                <p className="mt-1 text-sm sm:text-lg font-black leading-snug text-slate-900 dark:text-zinc-100">
                  &ldquo;{data.npcLine}&rdquo;
                </p>
                {npcNativeLine && showTranslation && (
                  <p className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    {npcNativeLine}
                  </p>
                )}
              </div>
            </div>

            {npcNativeLine && (
              <button
                type="button"
                onClick={() => {
                  playSfx("tap");
                  setShowTranslation((prev) => !prev);
                }}
                className="shrink-0 rounded-xl border-b-2 border-slate-300 bg-slate-100 px-2.5 py-1 text-[10px] font-extrabold text-slate-600 hover:bg-slate-200 dark:border-zinc-950 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                {showTranslation ? "Hide EN" : "Show EN"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. Required Chunk & 3D Response Options */}
      <div className="mb-4 sm:mb-6 shrink-0 space-y-2.5 sm:space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs sm:text-base font-black text-slate-900 dark:text-zinc-100">
            <User className="h-4 w-4 text-blue-600 dark:text-rose-400" />
            <span>Choose your response:</span>
          </div>

          {data.constraint?.requiredChunk && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] sm:text-xs font-black tracking-wide text-amber-800 uppercase dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
              Target Chunk: &ldquo;{data.constraint.requiredChunk}&rdquo;
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:gap-3">
          {data.constraint?.validReplies?.map((reply: string, idx: number) => {
            const isSelected = selectedReply === reply;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectReply(reply)}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 border-b-[5px] px-4 py-3 sm:px-5 sm:py-3.5 text-left text-xs sm:text-base font-black transition-all duration-150 ${
                  isSelected
                    ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-md shadow-emerald-500/20"
                    : "border-slate-200 border-b-slate-300 bg-white text-slate-800 shadow-2xs hover:-translate-y-0.5 hover:border-sky-400 hover:bg-sky-50/40 active:translate-y-0.5 active:border-b-2 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-rose-500/60 dark:hover:bg-zinc-700"
                }`}
              >
                <span>{reply}</span>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                    isSelected
                      ? "bg-white/25 text-white"
                      : "bg-slate-100 text-slate-400 dark:bg-zinc-900 dark:text-zinc-400"
                  }`}
                >
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                  ) : (
                    String.fromCharCode(65 + idx)
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Sticky Floating Bottom CTA on Mobile */}
      <div className="sticky bottom-0 z-20 -mx-4 -mb-4 mt-auto flex shrink-0 justify-end border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:mb-0 sm:bg-transparent sm:px-0 sm:pt-5 sm:pb-0 dark:border-zinc-800 dark:bg-zinc-900/95 sm:dark:bg-transparent">
        <button
          type="button"
          onClick={handleNext}
          disabled={!selectedReply}
          className={`inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl px-8 py-3.5 sm:py-4 text-sm sm:text-base font-black transition-all ${
            selectedReply
              ? "border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/25 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              : "cursor-not-allowed bg-slate-200/80 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500"
          }`}
        >
          {!selectedReply && <Lock size={16} />}
          <span>Next: Grammar &amp; Meaning</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}