// components/books/shelf/bookshelf-hero-preview.tsx
"use client";

import Link from "next/link";
import { Heart, Play, Sparkles } from "lucide-react";
import { normalizeBookLevel, type BookshelfItem } from "./bookshelf-utils";
import { ScrollingBookTitle } from "./scrolling-book-title";
import {
  buildBookReaderHref,
  getBookPairOptions,
  type BookPairMode,
} from "@/lib/books/reading-pair";

interface BookshelfHeroPreviewProps {
  heroBook: BookshelfItem;
  heroEpisodeNum: number;
  heroStatusLabel: string;
  heroPct: number;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  nativeLang?: string;
  targetLang?: string;
  pairMode?: BookPairMode;
  onChangePairMode?: (mode: BookPairMode) => void;
}

export function BookshelfHeroPreview({
  heroBook,
  heroEpisodeNum,
  heroStatusLabel,
  heroPct,
  isFavorite = false,
  onToggleFavorite,
  nativeLang,
  targetLang,
  pairMode,
  onChangePairMode,
}: BookshelfHeroPreviewProps) {
  const hasNativeEdition =
    Boolean(nativeLang) &&
    nativeLang !== targetLang &&
    heroBook.availableLanguages.includes(nativeLang as string);

  const effectiveMode: BookPairMode = hasNativeEdition
    ? (pairMode ?? "target-native")
    : "target-native";

  const pairOptions = hasNativeEdition
    ? getBookPairOptions(targetLang || "fr-FR", nativeLang || "en-US")
    : [];

  return (
    <div className="relative flex flex-col overflow-hidden bg-slate-950 lg:col-span-7 lg:min-h-[460px] lg:justify-between lg:p-8">
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-slate-900 lg:pointer-events-none lg:absolute lg:inset-0 lg:aspect-auto">
        {heroBook.introVideoUrl ? (
          <video
            key={`vid-${heroBook.id}`}
            src={heroBook.introVideoUrl}
            poster={heroBook.coverUrl}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover animate-in fade-in duration-300"
          />
        ) : (
          <img
            key={`img-${heroBook.id}`}
            src={heroBook.coverUrl}
            alt={heroBook.title}
            className="h-full w-full object-cover animate-in fade-in duration-300"
          />
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-slate-950/45 to-transparent lg:hidden" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-slate-950 to-transparent lg:inset-0 lg:h-auto lg:from-black/95 lg:via-black/50 lg:to-black/25" />
      </div>

      {/* Top Overlay Pills */}
      <div className="absolute inset-x-3 top-3 z-10 flex flex-nowrap items-center justify-between gap-2 lg:static lg:inset-auto lg:flex-wrap">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/45 px-3 py-1 text-[10px] font-black tracking-wide text-white/90 uppercase whitespace-nowrap shadow-sm backdrop-blur-md sm:text-[11px]">
          <Sparkles className="h-3 w-3 shrink-0 text-amber-300 sm:h-3.5 sm:w-3.5" />
          <span>{heroStatusLabel}</span>
        </span>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <div className="flex min-w-0 items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/70 py-0.5 pr-2.5 pl-1 text-white backdrop-blur-md sm:gap-2 sm:py-1 sm:pr-3">
            <img
              src={heroBook.characterAvatarUrl}
              alt={heroBook.characterName}
              className="h-5 w-5 shrink-0 rounded-full bg-slate-800 object-cover ring-1 ring-emerald-400 sm:h-6 sm:w-6 sm:ring-2"
            />
            <span className="truncate text-[11px] font-extrabold sm:text-xs">
              <span className="hidden sm:inline">Starring </span>
              {heroBook.characterName}
            </span>
          </div>

          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite();
              }}
              aria-label={
                isFavorite ? "Remove from favorites" : "Add to favorites"
              }
              aria-pressed={isFavorite}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border backdrop-blur-md transition active:scale-90 sm:h-8 sm:w-8 ${
                isFavorite
                  ? "border-rose-400/60 bg-rose-500/25 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.35)]"
                  : "border-white/15 bg-slate-950/70 text-white/85 hover:bg-slate-900 hover:text-rose-300"
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 transition sm:h-4 sm:w-4 ${
                  isFavorite ? "scale-110 fill-rose-500 text-rose-500" : ""
                }`}
              />
            </button>
          )}
        </div>
      </div>

      {/* Story Details Panel */}
      <div className="relative z-10 space-y-3 px-4 pt-3 pb-4 text-white sm:px-6 sm:pb-6 lg:space-y-4 lg:p-0 lg:pt-16">
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 lg:flex-wrap lg:overflow-visible">
            <span className="shrink-0 rounded-lg bg-sky-400 px-2 py-0.5 text-[10px] font-black tracking-wider text-slate-950 uppercase whitespace-nowrap sm:px-2.5">
              Ep. {heroEpisodeNum}
            </span>
            <span className="shrink-0 rounded-lg bg-emerald-400 px-2 py-0.5 text-[10px] font-black tracking-wider text-slate-950 uppercase whitespace-nowrap sm:px-2.5">
              {normalizeBookLevel(heroBook.levelBand)}
            </span>
            <span className="shrink-0 rounded-lg bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/90 capitalize whitespace-nowrap sm:px-2.5">
              {heroBook.genre}
            </span>
            <span className="shrink-0 rounded-lg bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/90 whitespace-nowrap sm:px-2.5">
              {heroBook.totalPages} Pages
            </span>
          </div>

          {/* Mobile: 1-line scrolling title (fixed card height) */}
          <h2 className="w-full lg:hidden">
            <ScrollingBookTitle
              title={heroBook.title}
              className="text-xl leading-tight font-black tracking-tight drop-shadow-md sm:text-3xl"
            />
          </h2>

          {/* Desktop: standard wrapping title */}
          <h2 className="hidden text-4xl font-black tracking-tight drop-shadow-md lg:block">
            {heroBook.title}
          </h2>

          <p className="line-clamp-2 min-h-[2.45rem] max-w-xl text-xs leading-relaxed text-slate-300 drop-shadow-xs sm:min-h-[2.85rem] sm:text-sm lg:min-h-0">
            {heroBook.synopsis}
          </p>
        </div>

        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              {heroBook.completedCheckpointsCount} of {heroBook.totalPages}{" "}
              Checkpoints Solved
            </span>
            <span className="font-extrabold text-emerald-400">
              {heroPct}%
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${heroPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          {hasNativeEdition && onChangePairMode ? (
            <div className="inline-flex items-center gap-0.5 rounded-xl border border-white/15 bg-slate-950/60 p-0.5 backdrop-blur-md">
              {pairOptions.map((opt) => {
                const isActive = effectiveMode === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    title={opt.title}
                    onClick={() => onChangePairMode(opt.mode)}
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-black tracking-wide whitespace-nowrap transition ${
                      isActive
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-white/75 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              {heroBook.availableLanguages.map((lang) => (
                <span
                  key={lang}
                  className="rounded-lg bg-white/15 px-2.5 py-1 text-[10px] font-black tracking-wider uppercase"
                >
                  {lang.split("-")[0]}
                </span>
              ))}
            </div>
          )}

          <Link
            href={buildBookReaderHref(heroBook.slug, effectiveMode)}
            className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-3 text-xs font-black text-white shadow-lg shadow-emerald-500/30 transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:px-7 sm:py-3.5 sm:text-sm"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {effectiveMode === "native-native"
                ? "Listen / Story"
                : !heroBook.isCompleted && heroBook.currentPage > 0
                  ? `Resume Page ${heroBook.currentPage}`
                  : heroBook.isCompleted
                    ? "Read Again"
                    : "Start Reading"}
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}