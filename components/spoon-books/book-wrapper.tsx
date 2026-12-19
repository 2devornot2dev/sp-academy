// components/spoon-books/book-wrapper.tsx
"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Volume2,
  VolumeX,
  Sparkles,
  Play,
  Square,
  Mic,
  CheckCircle2,
  HelpCircle,
  Gauge,
  BookOpenCheck,
  Music,
  Loader2,
  Maximize2,
} from "lucide-react";
import { BookProvider, useBook } from "@/context/book-context";
import { SfxPillBar } from "./sfx-pill";
import { BookCheckpointDrawer } from "./book-checkpoint-drawer";
import { BookCoverStage, BookOutroStage } from "./book-cover-and-outro";
import { BookSentenceLine } from "./book-sentence-line";
import { BookCinemaPageStage } from "./book-cinema-stage";
import {
  BookNetflixOutroStage,
  type RelatedBookItem,
} from "./book-netflix-outro";
import { SPEED_OPTIONS, type BookWrapperProps } from "./book-types";

export type {
  ReadingMode,
  WordPronResult,
  PagePronResult,
  BookWrapperProps,
} from "./book-types";
export type { RelatedBookItem } from "./book-netflix-outro";

export function BookWrapper(
  props: BookWrapperProps & {
    relatedBooks?: RelatedBookItem[];
    onSelectBook?: (slug: string) => void;
  },
) {
  return (
    <BookProvider {...props}>
      <BookStageShell />
    </BookProvider>
  );
}

