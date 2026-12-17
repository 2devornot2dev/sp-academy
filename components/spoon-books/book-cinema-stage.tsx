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
import type {
  BookSentence,
  LocalizedPage,
  PageDefinition,
  SentenceSfxCue,
} from "@/lib/schema/book-schema";
import { SfxPillBar } from "./sfx-pill";
import { BookSentenceLine } from "./book-sentence-line";
import type { PagePronResult, ReadingMode } from "./book-types";

interface BookCinemaStageProps {
  currentPage: number;
  totalPages: number;
  activePageImageUrl: string;
  cameraMotion: any;
  showHudInCinema: boolean;
  onToggleHud: () => void;
  completedCheckpoints: Set<number>;
  currentPagePron: PagePronResult | null;
  activePageContent?: LocalizedPage;
  showVocabPopover: boolean;
  onToggleVocabPopover: () => void;
  activeVocab: PageDefinition | null;
  onCloseVocabPopover: () => void;
  isCurrentPageSolved: boolean;
  isCurrentPageGated: boolean;
  showTranslations: boolean;
  onToggleTranslations: () => void;
  isMusicEnabled: boolean;
  onToggleMusic: () => void;
  isAudioMuted: boolean;
  onToggleMute: () => void;
  isNativeFullscreen: boolean;
  supportsNativeFullscreen: boolean;
  onRequestNativeFullscreen: () => void;
  onExitImmersive: () => void;
  readingMode: ReadingMode;
  recordingTarget: "page" | "checkpoint" | null;
  pronStatus: string;
  hasReadCurrentPageAloud: boolean;
  isPlayDisabled: boolean;
  isPlayingPage: boolean;
  activeSentenceIdx: number | null;
  activeWordIdx: number | null;
  activeSfxSentenceIdx: number | null;
  pageVocabSet: Map<string, PageDefinition>;
  pageSfxCues: Array<{ sentenceIdx: number; sfx: SentenceSfxCue }>;
  getWordPronClass: (wordToken: string, flatWordIdx: number) => string | null;
  onExitBook: () => void;
  onOpenCheckpointDrawer: () => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onReadPageAloud: () => void;
  onPlayAllSentences: () => void;
  onTapSentence: (index: number, sentence: BookSentence) => void;
  onTapVocab: (defn: PageDefinition) => void;
  onPlaySentenceSfx: (
    sfx?: SentenceSfxCue | null,
    idx?: number,
    overrideUrl?: string,
  ) => Promise<void>;
  onSfxUrlUpdated: (s3Key: string, newUrl: string) => void;
}

export function BookCinemaPageStage({
  currentPage,
  totalPages,
  activePageImageUrl,
  cameraMotion,
  showHudInCinema,
  onToggleHud,
  completedCheckpoints,
  currentPagePron,
  activePageContent,
  showVocabPopover,
  onToggleVocabPopover,
  activeVocab,
  onCloseVocabPopover,
  isCurrentPageSolved,
  isCurrentPageGated,
  showTranslations,
  onToggleTranslations,
  isMusicEnabled,
  onToggleMusic,
  isAudioMuted,
  onToggleMute,
  isNativeFullscreen,
  supportsNativeFullscreen,
  onRequestNativeFullscreen,
  onExitImmersive,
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
  onExitBook,
  onOpenCheckpointDrawer,
  onPrevPage,
  onNextPage,
  onReadPageAloud,
  onPlayAllSentences,
  onTapSentence,
  onTapVocab,
  onPlaySentenceSfx,
  onSfxUrlUpdated,
}: BookCinemaStageProps) {
  return (
    <motion.div
      key={`cinema-page-${currentPage}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="relative h-full w-full overflow-hidden"
    >
      <div onClick={onToggleHud} className="absolute inset-0 cursor-pointer">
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
            onClick={onExitBook}
            className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-black/55 px-2.5 py-1.5 text-[11px] font-black text-white backdrop-blur-md hover:bg-black/80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Bookshelf</span>
          </button>

          <span className="rounded-xl border border-white/15 bg-black/55 px-2.5 py-1.5 text-[11px] font-black text-white backdrop-blur-md">
            {currentPage}/{totalPages}
          </span>

          {currentPagePron && (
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
            const isDone = completedCheckpoints.has(pNum);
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
              onPlaySentenceSfx(sfx, undefined, overrideUrl)
            }
            onSfxUrlUpdated={onSfxUrlUpdated}
          />

          {(activePageContent?.definitions?.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={onToggleVocabPopover}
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

          <button
            type="button"
            onClick={onOpenCheckpointDrawer}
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

          <button
            type="button"
            onClick={onToggleTranslations}
            className="rounded-xl border border-white/20 bg-black/55 px-2 py-1.5 text-[10px] font-black text-white/90 backdrop-blur-md"
          >
            {showTranslations ? "EN" : "EN off"}
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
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
            onClick={onToggleMute}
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
              onClick={onRequestNativeFullscreen}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/60 bg-emerald-500/80 p-1.5 text-[11px] font-black text-white backdrop-blur-md hover:bg-emerald-500 sm:px-2.5"
              title="Enter True Fullscreen (Hide Browser Bar)"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Fullscreen</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExitImmersive}
            className="rounded-xl border border-white/20 bg-black/55 p-1.5 text-white backdrop-blur-md hover:bg-black/80"
            title="Exit Immersive Mode"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* OPTIONAL FLOATING VOCAB STRIP */}
      <AnimatePresence>
        {(showVocabPopover || activeVocab) &&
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
                      onClick={() => onTapVocab(defn)}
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
                  onClick={onCloseVocabPopover}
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
            onClick={onPrevPage}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/55 text-white backdrop-blur-md transition active:scale-95"
            title="Previous Page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {readingMode === "read" && (
            <button
              type="button"
              onClick={onReadPageAloud}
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
            onClick={onPlayAllSentences}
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
          {readingMode === "read" &&
            !hasReadCurrentPageAloud &&
            pronStatus === "idle" && (
              <p className="mb-0.5 text-[9px] font-black tracking-wider text-emerald-300 uppercase">
                🎙️ Tap Mic &amp; read out loud to continue
              </p>
            )}

          {recordingTarget === "page" && pronStatus !== "idle" && (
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
              onTapSentence={onTapSentence}
              onTapVocab={onTapVocab}
              onTapInlineSfx={(sfx, idx) => void onPlaySentenceSfx(sfx, idx)}
            />
          </div>

          {showTranslations && (
            <p className="mt-0.5 leading-snug text-[11px] sm:text-xs">
              {activePageContent?.sentences.map((s, idx) => {
                const isSentActive = activeSentenceIdx === idx;
                return (
                  <span
                    key={s.sentenceIndex ?? idx}
                    onClick={() => onTapSentence(idx, s)}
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

        {/* Right Action: Single Next Page / Gate Button */}
        <div className="flex shrink-0 items-center">
          {isCurrentPageGated ? (
            readingMode === "read" ? (
              <button
                type="button"
                onClick={onReadPageAloud}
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
                onClick={onOpenCheckpointDrawer}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border-b-[3px] border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 px-3 text-xs font-black text-slate-950 shadow-lg active:translate-y-0.5 active:border-b-0"
              >
                <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Quiz</span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={onNextPage}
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