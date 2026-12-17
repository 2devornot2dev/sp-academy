// components/spoon-books/book-netflix-outro.tsx
"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Minimize2,
  Play,
  RotateCcw,
} from "lucide-react";
import { useBook } from "@/context/book-context";

export interface RelatedBookItem {
  id: string;
  slug: string;
  title: string;
  synopsis: string;
  characterName: string;
  characterAvatarUrl: string;
  coverImageUrl: string;
  episodeNumber: number | null;
  levelBand: string;
  genre: string;
  totalPages: number;
  isCompleted: boolean;
  isSameSeries: boolean;
  isNextEpisode: boolean;
}

export function BookNetflixOutroStage() {
  const {
    book,
    currentTranslation,
    relatedBooks,
    handleRestartBook,
    exitImmersiveMode,
    handleExitBook,
    handleJumpToBookInImmersive,
  } = useBook();

  const title = currentTranslation?.title || book.slug;
  const fallbackCoverUrl = book.mediaUrls?.coverImageUrl;
  const railScrollRef = useRef<HTMLDivElement | null>(null);
  const upNextBook = relatedBooks[0] || null;
  const backdropUrl = upNextBook?.coverImageUrl || fallbackCoverUrl;

  const scrollRail = (dir: "left" | "right") => {
    if (!railScrollRef.current) return;
    railScrollRef.current.scrollBy({
      left: dir === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  return (
    <motion.div
      key="cinema-netflix-outro"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-slate-950 p-4 sm:p-8"
    >
      {backdropUrl && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={backdropUrl}
            alt=""
            className="h-full w-full scale-110 object-cover opacity-25 blur-2xl"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/60" />
        </div>
      )}

      {/* Top Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-1 text-xs font-black tracking-wider text-emerald-300 uppercase backdrop-blur-md">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Finished: {title}
          </span>

          <button
            type="button"
            onClick={handleRestartBook}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-black text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Replay</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void exitImmersiveMode()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-black text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span>Exit Immersive</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExitBook()}
            className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-slate-700 bg-white px-4 py-1.5 text-xs font-black text-slate-950 shadow-md transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Bookshelf</span>
          </button>
        </div>
      </div>

      {/* Middle Spotlight: Up Next Hero Card */}
      {upNextBook && (
        <div className="relative z-10 my-auto flex flex-col justify-between gap-4 rounded-3xl border border-white/15 bg-slate-900/75 p-4 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div
              onClick={() => handleJumpToBookInImmersive(upNextBook.slug)}
              className="group relative aspect-[16/9] w-44 shrink-0 cursor-pointer overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-slate-800 shadow-lg sm:w-56"
            >
              <img
                src={upNextBook.coverImageUrl}
                alt={upNextBook.title}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg">
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-emerald-400 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-slate-950 uppercase">
                  {upNextBook.isNextEpisode
                    ? "Up Next in Series"
                    : "Recommended Next"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 py-0.5 pr-2.5 pl-1 text-[10px] font-bold text-white">
                  <img
                    src={upNextBook.characterAvatarUrl}
                    alt={upNextBook.characterName}
                    className="h-4 w-4 rounded-full object-cover"
                  />
                  {upNextBook.characterName}
                  {upNextBook.episodeNumber
                    ? ` • Ep. ${upNextBook.episodeNumber}`
                    : ""}
                </span>
                <span className="rounded-lg bg-sky-500/20 px-2 py-0.5 text-[10px] font-black text-sky-300 uppercase">
                  {upNextBook.levelBand}
                </span>
              </div>

              <h3 className="text-lg font-black tracking-tight text-white sm:text-2xl">
                {upNextBook.title}
              </h3>

              {upNextBook.synopsis && (
                <p className="line-clamp-2 max-w-xl text-xs font-medium text-slate-300 sm:text-sm">
                  {upNextBook.synopsis}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleJumpToBookInImmersive(upNextBook.slug)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-3.5 text-xs font-black text-white shadow-xl shadow-emerald-500/30 transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:text-sm"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Play Next Story</span>
          </button>
        </div>
      )}

      {/* Bottom Netflix Horizontal Scrolling Rail */}
      {relatedBooks.length > 0 && (
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black tracking-wider text-slate-300 uppercase">
              More Stories (Tap to read in Immersive Mode)
            </h4>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollRail("left")}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollRail("right")}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={railScrollRef}
            className="flex items-stretch gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {relatedBooks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleJumpToBookInImmersive(item.slug)}
                className="group relative flex w-52 shrink-0 flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900/85 text-left transition duration-200 hover:-translate-y-1 hover:border-sky-400 hover:shadow-xl sm:w-60"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-800">
                  <img
                    src={item.coverImageUrl}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/30" />

                  <div className="absolute top-2 left-2 flex items-center gap-1">
                    {item.episodeNumber && (
                      <span className="rounded-md bg-black/75 px-1.5 py-0.5 text-[9px] font-black text-sky-300 uppercase backdrop-blur-md">
                        Ep. {item.episodeNumber}
                      </span>
                    )}
                    <span className="rounded-md bg-emerald-400/90 px-1.5 py-0.5 text-[9px] font-black text-slate-950 uppercase">
                      {item.levelBand}
                    </span>
                  </div>

                  {item.isCompleted && (
                    <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                  )}

                  <div className="absolute right-2 bottom-2 left-2 flex items-center gap-1.5">
                    <img
                      src={item.characterAvatarUrl}
                      alt={item.characterName}
                      className="h-4 w-4 shrink-0 rounded-full object-cover ring-1 ring-white/50"
                    />
                    <span className="truncate text-[10px] font-bold text-slate-200">
                      {item.characterName}
                    </span>
                  </div>
                </div>

                <div className="p-2.5">
                  <p className="truncate text-xs font-black text-white group-hover:text-sky-300">
                    {item.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}