function BookStageShell() {
  const {
    book,
    isImmersiveCinema,
    isStoryOnly,
    pairBadgeLabel,
    helperLangCode,
    currentTranslation,
    totalPages,
    readingMode,
    currentPage,
    completedCheckpoints,
    currentPagePron,
    hasReadCurrentPageAloud,
    isCurrentPageSolved,
    isCurrentPageGated,
    activePageContent,
    activePageImageUrl,
    ambientBackdropUrl,
    cameraMotion,
    pageVocabSet,
    pageSfxCues,
    playbackSpeed,
    setPlaybackSpeed,
    activeSentenceIdx,
    activeWordIdx,
    isPlayingPage,
    isAudioActive,
    isPlayDisabled,
    activeVocab,
    showTranslations,
    setShowTranslations,
    isAudioMuted,
    setIsAudioMuted,
    isMusicEnabled,
    setIsMusicEnabled,
    activeSfxSentenceIdx,
    pronStatus,
    isRecording,
    recordingTarget,
    enterImmersiveMode,
    openCheckpointDrawer,
    handleNextPage,
    handlePrevPage,
    handleExitBook,
    handleReadPageAloud,
    handlePlayAllSentences,
    handleTapSentence,
    handleTapVocab,
    playSentenceSfx,
    setSfxUrlOverride,
    getWordPronClass,
  } = useBook();

  // =========================================================================
  // IMMERSIVE FULL-VIEWPORT CINEMA RENDERER
  // =========================================================================
  if (isImmersiveCinema) {
    return (
      <div className="fixed inset-0 z-[60] flex h-dvh w-dvw flex-col overflow-hidden bg-slate-950 text-white select-none">
        <AnimatePresence mode="wait">
          {currentPage === 0 ? (
            <BookCoverStage isCinema />
          ) : currentPage >= 1 && currentPage <= totalPages ? (
            <BookCinemaPageStage />
          ) : (
            <BookNetflixOutroStage />
          )}
        </AnimatePresence>

        {!isStoryOnly && <BookCheckpointDrawer isCinema />}
      </div>
    );
  }

  // =========================================================================
  // STANDARD PORTRAIT & DESKTOP VIEW
  // =========================================================================
  return (
    <div className="relative flex min-h-[calc(100dvh-3rem)] w-full flex-col overflow-x-hidden text-slate-900 animate-bg md:min-h-dvh">
      {ambientBackdropUrl && (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <img
            key={`amb-${currentPage}-${ambientBackdropUrl}`}
            src={ambientBackdropUrl}
            alt=""
            className="h-full w-full scale-125 object-cover opacity-30 blur-[90px] saturate-150 transition-all duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/50 via-transparent to-slate-100/80" />
        </div>
      )}

      {/* 1. HEADER BAR */}
      <header className="relative z-20 flex h-12 w-full shrink-0 items-center justify-between gap-2 border-b border-slate-200/70 bg-white/90 px-2.5 backdrop-blur-md sm:h-14 sm:px-8">
        <button
          type="button"
          onClick={() => void handleExitBook()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 transition hover:border-sky-300 active:translate-y-0.5 active:border-b-0 sm:px-3.5"
          title="Back to Bookshelf"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Bookshelf</span>
        </button>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <span className="max-w-full truncate text-[11px] font-black text-slate-900 sm:max-w-md sm:text-sm">
            {currentTranslation?.title || book.slug}
          </span>
          <div className="flex items-center gap-1 sm:gap-1.5">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const pNum = idx + 1;
              const isCurrent = currentPage === pNum;
              const isDone = !isStoryOnly && completedCheckpoints.has(pNum);
              return (
                <div
                  key={pNum}
                  className={`h-1.5 rounded-full transition-all ${
                    isCurrent
                      ? "w-5 bg-gradient-to-r from-sky-500 to-emerald-500 sm:w-7"
                      : isDone
                        ? "w-2 bg-emerald-400 sm:w-2.5"
                        : "w-1.5 bg-slate-200 sm:w-2"
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="hidden items-center gap-0.5 rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/70 sm:flex">
            <Gauge className="mx-1.5 h-3.5 w-3.5 text-blue-600" />
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPlaybackSpeed(opt.value)}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-black transition ${
                  playbackSpeed === opt.value
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Locked language pair badge (chosen on Bookshelf before starting) */}
          <div
            className={`hidden items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black sm:inline-flex ${
              isStoryOnly
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-700"
            }`}
            title="Pick a different language mode from the Bookshelf before starting"
          >
            <Globe2
              className={`h-3.5 w-3.5 ${
                isStoryOnly ? "text-emerald-500" : "text-sky-500"
              }`}
            />
            <span>{pairBadgeLabel}</span>
          </div>

          <button
            type="button"
            onClick={() => setIsMusicEnabled((prev) => !prev)}
            className={`rounded-xl p-1.5 transition sm:p-2 ${
              isMusicEnabled
                ? "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                : "bg-slate-100 text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Music className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsAudioMuted((prev) => !prev)}
            className="rounded-xl bg-slate-100 p-1.5 text-slate-700 transition hover:bg-slate-200 sm:p-2"
          >
            {isAudioMuted ? (
              <VolumeX className="h-4 w-4 text-rose-500" />
            ) : (
              <Volume2 className="h-4 w-4 text-blue-600" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void enterImmersiveMode()}
            className="rounded-xl bg-slate-100 p-1.5 text-slate-700 transition hover:bg-slate-200 sm:p-2"
            title="Enter Cinema Mode"
          >
            <Maximize2 className="h-4 w-4 text-slate-700" />
          </button>
        </div>
      </header>

      {/* 2. MAIN STORYBOOK STAGE */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-3 py-3 sm:px-6">
        <AnimatePresence mode="wait">
          {currentPage === 0 ? (
            <BookCoverStage />
          ) : currentPage >= 1 && currentPage <= totalPages ? (
            <motion.div
              key={`page-${currentPage}`}
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.99 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="flex w-full flex-col gap-3"
            >
              <div className="relative w-full overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-900/90 bg-slate-950 shadow-2xl sm:aspect-[16/9] sm:rounded-[2.25rem]">
                <div className="relative aspect-[16/10] w-full overflow-hidden sm:absolute sm:inset-0 sm:aspect-auto">
                  <motion.img
                    key={`art-${currentPage}-${activePageImageUrl}`}
                    src={activePageImageUrl}
                    alt={`Page ${currentPage}`}
                    animate={cameraMotion}
                    transition={{
                      duration: 16,
                      repeat: Infinity,
                      repeatType: "reverse",
                      ease: "easeInOut",
                    }}
                    className="h-full w-full object-cover will-change-transform"
                  />

                  <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/50 to-transparent" />
                  <div
                    className={`pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-500 ${
                      isAudioActive || isRecording
                        ? "h-16 bg-gradient-to-t from-slate-950 to-transparent sm:h-60 sm:from-slate-950/95 sm:via-slate-950/80"
                        : "h-16 bg-gradient-to-t from-slate-950 to-transparent sm:h-48 sm:from-slate-950/90 sm:via-slate-950/55"
                    }`}
                  />

                  <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2 sm:inset-x-4 sm:top-4">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="rounded-xl border border-white/15 bg-slate-950/75 px-2.5 py-1 text-[11px] font-black text-white shadow-sm backdrop-blur-md sm:px-3.5 sm:text-xs">
                        Page {currentPage} of {totalPages}
                      </span>

                      {!isStoryOnly && currentPagePron && (
                        <span className="hidden items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-950/80 px-3 py-1 text-xs font-black text-emerald-300 shadow-sm backdrop-blur-md sm:inline-flex">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            Read Aloud ({currentPagePron.overallScore}%) • Tap
                            any word to hear
                          </span>
                        </span>
                      )}
                    </div>

                    {!isStoryOnly && (
                      <button
                        type="button"
                        onClick={openCheckpointDrawer}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-b-[3px] px-3 py-1.5 text-[11px] font-black shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 sm:px-4 sm:text-xs ${
                          isCurrentPageSolved
                            ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                            : "border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                        }`}
                      >
                        {isCurrentPageSolved ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Solved</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Checkpoint</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative z-10 flex flex-col gap-3 bg-slate-950 px-4 pt-2 pb-4 sm:absolute sm:inset-x-7 sm:bottom-5 sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:bg-transparent sm:p-0">
                  <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-start">
                      <div className="flex items-center gap-2">
                        {!isStoryOnly && readingMode === "read" && (
                          <button
                            type="button"
                            onClick={() => void handleReadPageAloud()}
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-b-4 shadow-xl transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 sm:h-12 sm:w-12 ${
                              recordingTarget === "page" &&
                              pronStatus === "listening"
                                ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                                : recordingTarget === "page" &&
                                    pronStatus === "analyzing"
                                  ? "border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                                  : "border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                            }`}
                          >
                            {recordingTarget === "page" &&
                            pronStatus === "analyzing" ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                              <Mic className="h-5 w-5" />
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => void handlePlayAllSentences()}
                          disabled={isPlayDisabled}
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-b-4 shadow-xl transition-all sm:h-12 sm:w-12 ${
                            isPlayDisabled
                              ? "cursor-not-allowed border-slate-700 bg-slate-800/80 text-slate-500"
                              : isPlayingPage
                                ? "border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0"
                                : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0"
                          }`}
                        >
                          {isPlayingPage ? (
                            <Square className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="ml-0.5 h-5 w-5 fill-current" />
                          )}
                        </button>

                        {!isStoryOnly && currentPagePron && (
                          <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-950/80 px-2.5 py-1 text-[11px] font-black text-emerald-300 sm:hidden">
                            <CheckCircle2 className="h-3 w-3" />
                            {currentPagePron.overallScore}%
                          </span>
                        )}
                      </div>

                      {!isStoryOnly && (
                        <button
                          type="button"
                          onClick={() => setShowTranslations((prev) => !prev)}
                          className="shrink-0 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-black text-white/90 sm:hidden"
                        >
                          {showTranslations
                            ? `Hide ${helperLangCode}`
                            : `Show ${helperLangCode}`}
                        </button>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      {!isStoryOnly &&
                        readingMode === "read" &&
                        !hasReadCurrentPageAloud &&
                        pronStatus === "idle" && (
                          <p className="text-[11px] font-black tracking-wide text-emerald-300 uppercase sm:text-xs">
                            🎙️ Tap the Mic &amp; read out loud to continue
                          </p>
                        )}

                      {!isStoryOnly &&
                        recordingTarget === "page" &&
                        pronStatus !== "idle" && (
                          <p className="text-[11px] font-black tracking-wide text-amber-300 uppercase sm:text-xs">
                            {pronStatus === "listening"
                              ? "🎙️ Listening... Tap mic when finished"
                              : "✨ Highlighting your pronunciation..."}
                          </p>
                        )}

                      <div className="text-sm leading-snug font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-lg md:text-xl">
                        <BookSentenceLine
                          sentences={activePageContent?.sentences || []}
                          isCinemaView={true}
                          isPlayDisabled={isPlayDisabled}
                          activeSentenceIdx={activeSentenceIdx}
                          activeWordIdx={activeWordIdx}
                          activeSfxSentenceIdx={activeSfxSentenceIdx}
                          pageVocabSet={pageVocabSet}
                          getWordPronClass={getWordPronClass}
                          onTapSentence={handleTapSentence}
                          onTapVocab={handleTapVocab}
                          onTapInlineSfx={(sfx, idx) =>
                            void playSentenceSfx(sfx, idx)
                          }
                        />
                      </div>

                      {!isStoryOnly && showTranslations && (
                        <p className="text-xs leading-relaxed font-semibold text-slate-300/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] sm:text-sm">
                          {activePageContent?.sentences
                            .map((s) => s.textNative)
                            .join(" ")}
                        </p>
                      )}
                    </div>
                  </div>

                  {!isStoryOnly && (
                    <button
                      type="button"
                      onClick={() => setShowTranslations((prev) => !prev)}
                      className="hidden shrink-0 rounded-xl border border-white/20 bg-black/50 px-3 py-1.5 text-[10px] font-black text-white/90 backdrop-blur-md transition hover:bg-black/75 sm:inline-flex"
                    >
                      {showTranslations
                        ? `Hide ${helperLangCode}`
                        : `Show ${helperLangCode}`}
                    </button>
                  )}
                </div>
              </div>

              {/* BOTTOM BAR: WORD SPOTLIGHT + SFX + PAGE NAVIGATION */}
              <div className="flex flex-col gap-3 rounded-2xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white/95 px-3.5 py-3 shadow-md backdrop-blur-md sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:rounded-3xl sm:px-4">
                {!isStoryOnly ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-2.5 py-1 text-[10px] font-black tracking-wide text-emerald-800 uppercase sm:px-3 sm:py-1.5 sm:text-[11px]">
                        <BookOpenCheck className="h-3.5 w-3.5" />
                        Word Spotlight
                      </span>

                      {activePageContent?.definitions?.map((defn, idx) => {
                        const isSelected = activeVocab?.word === defn.word;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleTapVocab(defn)}
                            className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border-2 border-b-4 px-3 py-1.5 text-xs transition-all active:translate-y-0.5 active:border-b-2 sm:gap-2 sm:px-3.5 sm:text-sm ${
                              isSelected
                                ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-sm"
                                : "border-slate-200 border-b-slate-300 bg-slate-50/90 text-slate-900 hover:-translate-y-0.5 hover:border-sky-300 hover:bg-white"
                            }`}
                          >
                            <Volume2
                              className={`h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${
                                isSelected ? "text-white" : "text-blue-600"
                              }`}
                            />
                            <span className="font-black">{defn.word}</span>
                            {defn.phonetic && (
                              <span
                                className={`text-[11px] font-semibold sm:text-xs ${
                                  isSelected ? "text-sky-100" : "text-slate-400"
                                }`}
                              >
                                /{defn.phonetic}/
                              </span>
                            )}
                            <span
                              className={`rounded-lg px-2 py-0.5 text-[11px] font-black sm:text-xs ${
                                isSelected
                                  ? "bg-white/20 text-white"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {defn.translation}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="sm:hidden">
                      <SfxPillBar
                        cues={pageSfxCues}
                        activeSfxSentenceIdx={activeSfxSentenceIdx}
                        onPlaySfx={(sfx, overrideUrl) =>
                          playSentenceSfx(sfx, undefined, overrideUrl)
                        }
                        onSfxUrlUpdated={setSfxUrlOverride}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-[11px] font-black tracking-wide text-emerald-700 uppercase">
                      Story Mode • {pairBadgeLabel}
                    </span>
                    <div className="sm:hidden">
                      <SfxPillBar
                        cues={pageSfxCues}
                        activeSfxSentenceIdx={activeSfxSentenceIdx}
                        onPlaySfx={(sfx, overrideUrl) =>
                          playSentenceSfx(sfx, undefined, overrideUrl)
                        }
                        onSfxUrlUpdated={setSfxUrlOverride}
                      />
                    </div>
                  </div>
                )}

                <div className="grid w-full grid-cols-2 items-center gap-2 sm:ml-auto sm:flex sm:w-auto">
                  <div className="hidden sm:block">
                    <SfxPillBar
                      cues={pageSfxCues}
                      activeSfxSentenceIdx={activeSfxSentenceIdx}
                      onPlaySfx={(sfx, overrideUrl) =>
                        playSentenceSfx(sfx, undefined, overrideUrl)
                      }
                      onSfxUrlUpdated={setSfxUrlOverride}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handlePrevPage}
                    className="inline-flex w-full items-center justify-center gap-1 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-3 py-2.5 text-xs font-black text-slate-700 transition-all hover:-translate-y-0.5 hover:bg-slate-50 active:translate-y-0.5 active:border-b-2 sm:w-auto sm:px-4"
                  >
                    <ChevronLeft className="h-4 w-4 shrink-0" />
                    <span>Previous</span>
                  </button>

                  {isCurrentPageGated ? (
                    readingMode === "read" ? (
                      <button
                        type="button"
                        onClick={() => void handleReadPageAloud()}
                        className={`inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border-b-4 px-3 py-2.5 text-xs font-black shadow-md transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 sm:w-auto sm:px-5 ${
                          recordingTarget === "page" &&
                          pronStatus === "listening"
                            ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                            : "border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 shadow-amber-500/20"
                        }`}
                      >
                        <Mic className="h-4 w-4 shrink-0" />
                        <span className="truncate">
                          {recordingTarget === "page" &&
                          pronStatus === "listening"
                            ? "Tap When Done"
                            : "Read Aloud"}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={openCheckpointDrawer}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border-b-4 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 px-3 py-2.5 text-xs font-black text-slate-950 shadow-md shadow-amber-500/20 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:w-auto sm:px-5"
                      >
                        <HelpCircle className="h-4 w-4 shrink-0" />
                        <span className="truncate">Checkpoint</span>
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextPage}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2.5 text-xs font-black text-white shadow-md shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:w-auto sm:px-6"
                    >
                      <span>
                        {currentPage === totalPages
                          ? "Finish Story"
                          : "Next Page"}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <BookOutroStage />
          )}
        </AnimatePresence>
      </main>

      {!isStoryOnly && <BookCheckpointDrawer />}
    </div>
  );
}