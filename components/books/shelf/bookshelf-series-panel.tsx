// components/books/shelf/bookshelf-series-panel.tsx
"use client";

import React, { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Film, Layers } from "lucide-react";
import type { DbBookCharacter } from "@/lib/actions/get-books";
import {
  ACCENT_BADGE_MAP,
  normalizeBookLevel,
  type BookshelfItem,
} from "./bookshelf-utils";

interface BookshelfSeriesPanelProps {
  totalBooksCount: number;
  activeCharacters: DbBookCharacter[];
  selectedCharSlug: string;
  effectiveCarouselIdx: number;
  seriesCounts: Record<string, number>;
  seriesLevelLabels: Record<string, string>;
  seriesBooks: BookshelfItem[];
  heroBook: BookshelfItem;
  onSelectAllStories: () => void;
  onSelectCarouselIndex: (idx: number) => void;
  onSelectBook: (bookId: string) => void;
}

export function BookshelfSeriesPanel({
  totalBooksCount,
  activeCharacters,
  selectedCharSlug,
  effectiveCarouselIdx,
  seriesCounts,
  seriesLevelLabels,
  seriesBooks,
  heroBook,
  onSelectAllStories,
  onSelectCarouselIndex,
  onSelectBook,
}: BookshelfSeriesPanelProps) {
  const [brokenAvatars, setBrokenAvatars] = useState<Record<string, boolean>>(
    {},
  );
  const touchStartXRef = useRef<number | null>(null);

  const activeCharObj = activeCharacters.find(
    (c) => c.slug === selectedCharSlug,
  );
  const carouselChar = activeCharacters[effectiveCarouselIdx] || null;
  const carouselCount = carouselChar
    ? (seriesCounts[carouselChar.slug] ?? 0)
    : 0;
  const carouselLevelLabel = carouselChar
    ? (seriesLevelLabels[carouselChar.slug] ??
      normalizeBookLevel(carouselChar.levelBand))
    : "beginner";
  const carouselBadgeCls =
    ACCENT_BADGE_MAP[carouselChar?.accentColor || "sky"] ||
    ACCENT_BADGE_MAP.sky;
  const isCarouselCharFiltered =
    Boolean(carouselChar) && selectedCharSlug === carouselChar?.slug;

  return (
    <div className="flex flex-col justify-between border-t border-slate-100 bg-slate-50/70 p-4 sm:p-6 lg:col-span-5 lg:border-t-0 lg:border-l dark:border-zinc-800 dark:bg-zinc-950/60">
      <div className="space-y-4">
        {/* 1. SWIPEABLE SINGLE-SERIES CAROUSEL */}
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h3 className="text-xs font-black tracking-wider text-slate-800 uppercase dark:text-zinc-100">
                1. Character Series
              </h3>
              {activeCharacters.length > 0 && (
                <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500">
                  {effectiveCarouselIdx + 1}/{activeCharacters.length}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onSelectAllStories}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black transition ${
                selectedCharSlug === "all"
                  ? "bg-blue-600 text-white shadow-2xs dark:bg-rose-600"
                  : "bg-slate-200/80 text-slate-700 hover:bg-slate-300/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              }`}
            >
              <Layers className="h-3 w-3" />
              <span>All Stories ({totalBooksCount})</span>
            </button>
          </div>

          {carouselChar && (
            <div className="space-y-2">
              <div
                onTouchStart={(e) => {
                  touchStartXRef.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (touchStartXRef.current === null) return;
                  const dx =
                    e.changedTouches[0].clientX - touchStartXRef.current;
                  touchStartXRef.current = null;
                  if (Math.abs(dx) > 36) {
                    onSelectCarouselIndex(
                      effectiveCarouselIdx + (dx < 0 ? 1 : -1),
                    );
                  }
                }}
                className="flex items-center gap-2"
              >
                {activeCharacters.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectCarouselIndex(effectiveCarouselIdx - 1)
                    }
                    aria-label="Previous series"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-b-[3px] border-slate-200 border-b-slate-300 bg-white text-slate-600 shadow-2xs transition hover:border-sky-300 hover:text-blue-600 active:translate-y-0.5 active:border-b-0 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-rose-500/60 dark:hover:text-rose-300"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onSelectCarouselIndex(effectiveCarouselIdx)}
                  className={`group flex min-w-0 flex-1 items-center gap-3 rounded-2xl border-2 border-b-4 bg-white p-2.5 text-left transition-all dark:bg-zinc-900 ${
                    isCarouselCharFiltered
                      ? "border-blue-600 shadow-sm dark:border-rose-500"
                      : "border-slate-200/90 border-b-slate-300 hover:border-sky-300 dark:border-zinc-700 dark:border-b-zinc-950 dark:hover:border-rose-500/50"
                  }`}
                >
                  {carouselChar.avatarUrl &&
                  !brokenAvatars[carouselChar.slug] ? (
                    <img
                      key={carouselChar.slug}
                      src={carouselChar.avatarUrl}
                      alt={carouselChar.name}
                      onError={() =>
                        setBrokenAvatars((prev) => ({
                          ...prev,
                          [carouselChar.slug]: true,
                        }))
                      }
                      className="h-14 w-14 shrink-0 rounded-xl bg-slate-100 object-cover shadow-2xs ring-1 ring-slate-200/80 dark:bg-zinc-800 dark:ring-zinc-700"
                    />
                  ) : (
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-sm font-black uppercase ${carouselBadgeCls}`}
                    >
                      {carouselChar.name.slice(0, 2)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-black text-slate-900 dark:text-zinc-100">
                        {carouselChar.name}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                          isCarouselCharFiltered
                            ? "bg-blue-600 text-white dark:bg-rose-600"
                            : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {carouselCount} {carouselCount === 1 ? "Ep" : "Eps"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[9px] font-black uppercase ${carouselBadgeCls}`}
                      >
                        {carouselLevelLabel}
                      </span>
                      {carouselChar.defaultGenre && (
                        <span className="truncate text-[10px] font-semibold text-slate-400 capitalize dark:text-zinc-500">
                          · {carouselChar.defaultGenre}
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] font-bold text-blue-600 dark:text-rose-400">
                      {isCarouselCharFiltered
                        ? "Showing series episodes ↓"
                        : "Tap or swipe to filter series"}
                    </p>
                  </div>
                </button>

                {activeCharacters.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectCarouselIndex(effectiveCarouselIdx + 1)
                    }
                    aria-label="Next series"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-b-[3px] border-slate-200 border-b-slate-300 bg-white text-slate-600 shadow-2xs transition hover:border-sky-300 hover:text-blue-600 active:translate-y-0.5 active:border-b-0 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-rose-500/60 dark:hover:text-rose-300"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              {activeCharacters.length > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-0.5">
                  {activeCharacters.map((char, idx) => {
                    const isCurrent = idx === effectiveCarouselIdx;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => onSelectCarouselIndex(idx)}
                        aria-label={`Select ${char.name}`}
                        className="py-1"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-all ${
                            isCurrent
                              ? isCarouselCharFiltered
                                ? "w-6 bg-blue-600 dark:bg-rose-500"
                                : "w-5 bg-slate-500 dark:bg-zinc-400"
                              : "w-2 bg-slate-300 hover:bg-slate-400 dark:bg-zinc-700 dark:hover:bg-zinc-600"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 2. Episodes in Selected Series */}
        <div className="space-y-2 border-t border-slate-200/70 pt-3.5 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-xs font-black tracking-wider text-slate-800 uppercase dark:text-zinc-100">
              <Film className="h-3.5 w-3.5 text-blue-600 dark:text-rose-400" />
              <span>2. {activeCharObj?.name ?? "All Stories"} Episodes</span>
            </h4>
            <span className="text-[10px] font-bold text-blue-600 dark:text-rose-400">
              Tap to preview
            </span>
          </div>

          {seriesBooks.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white/70 p-4 text-center dark:border-zinc-700 dark:bg-zinc-900/60">
              <p className="text-xs font-black text-slate-700 dark:text-zinc-200">
                {activeCharObj?.name} episodes coming soon!
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                Currently previewing {heroBook.characterName} on the left.
              </p>
            </div>
          ) : (
            <div className="max-h-[215px] space-y-2 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:[&::-webkit-scrollbar-thumb]:bg-zinc-700">
              {seriesBooks.map((ep, idx) => {
                const isCurrentlyPreviewed = heroBook.id === ep.id;
                const epNum = ep.episodeNumber ?? idx + 1;

                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => onSelectBook(ep.id)}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border-2 border-b-4 p-2.5 text-left transition-all duration-150 ${
                      isCurrentlyPreviewed
                        ? "border-emerald-600 bg-emerald-50/70 shadow-2xs dark:border-emerald-500/70 dark:bg-emerald-950/35"
                        : "border-slate-200/80 border-b-slate-300 bg-white hover:border-sky-300 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-900 dark:hover:border-rose-500/50"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 text-[11px] font-black ${
                          isCurrentlyPreviewed
                            ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                            : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
                        }`}
                      >
                        #{epNum}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-black text-slate-900 dark:text-zinc-100">
                          {ep.title}
                        </p>
                        <p className="truncate text-[10px] font-bold text-slate-400 dark:text-zinc-500">
                          {ep.characterName} •{" "}
                          {ep.isCompleted
                            ? "Completed ✓"
                            : ep.currentPage > 0
                              ? `Page ${ep.currentPage}/${ep.totalPages}`
                              : `${ep.totalPages} Pages`}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-black uppercase ${
                        isCurrentlyPreviewed
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {isCurrentlyPreviewed ? "Playing" : "Preview"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-3 text-[11px] font-semibold text-slate-400 dark:border-zinc-800 dark:text-zinc-500">
        <span>Now Previewing:</span>
        <span className="max-w-[180px] truncate font-black text-slate-800 dark:text-zinc-100">
          {heroBook.title}
        </span>
      </div>
    </div>
  );
}