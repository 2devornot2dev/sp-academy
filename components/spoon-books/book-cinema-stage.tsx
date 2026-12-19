// components/spoon-books/book-cinema-stage.tsx
"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Loader2,
  Maximize2,
  Mic,
  Minimize2,
  Music,
  Play,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { playSfx } from "@/lib/sfx";
import { useBook } from "@/context/book-context";
import { SfxPillBar } from "./sfx-pill";
import { BookSentenceLine } from "./book-sentence-line";

export function BookCinemaPageStage() {
  const {
    isStoryOnly,
    helperLangCode,
    pairBadgeLabel,
    currentPage,
    totalPages,
    activePageImageUrl,
    cameraMotion,
    showHudInCinema,
    setShowHudInCinema,
    completedCheckpoints,
    currentPagePron,
    activePageContent,
    showVocabPopover,
    setShowVocabPopover,
    activeVocab,
    setActiveVocab,
    isCurrentPageSolved,
    isCurrentPageGated,
    showTranslations,
    setShowTranslations,
    isMusicEnabled,
    setIsMusicEnabled,
    isAudioMuted,
    setIsAudioMuted,
    isNativeFullscreen,
    supportsNativeFullscreen,
    requestTrueBrowserFullscreen,
    exitImmersiveMode,
    readingMode,
    recordingTarget,
    pronStatus,
    hasReadCurrentPageAloud,
    isPlayDisabled,
    isPlayingPage,
    activeSentenceIdx,
    activeWordIdx,
    activeSfxSentenceIdx,
    pageVocabSet,
    pageSfxCues,
    getWordPronClass,
    handleExitBook,
    openCheckpointDrawer,
    handlePrevPage,
    handleNextPage,
    handleReadPageAloud,
    handlePlayAllSentences,
    handleTapSentence,
    handleTapVocab,
    playSentenceSfx,
    setSfxUrlOverride,
  } = useBook();

  return (
    <motion.div
      key={`cinema-page-${currentPage}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="relative h-full w-full overflow-hidden"
    >
      <div
        onClick={() => setShowHudInCinema((prev) => !prev)}
        className="absolute inset-0 cursor-pointer"
      >
        <motion.img
          key={`cinema-art-${currentPage}-${activePageImageUrl}`}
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

        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/65 to-transparent transition-opacity duration-300 ${
            showHudInCinema ? "opacity-100" : "opacity-0"
          }`}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
      </div>

      {/* FLOATING TOP CINEMA HUD */}
      <div
        className={`absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-2 transition-all duration-250 sm:px-5 sm:py-2.5 ${
          showHudInCinema
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-full opacity-0"
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExitBook()}
            className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-black/55 px-2.5 py-1.5 text-[11px] font-black text-white backdrop-blur-md hover:bg-black/80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Bookshelf</span>
          </button>

          <span className="rounded-xl border border-white/15 bg-black/55 px-2.5 py-1.5 text-[11px] font-black text-white backdrop-blur-md">
            {currentPage}/{totalPages}
          </span>

          <span
            className={`hidden items-center rounded-xl border px-2.5 py-1.5 text-[10px] font-black backdrop-blur-md sm:inline-flex ${
              isStoryOnly
                ? "border-emerald-400/40 bg-emerald-950/70 text-emerald-300"
                : "border-white/15 bg-black/55 text-white/80"
            }`}
          >
            {pairBadgeLabel}
          </span>

          {!isStoryOnly && currentPagePron && (
            <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-950/80 px-2.5 py-1.5 text-[11px] font-black text-emerald-300 backdrop-blur-md">
              <CheckCircle2 className="h-3 w-3" />
              {currentPagePron.overallScore}%
            </span>
          )}
        </div>

        <div className="hidden items-center gap-1 md:flex">
          {Array.from({ length: totalPages }).map((_, idx) => {
            const pNum = idx + 1;
            const isCurrent = currentPage === pNum;
            const isDone = !isStoryOnly && completedCheckpoints.has(pNum);
            return (
              <div
                key={pNum}
                className={`h-1.5 rounded-full transition-all ${
                  isCurrent
                    ? "w-6 bg-emerald-400"
                    : isDone
                      ? "w-2 bg-emerald-400/70"
                      : "w-1.5 bg-white/30"
                }`}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <SfxPillBar
            cues={pageSfxCues}
            activeSfxSentenceIdx={activeSfxSentenceIdx}
            onPlaySfx={(sfx, overrideUrl) =>
              playSentenceSfx(sfx, undefined, overrideUrl)
            }
            onSfxUrlUpdated={setSfxUrlOverride}
          />

          {!isStoryOnly && (activePageContent?.definitions?.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => {
                playSfx("tap");
                setShowVocabPopover((v) => !v);
              }}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-black backdrop-blur-md transition ${
                showVocabPopover
                  ? "border-emerald-400 bg-emerald-500 text-slate-950"
                  : "border-white/20 bg-black/55 text-emerald-300"
              }`}
            >
              <BookOpenCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Words</span>
            </button>
          )}

          {!isStoryOnly && (
            <button
              type="button"
              onClick={openCheckpointDrawer}
              className={`inline-flex items-center gap-1 rounded-xl border-b-2 px-2.5 py-1.5 text-[11px] font-black shadow-md ${
                isCurrentPageSolved
                  ? "border-emerald-700 bg-emerald-500 text-white"
                  : "border-orange-700 bg-amber-400 text-slate-950"
              }`}
            >
              {isCurrentPageSolved ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{isCurrentPageSolved ? "Solved" : "Quiz"}</span>
            </button>
          )}

          {!isStoryOnly && (
            <button
              type="button"
              onClick={() => setShowTranslations((prev) => !prev)}
              className="rounded-xl border border-white/20 bg-black/55 px-2 py-1.5 text-[10px] font-black text-white/90 backdrop-blur-md"
            >
              {showTranslations ? helperLangCode : `${helperLangCode} off`}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsMusicEnabled((p) => !p)}
            className={`rounded-xl border border-white/15 p-1.5 backdrop-blur-md ${
              isMusicEnabled
                ? "bg-indigo-500/70 text-white"
                : "bg-black/55 text-white/45"
            }`}
          >
            <Music className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsAudioMuted((p) => !p)}
            className="rounded-xl border border-white/15 bg-black/55 p-1.5 text-white backdrop-blur-md"
          >
            {isAudioMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-sky-400" />
            )}
          </button>

          {supportsNativeFullscreen && !isNativeFullscreen && (
            <button
              type="button"
              onClick={() => void requestTrueBrowserFullscreen()}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/60 bg-emerald-500/80 p-1.5 text-[11px] font-black text-white backdrop-blur-md hover:bg-emerald-500 sm:px-2.5"
              title="Enter True Fullscreen (Hide Browser Bar)"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Fullscreen</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void exitImmersiveMode()}
            className="rounded-xl border border-white/20 bg-black/55 p-1.5 text-white backdrop-blur-md hover:bg-black/80"
            title="Exit Immersive Mode"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* OPTIONAL FLOATING VOCAB STRIP */}
      <AnimatePresence>
        {!isStoryOnly &&
          (showVocabPopover || activeVocab) &&
          (activePageContent?.definitions?.length ?? 0) > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="absolute inset-x-3 top-12 z-20 flex items-center justify-center sm:top-14"
            >
              <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/20 bg-slate-950/85 px-2.5 py-1.5 shadow-xl backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {activePageContent?.definitions?.map((defn, idx) => {
                  const isSelected = activeVocab?.word === defn.word;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleTapVocab(defn)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-black transition ${
                        isSelected
                          ? "bg-sky-500 text-white"
                          : "bg-white/10 text-white hover:bg-white/20"
                      }`}
                    >
                      <Volume2 className="h-3 w-3 text-sky-300" />
                      <span>{defn.word}</span>
                      <span className="rounded bg-emerald-400/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        {defn.translation}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setShowVocabPopover(false);
                    setActiveVocab(null);
                  }}
                  className="ml-1 rounded-full bg-white/10 p-1 text-white/70 hover:bg-white/20"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* BOTTOM CINEMA SUBTITLE + INLINE NAVIGATION DOCK */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 px-3 pb-2 sm:px-5 sm:pb-3.5">
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevPage}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/55 text-white backdrop-blur-md transition active:scale-95"
            title="Previous Page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {!isStoryOnly && readingMode === "read" && (
            <button
              type="button"
              onClick={() => void handleReadPageAloud()}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border-b-[3px] shadow-lg transition active:translate-y-0.5 active:border-b-0 ${
                recordingTarget === "page" && pronStatus === "listening"
                  ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                  : recordingTarget === "page" && pronStatus === "analyzing"
                    ? "border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                    : "border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
              }`}
              title="Tap and read out loud"
            >
              {recordingTarget === "page" && pronStatus === "analyzing" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => void handlePlayAllSentences()}
            disabled={isPlayDisabled}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border-b-[3px] shadow-lg transition ${
              isPlayDisabled
                ? "cursor-not-allowed border-slate-700 bg-slate-800/80 text-slate-500"
                : isPlayingPage
                  ? "border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                  : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
            }`}
            title={
              isPlayDisabled
                ? "Read aloud first to unlock narrator"
                : "Play narrator"
            }
          >
            {isPlayingPage ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>
        </div>

        {/* Wide Subtitle Strip */}
        <div className="min-w-0 flex-1 rounded-xl bg-black/60 px-3 py-1.5 text-left backdrop-blur-[2px]">
          {!isStoryOnly &&
            readingMode === "read" &&
            !hasReadCurrentPageAloud &&
            pronStatus === "idle" && (
              <p className="mb-0.5 text-[9px] font-black tracking-wider text-emerald-300 uppercase">
                🎙️ Tap Mic &amp; read out loud to continue
              </p>
            )}

          {!isStoryOnly &&
            recordingTarget === "page" &&
            pronStatus !== "idle" && (
              <p className="mb-0.5 text-[9px] font-black tracking-wider text-amber-300 uppercase">
                {pronStatus === "listening"
                  ? "🎙️ Listening... Tap mic when finished"
                  : "✨ Highlighting pronunciation..."}
              </p>
            )}

          <div className="text-xs leading-snug font-bold tracking-tight text-white sm:text-sm [&_*]:!text-xs sm:[&_*]:!text-sm">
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
              onTapInlineSfx={(sfx, idx) => void playSentenceSfx(sfx, idx)}
            />
          </div>

          {!isStoryOnly && showTranslations && (
            <p className="mt-0.5 leading-snug text-[11px] sm:text-xs">
              {activePageContent?.sentences.map((s, idx) => {
                const isSentActive = activeSentenceIdx === idx;
                return (
                  <span
                    key={s.sentenceIndex ?? idx}
                    onClick={() => void handleTapSentence(idx, s)}
                    className={`mr-1.5 inline transition-colors ${
                      isPlayDisabled ? "" : "cursor-pointer"
                    } ${
                      isSentActive
                        ? "font-bold text-emerald-300"
                        : activeSentenceIdx !== null
                          ? "font-medium text-slate-300/70"
                          : "font-medium text-slate-200/95"
                    }`}
                  >
                    {s.textNative}
                  </span>
                );
              })}
            </p>
          )}
        </div>

        {/* Right Action */}
        <div className="flex shrink-0 items-center">
          {isCurrentPageGated ? (
            readingMode === "read" ? (
              <button
                type="button"
                onClick={() => void handleReadPageAloud()}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border-b-[3px] px-3 text-xs font-black shadow-lg active:translate-y-0.5 active:border-b-0 ${
                  recordingTarget === "page" && pronStatus === "listening"
                    ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                    : "border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                }`}
              >
                <Mic className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {recordingTarget === "page" && pronStatus === "listening"
                    ? "Done"
                    : "Read"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openCheckpointDrawer}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border-b-[3px] border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 px-3 text-xs font-black text-slate-950 shadow-lg active:translate-y-0.5 active:border-b-0"
              >
                <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Quiz</span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={handleNextPage}
              className="inline-flex h-9 items-center gap-1 rounded-xl border-b-[3px] border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-3 text-xs font-black text-white shadow-lg active:translate-y-0.5 active:border-b-0"
            >
              <span>{currentPage === totalPages ? "Finish" : "Next"}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}