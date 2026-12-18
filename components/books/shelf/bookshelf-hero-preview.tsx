// components/books/shelf/bookshelf-hero-preview.tsx
"use client";

import Link from "next/link";
import { Play, Sparkles } from "lucide-react";
import { normalizeBookLevel, type BookshelfItem } from "./bookshelf-utils";

interface BookshelfHeroPreviewProps {
  heroBook: BookshelfItem;
  heroEpisodeNum: number;
  heroStatusLabel: string;
  heroPct: number;
}

export function BookshelfHeroPreview({
  heroBook,
  heroEpisodeNum,
  heroStatusLabel,
  heroPct,
}: BookshelfHeroPreviewProps) {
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

      {/* Top Overlay Pills (Translucent non-invasive Last Read + Character chip) */}
      <div className="absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2 lg:static lg:inset-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/45 px-3 py-1 text-[10px] font-black tracking-wide text-white/90 uppercase shadow-sm backdrop-blur-md sm:text-[11px]">
          <Sparkles className="h-3 w-3 text-amber-300 sm:h-3.5 sm:w-3.5" />
          <span>{heroStatusLabel}</span>
        </span>

        <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/70 py-0.5 pr-2.5 pl-1 text-white backdrop-blur-md sm:gap-2 sm:py-1 sm:pr-3">
          <img
            src={heroBook.characterAvatarUrl}
            alt={heroBook.characterName}
            className="h-5 w-5 rounded-full bg-slate-800 object-cover ring-1 ring-emerald-400 sm:h-6 sm:w-6 sm:ring-2"
          />
          <span className="text-[11px] font-extrabold sm:text-xs">
            <span className="hidden sm:inline">Starring </span>
            {heroBook.characterName}
          </span>
        </div>
      </div>

      {/* Story Details Panel */}
      <div className="relative z-10 space-y-3 px-4 pt-3 pb-4 text-white sm:px-6 sm:pb-6 lg:space-y-4 lg:p-0 lg:pt-16">
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="rounded-lg bg-sky-400 px-2 py-0.5 text-[10px] font-black tracking-wider text-slate-950 uppercase sm:px-2.5">
              Ep. {heroEpisodeNum}
            </span>
            <span className="rounded-lg bg-emerald-400 px-2 py-0.5 text-[10px] font-black tracking-wider text-slate-950 uppercase sm:px-2.5">
              {normalizeBookLevel(heroBook.levelBand)}
            </span>
            <span className="rounded-lg bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/90 capitalize sm:px-2.5">
              {heroBook.genre}
            </span>
            <span className="rounded-lg bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/90 sm:px-2.5">
              {heroBook.totalPages} Pages
            </span>
          </div>

          <h2 className="text-xl font-black tracking-tight drop-shadow-md sm:text-3xl lg:text-4xl">
            {heroBook.title}
          </h2>

          <p className="line-clamp-2 max-w-xl text-xs leading-relaxed text-slate-300 drop-shadow-xs sm:text-sm">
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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

          <Link
            href={`/books/${heroBook.slug}`}
            className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-3 text-xs font-black text-white shadow-lg shadow-emerald-500/30 transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:px-7 sm:py-3.5 sm:text-sm"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {!heroBook.isCompleted && heroBook.currentPage > 0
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