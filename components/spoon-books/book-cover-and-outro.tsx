// components/spoon-books/book-cover-and-outro.tsx
"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  Headphones,
  Maximize2,
  Mic,
  Minimize2,
  Play,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import type { ReadingMode } from "./book-types";

interface BookCoverStageProps {
  isCinema?: boolean;
  isLandscape?: boolean;
  isMobileLandscape?: boolean;
  isNativeFullscreen?: boolean;
  supportsNativeFullscreen?: boolean;
  title?: string;
  synopsis?: string;
  levelBand: string;
  genre: string;
  characterName: string;
  characterAvatarUrl: string;
  coverImageUrl?: string;
  introVideoUrl?: string;
  readingMode: ReadingMode;
  setReadingMode: (mode: ReadingMode) => void;
  onStartBook: () => void;
  onExitBook: () => void;
  onEnterImmersive?: () => void;
  onExitImmersive?: () => void;
  onRequestNativeFullscreen?: () => void;
}

export function BookCoverStage({
  isCinema = false,
  isLandscape = true,
  isNativeFullscreen = false,
  supportsNativeFullscreen = false,
  title,
  synopsis,
  levelBand,
  genre,
  characterName,
  characterAvatarUrl,
  coverImageUrl,
  introVideoUrl,
  readingMode,
  setReadingMode,
  onStartBook,
  onExitBook,
  onEnterImmersive,
  onExitImmersive,
  onRequestNativeFullscreen,
}: BookCoverStageProps) {
  if (isCinema) {
    const isPortraitCinema = !isLandscape;

    return (
      <motion.div
        key="cinema-intro"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="relative flex h-full w-full items-end"
      >
        <div className="absolute inset-0">
          {introVideoUrl ? (
            <video
              src={introVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
            />
          ) : (
            <motion.img
              src={coverImageUrl || characterAvatarUrl}
              alt={title}
              animate={{ scale: [1.0, 1.06] }}
              transition={{
                duration: 14,
                repeat: Infinity,
                repeatType: "reverse",
                ease: "easeInOut",
              }}
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-black/30" />
        </div>

        <div className="absolute inset-x-4 top-3 z-20 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExitBook}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/50 px-3 py-1.5 text-xs font-black text-white backdrop-blur-md hover:bg-black/75"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Bookshelf</span>
          </button>

          <div className="flex items-center gap-1.5">
            {isPortraitCinema && (
              <span className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-black/45 px-2.5 py-1.5 text-[10px] font-bold text-white/80 backdrop-blur-md">
                <Smartphone className="h-3 w-3 rotate-90 text-sky-300" />
                <span>Rotate for widescreen</span>
              </span>
            )}

            {supportsNativeFullscreen &&
              !isNativeFullscreen &&
              onRequestNativeFullscreen && (
                <button
                  type="button"
                  onClick={onRequestNativeFullscreen}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/80 px-3 py-1.5 text-xs font-black text-white backdrop-blur-md hover:bg-emerald-500"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Fullscreen</span>
                </button>
              )}

            {onExitImmersive && (
              <button
                type="button"
                onClick={onExitImmersive}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/50 px-3 py-1.5 text-xs font-black text-white backdrop-blur-md hover:bg-black/75"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit</span>
              </button>
            )}
          </div>
        </div>

        <div className="relative z-10 flex w-full flex-col justify-between gap-4 px-5 pt-14 pb-6 sm:flex-row sm:items-end sm:px-8">
          <div className="min-w-0 max-w-lg">
            <div className="mb-1.5 flex items-center gap-1.5">
              <span className="rounded-md bg-emerald-400 px-2 py-0.5 text-[10px] font-black text-slate-950 uppercase">
                {levelBand}
              </span>
              <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white capitalize backdrop-blur-md">
                {genre}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:truncate sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 line-clamp-2 text-xs font-medium text-white/85 sm:text-sm">
              {synopsis}
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            <div className="flex w-fit items-center rounded-xl border border-white/20 bg-black/50 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setReadingMode("read")}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11px] font-black transition ${
                  readingMode === "read"
                    ? "bg-emerald-400 text-slate-950"
                    : "text-white/75"
                }`}
              >
                <Mic className="h-3 w-3" />
                <span>Read</span>
              </button>
              <button
                type="button"
                onClick={() => setReadingMode("listen")}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11px] font-black transition ${
                  readingMode === "listen"
                    ? "bg-sky-400 text-slate-950"
                    : "text-white/75"
                }`}
              >
                <Headphones className="h-3 w-3" />
                <span>Listen</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onStartBook}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-3 text-xs font-black text-white shadow-xl sm:w-auto sm:py-2.5 sm:text-sm"
            >
              {readingMode === "read" ? (
                <Mic className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              <span>Start Story</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      key="book-intro"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="relative w-full overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-900 bg-slate-950 shadow-2xl sm:rounded-[2.25rem]"
    >
      <div className="relative w-full bg-slate-950 sm:aspect-[16/9] sm:min-h-[440px]">
        <div className="relative aspect-[16/10] w-full overflow-hidden sm:absolute sm:inset-0 sm:aspect-auto">
          {introVideoUrl ? (
            <video
              src={introVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
            />
          ) : (
            <motion.img
              src={coverImageUrl || characterAvatarUrl}
              alt={title}
              animate={{ scale: [1.0, 1.06] }}
              transition={{
                duration: 14,
                repeat: Infinity,
                repeatType: "reverse",
                ease: "easeInOut",
              }}
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-black/30 to-transparent sm:from-black/95 sm:via-black/45" />

          {/* Clear 1-Tap Cinema Mode Pill directly on the Cover */}
          {onEnterImmersive && (
            <button
              type="button"
              onClick={onEnterImmersive}
              className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-slate-950/65 px-3 py-1.5 text-[11px] font-black text-white shadow-lg backdrop-blur-md transition hover:bg-slate-950/85 sm:top-5 sm:right-5 sm:px-3.5 sm:text-xs"
            >
              <Maximize2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Cinema Mode</span>
            </button>
          )}
        </div>

        <div className="relative -mt-6 flex flex-col items-start justify-end px-4 pt-2 pb-5 text-white sm:absolute sm:inset-x-0 sm:bottom-0 sm:mt-0 sm:p-10">
          <div className="mb-2.5 flex items-center gap-2">
            <span className="rounded-lg bg-emerald-400 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-slate-950 uppercase sm:px-3 sm:py-1 sm:text-[11px]">
              {levelBand}
            </span>
            <span className="rounded-lg bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white capitalize backdrop-blur-md sm:px-3 sm:py-1 sm:text-[11px]">
              {genre}
            </span>
          </div>

          <h1 className="text-2xl leading-tight font-black tracking-tight drop-shadow-md sm:text-5xl">
            {title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed font-medium text-white/85 sm:mt-2 sm:text-base sm:text-white/90">
            {synopsis}
          </p>

          <div className="mt-4 grid w-full max-w-xl grid-cols-1 gap-2 sm:mt-5 sm:grid-cols-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setReadingMode("read")}
              className={`flex items-center gap-3 rounded-2xl border-2 border-b-4 p-2.5 text-left transition-all sm:p-3 ${
                readingMode === "read"
                  ? "border-emerald-400 bg-emerald-950/85 text-white shadow-lg"
                  : "border-white/20 bg-white/10 text-white/75 backdrop-blur-md hover:bg-white/15"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${
                  readingMode === "read"
                    ? "bg-emerald-400 text-slate-950"
                    : "bg-white/15 text-white"
                }`}
              >
                <Mic className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div>
                <p className="text-xs font-black tracking-wide uppercase">
                  Read Along (You Speak)
                </p>
                <p className="text-[11px] text-white/75">
                  Read each page out loud with live word highlights
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setReadingMode("listen")}
              className={`flex items-center gap-3 rounded-2xl border-2 border-b-4 p-2.5 text-left transition-all sm:p-3 ${
                readingMode === "listen"
                  ? "border-sky-400 bg-sky-950/85 text-white shadow-lg"
                  : "border-white/20 bg-white/10 text-white/75 backdrop-blur-md hover:bg-white/15"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${
                  readingMode === "listen"
                    ? "bg-sky-400 text-slate-950"
                    : "bg-white/15 text-white"
                }`}
              >
                <Headphones className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div>
                <p className="text-xs font-black tracking-wide uppercase">
                  Listen Along (AI Narrator)
                </p>
                <p className="text-[11px] text-white/75">
                  Narrator reads to you • Answer checkpoints
                </p>
              </div>
            </button>
          </div>

          <div className="mt-4 flex w-full flex-col gap-3 sm:mt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
            <div className="flex w-fit items-center gap-2.5 rounded-full border border-white/15 bg-white/15 py-1 pr-3.5 pl-1.5 backdrop-blur-md">
              <img
                src={characterAvatarUrl}
                alt={characterName}
                className="h-7 w-7 rounded-full object-cover ring-2 ring-emerald-400 sm:h-8 sm:w-8"
              />
              <span className="text-xs font-extrabold text-white">
                Starring {characterName}
              </span>
            </div>

            <button
              type="button"
              onClick={onStartBook}
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-8 py-3.5 text-sm font-black text-white shadow-xl shadow-emerald-500/30 transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:w-auto sm:py-4 sm:text-base"
            >
              {readingMode === "read" ? (
                <Mic className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              <span>
                {readingMode === "read"
                  ? "Start Read-Along"
                  : "Start Listen-Along"}
              </span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function BookOutroStage({
  isCinema = false,
  totalPages,
  title,
  onRestart,
  onExitBook,
}: {
  isCinema?: boolean;
  totalPages: number;
  title?: string;
  onRestart: () => void;
  onExitBook: () => void;
}) {
  if (isCinema) {
    return (
      <motion.div
        key="cinema-outro"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        className="flex h-full w-full items-center justify-center p-4"
      >
        <div className="flex w-full max-w-lg items-center gap-5 rounded-3xl border-2 border-b-[5px] border-slate-700 bg-slate-900/95 p-5 shadow-2xl">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-b-4 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-xl font-black text-slate-950 shadow-lg">
            {totalPages}/{totalPages}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-black text-white">
              Story Completed! 🏆
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              You finished{" "}
              <span className="font-bold text-sky-400">{title}</span>.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-black text-white hover:bg-white/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Read Again</span>
              </button>
              <button
                type="button"
                onClick={onExitBook}
                className="inline-flex items-center gap-1.5 rounded-xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2 text-xs font-black text-white"
              >
                <span>Bookshelf</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      key="book-outro"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      className="mx-auto flex w-full max-w-md flex-col items-center space-y-6 rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white p-8 text-center shadow-xl"
    >
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-b-[5px] border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-2xl font-black text-slate-950 shadow-lg">
        {totalPages}/{totalPages}
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl font-black text-slate-900">
          Story Completed! 🏆
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          You finished all {totalPages} pages of{" "}
          <span className="font-bold text-blue-600">{title}</span>. Marked as{" "}
          <strong>Read</strong> on your bookshelf!
        </p>
      </div>

      <div className="flex w-full flex-col gap-3 pt-2">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white py-3.5 text-xs font-black text-slate-700 transition hover:bg-slate-50 active:translate-y-0.5 active:border-b-2"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Read Story Again</span>
        </button>

        <button
          type="button"
          onClick={onExitBook}
          className="w-full rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 py-3.5 text-xs font-black text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
        >
          Back to Bookshelf
        </button>
      </div>
    </motion.div>
  );
}