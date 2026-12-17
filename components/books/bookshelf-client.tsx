// components/books/bookshelf-client.tsx
"use client";

import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Play,
  BookOpen,
  Layers,
  RotateCcw,
  Eye,
  Film,
} from "lucide-react";
import type { DbBookCharacter } from "@/lib/actions/get-books";

export interface BookshelfItem {
  id: string;
  slug: string;
  title: string;
  synopsis: string;
  characterId?: string | null;
  characterSlug?: string | null;
  characterName: string;
  characterAvatarUrl: string;
  seriesTitle?: string | null;
  episodeNumber?: number | null;
  levelBand: string;
  genre: string;
  coverUrl: string;
  introVideoUrl: string | null;
  totalPages: number;
  currentPage: number;
  completedCheckpointsCount: number;
  isCompleted: boolean;
  lastReadAt: string | null;
  availableLanguages: string[];
}

const ACCENT_BADGE_MAP: Record<string, string> = {
  emerald: "bg-emerald-100 text-emerald-800",
  violet: "bg-violet-100 text-violet-800",
  amber: "bg-amber-100 text-amber-800",
  sky: "bg-sky-100 text-sky-800",
};

const LEVEL_ORDER = ["zero", "beginner", "intermediate", "advanced"] as const;
type BookLevel = (typeof LEVEL_ORDER)[number];

function normalizeBookLevel(raw?: string | null): BookLevel {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "zero" || val === "a0" || val === "0" || val === "starter") {
    return "zero";
  }
  if (val === "beginner" || val === "easy" || val === "a1") {
    return "beginner";
  }
  if (
    val === "intermediate" ||
    val === "medium" ||
    val === "a2" ||
    val === "b1" ||
    val === "b2"
  ) {
    return "intermediate";
  }
  if (
    val === "advanced" ||
    val === "fluent" ||
    val === "native" ||
    val === "c1" ||
    val === "c2"
  ) {
    return "advanced";
  }
  return "beginner";
}

function matchesCharacter(
  book: BookshelfItem,
  char: DbBookCharacter,
): boolean {
  if (book.characterId && book.characterId === char.id) return true;
  const charSlug = char.slug.toLowerCase();
  if (book.characterSlug && book.characterSlug.toLowerCase() === charSlug) {
    return true;
  }
  const bookSlug = book.slug.toLowerCase();
  if (
    bookSlug.startsWith(charSlug) ||
    bookSlug.startsWith(charSlug.replace(/^the-/, ""))
  ) {
    return true;
  }
  return book.characterName.toLowerCase() === char.name.toLowerCase();
}

export function BookshelfClient({
  books,
  characters = [],
}: {
  books: BookshelfItem[];
  characters?: DbBookCharacter[];
}) {
  const [selectedCharSlug, setSelectedCharSlug] = useState<string>("all");
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [brokenAvatars, setBrokenAvatars] = useState<Record<string, boolean>>(
    {},
  );
  const touchStartXRef = useRef<number | null>(null);

  // If `characters` table is empty, derive character list dynamically from existing books
  const activeCharacters: DbBookCharacter[] = useMemo(() => {
    if (characters.length > 0) return characters;
    const map = new Map<string, DbBookCharacter>();
    for (const b of books) {
      const slug =
        b.characterSlug || b.characterName.toLowerCase().replace(/\s+/g, "-");
      if (!map.has(slug)) {
        map.set(slug, {
          id: b.characterId || slug,
          slug,
          name: b.characterName,
          seriesTitle: b.seriesTitle || null,
          avatarUrl: b.characterAvatarUrl,
          levelBand: b.levelBand,
          defaultGenre: b.genre,
          accentColor: "sky",
        });
      }
    }
    return Array.from(map.values());
  }, [characters, books]);

  const seriesCounts = useMemo(() => {
    const counts: Record<string, number> = { all: books.length };
    for (const char of activeCharacters) {
      counts[char.slug] = books.filter((b) => matchesCharacter(b, char)).length;
    }
    return counts;
  }, [books, activeCharacters]);

  const seriesLevelLabels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const char of activeCharacters) {
      const charBooks = books.filter((b) => matchesCharacter(b, char));
      const unique = Array.from(
        new Set(charBooks.map((b) => normalizeBookLevel(b.levelBand))),
      ).sort((a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b));

      if (unique.length === 1) {
        map[char.slug] = unique[0];
      } else if (unique.length > 1) {
        map[char.slug] = `${unique[0]}–${unique[unique.length - 1]}`;
      } else {
        map[char.slug] = normalizeBookLevel(char.levelBand);
      }
    }
    return map;
  }, [books, activeCharacters]);

  const seriesBooks = useMemo(() => {
    const activeChar = activeCharacters.find(
      (c) => c.slug === selectedCharSlug,
    );
    const list = activeChar
      ? books.filter((b) => matchesCharacter(b, activeChar))
      : books;

    return [...list].sort(
      (a, b) => (a.episodeNumber ?? 999) - (b.episodeNumber ?? 999),
    );
  }, [books, activeCharacters, selectedCharSlug]);

  const heroBook = useMemo(() => {
    const pool = seriesBooks.length > 0 ? seriesBooks : books;
    if (!pool.length) return null;

    if (selectedBookId) {
      const explicit = pool.find((b) => b.id === selectedBookId);
      if (explicit) return explicit;
    }

    const inProgress = pool
      .filter((b) => !b.isCompleted && b.currentPage > 0)
      .sort((a, b) => (b.lastReadAt || "").localeCompare(a.lastReadAt || ""));
    if (inProgress.length > 0) return inProgress[0];

    const recentlyRead = pool
      .filter((b) => b.lastReadAt)
      .sort((a, b) => (b.lastReadAt || "").localeCompare(a.lastReadAt || ""));
    if (recentlyRead.length > 0) return recentlyRead[0];

    return pool[0];
  }, [books, seriesBooks, selectedBookId]);

  // Carousel index: tracks selected character, or aligns with the current heroBook's character when in "all" mode
  const [carouselIdx, setCarouselIdx] = useState<number>(() => {
    if (!activeCharacters.length || !heroBook) return 0;
    const idx = activeCharacters.findIndex((c) => matchesCharacter(heroBook, c));
    return idx >= 0 ? idx : 0;
  });

  const effectiveCarouselIdx = useMemo(() => {
    if (!activeCharacters.length) return 0;
    if (selectedCharSlug !== "all") {
      const idx = activeCharacters.findIndex(
        (c) => c.slug === selectedCharSlug,
      );
      if (idx >= 0) return idx;
    }
    return Math.min(carouselIdx, activeCharacters.length - 1);
  }, [activeCharacters, selectedCharSlug, carouselIdx]);

  const selectCarouselIndex = (nextIdx: number) => {
    if (!activeCharacters.length) return;
    const wrapped =
      (nextIdx + activeCharacters.length) % activeCharacters.length;
    setCarouselIdx(wrapped);
    setSelectedCharSlug(activeCharacters[wrapped].slug);
    setSelectedBookId(null);
  };

  const filteredBooks = useMemo(() => {
    return seriesBooks.filter((book) => {
      if (
        selectedLevel !== "all" &&
        normalizeBookLevel(book.levelBand) !== selectedLevel
      ) {
        return false;
      }
      if (selectedStatus === "completed" && !book.isCompleted) return false;
      if (
        selectedStatus === "in-progress" &&
        (book.isCompleted || book.completedCheckpointsCount === 0)
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          book.title.toLowerCase().includes(q) ||
          book.synopsis.toLowerCase().includes(q) ||
          book.characterName.toLowerCase().includes(q) ||
          book.genre.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [seriesBooks, selectedLevel, selectedStatus, searchQuery]);

  if (!books.length) {
    return (
      <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white p-12 text-center shadow-xs">
          <BookOpen className="h-10 w-10 text-sky-500" />
          <h3 className="text-lg font-extrabold text-slate-800">
            Your bookshelf is empty
          </h3>
          <p className="max-w-sm text-xs text-slate-500">
            Once your SpoonBook generator finishes baking stories, they will
            appear right here.
          </p>
        </div>
      </div>
    );
  }

  const heroPct =
    heroBook && heroBook.totalPages > 0
      ? Math.min(
          100,
          Math.round(
            (heroBook.completedCheckpointsCount / heroBook.totalPages) * 100,
          ),
        )
      : 0;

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

  const heroEpisodeNum =
    heroBook?.episodeNumber ??
    (heroBook
      ? Math.max(1, seriesBooks.findIndex((b) => b.id === heroBook.id) + 1)
      : 1);

  const heroStatusLabel =
    heroBook && selectedBookId === heroBook.id
      ? `Selected • Ep. ${heroEpisodeNum}`
      : heroBook && !heroBook.isCompleted && heroBook.currentPage > 0
        ? `Continue • Page ${heroBook.currentPage}`
        : heroBook?.lastReadAt
          ? "Last Read Story"
          : `Featured • Ep. ${heroEpisodeNum}`;

  return (
    <div className="relative z-20 mx-auto -mt-6 max-w-7xl space-y-6 px-3.5 sm:space-y-8 sm:px-6 lg:px-8">
      {heroBook && (
        <div className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-xl sm:rounded-[2.25rem]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT (7 COLS): Clean unobstructed 5s video clip on mobile; widescreen cinema hero on lg+ */}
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
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-slate-950 to-transparent lg:inset-0 lg:h-auto lg:from-black/95 lg:via-black/50 lg:to-black/25" />
              </div>

              {/* Desktop Top Row */}
              <div className="relative z-10 hidden flex-wrap items-center justify-between gap-2 lg:flex">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1 text-[11px] font-black tracking-wide text-slate-900 uppercase shadow-md backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  {heroStatusLabel}
                </span>

                <div className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/75 py-1 pr-3 pl-1 text-white backdrop-blur-md">
                  <img
                    src={heroBook.characterAvatarUrl}
                    alt={heroBook.characterName}
                    className="h-6 w-6 rounded-full bg-slate-800 object-cover ring-2 ring-emerald-400"
                  />
                  <span className="text-xs font-extrabold">
                    Starring {heroBook.characterName}
                  </span>
                </div>
              </div>

              {/* Story Details Panel */}
              <div className="relative z-10 space-y-3.5 px-4 pt-3 pb-5 text-white sm:px-6 sm:pb-6 lg:space-y-4 lg:p-0 lg:pt-16">
                {/* Mobile-only compact status + character line */}
                <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-amber-300 uppercase">
                    <Sparkles className="h-3 w-3" />
                    {heroStatusLabel}
                  </span>

                  <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 py-0.5 pr-2.5 pl-1">
                    <img
                      src={heroBook.characterAvatarUrl}
                      alt={heroBook.characterName}
                      className="h-5 w-5 rounded-full bg-slate-800 object-cover ring-1 ring-emerald-400"
                    />
                    <span className="text-[11px] font-extrabold text-white">
                      {heroBook.characterName}
                    </span>
                  </div>
                </div>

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
                      {heroBook.completedCheckpointsCount} of{" "}
                      {heroBook.totalPages} Checkpoints Solved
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

            {/* RIGHT (5 COLS): Swipeable 1-Series Carousel + Episode Picker */}
            <div className="flex flex-col justify-between border-t border-slate-100 bg-slate-50/70 p-4 sm:p-6 lg:col-span-5 lg:border-t-0 lg:border-l">
              <div className="space-y-4">
                {/* 1. SWIPEABLE SINGLE-SERIES CAROUSEL */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-xs font-black tracking-wider text-slate-800 uppercase">
                        1. Character Series
                      </h3>
                      {activeCharacters.length > 0 && (
                        <span className="text-[10px] font-bold text-slate-400">
                          {effectiveCarouselIdx + 1}/{activeCharacters.length}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCharSlug("all");
                        setSelectedBookId(null);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black transition ${
                        selectedCharSlug === "all"
                          ? "bg-blue-600 text-white shadow-2xs"
                          : "bg-slate-200/80 text-slate-700 hover:bg-slate-300/80"
                      }`}
                    >
                      <Layers className="h-3 w-3" />
                      <span>All Stories ({books.length})</span>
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
                            e.changedTouches[0].clientX -
                            touchStartXRef.current;
                          touchStartXRef.current = null;
                          if (Math.abs(dx) > 36) {
                            selectCarouselIndex(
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
                              selectCarouselIndex(effectiveCarouselIdx - 1)
                            }
                            aria-label="Previous series"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-b-[3px] border-slate-200 border-b-slate-300 bg-white text-slate-600 shadow-2xs transition hover:border-sky-300 hover:text-blue-600 active:translate-y-0.5 active:border-b-0"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            selectCarouselIndex(effectiveCarouselIdx)
                          }
                          className={`group flex min-w-0 flex-1 items-center gap-3 rounded-2xl border-2 border-b-4 bg-white p-2.5 text-left transition-all ${
                            isCarouselCharFiltered
                              ? "border-blue-600 shadow-sm"
                              : "border-slate-200/90 border-b-slate-300 hover:border-sky-300"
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
                              className="h-14 w-14 shrink-0 rounded-xl bg-slate-100 object-cover shadow-2xs ring-1 ring-slate-200/80"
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
                              <p className="truncate text-sm font-black text-slate-900">
                                {carouselChar.name}
                              </p>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                                  isCarouselCharFiltered
                                    ? "bg-blue-600 text-white"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {carouselCount}{" "}
                                {carouselCount === 1 ? "Ep" : "Eps"}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[9px] font-black uppercase ${carouselBadgeCls}`}
                              >
                                {carouselLevelLabel}
                              </span>
                              {carouselChar.defaultGenre && (
                                <span className="truncate text-[10px] font-semibold text-slate-400 capitalize">
                                  · {carouselChar.defaultGenre}
                                </span>
                              )}
                            </div>

                            <p className="text-[10px] font-bold text-blue-600">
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
                              selectCarouselIndex(effectiveCarouselIdx + 1)
                            }
                            aria-label="Next series"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-b-[3px] border-slate-200 border-b-slate-300 bg-white text-slate-600 shadow-2xs transition hover:border-sky-300 hover:text-blue-600 active:translate-y-0.5 active:border-b-0"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {/* Carousel Dots */}
                      {activeCharacters.length > 1 && (
                        <div className="flex items-center justify-center gap-1.5 pt-0.5">
                          {activeCharacters.map((char, idx) => {
                            const isCurrent = idx === effectiveCarouselIdx;
                            return (
                              <button
                                key={char.id}
                                type="button"
                                onClick={() => selectCarouselIndex(idx)}
                                aria-label={`Select ${char.name}`}
                                className="py-1"
                              >
                                <span
                                  className={`block h-1.5 rounded-full transition-all ${
                                    isCurrent
                                      ? isCarouselCharFiltered
                                        ? "w-6 bg-blue-600"
                                        : "w-5 bg-slate-500"
                                      : "w-2 bg-slate-300 hover:bg-slate-400"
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
                <div className="space-y-2 border-t border-slate-200/70 pt-3.5">
                  <div className="flex items-center justify-between">
                    <h4 className="flex items-center gap-1.5 text-xs font-black tracking-wider text-slate-800 uppercase">
                      <Film className="h-3.5 w-3.5 text-blue-600" />
                      <span>
                        2. {activeCharObj?.name ?? "All Stories"} Episodes
                      </span>
                    </h4>
                    <span className="text-[10px] font-bold text-blue-600">
                      Tap to preview
                    </span>
                  </div>

                  {seriesBooks.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white/70 p-4 text-center">
                      <p className="text-xs font-black text-slate-700">
                        {activeCharObj?.name} episodes coming soon!
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                        Currently previewing {heroBook.characterName} on the
                        left.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-[215px] space-y-2 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200">
                      {seriesBooks.map((ep, idx) => {
                        const isCurrentlyPreviewed = heroBook.id === ep.id;
                        const epNum = ep.episodeNumber ?? idx + 1;

                        return (
                          <button
                            key={ep.id}
                            type="button"
                            onClick={() => setSelectedBookId(ep.id)}
                            className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border-2 border-b-4 p-2.5 text-left transition-all duration-150 ${
                              isCurrentlyPreviewed
                                ? "border-emerald-600 bg-emerald-50/70 shadow-2xs"
                                : "border-slate-200/80 border-b-slate-300 bg-white hover:border-sky-300"
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                              <div
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 text-[11px] font-black ${
                                  isCurrentlyPreviewed
                                    ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                                    : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                                }`}
                              >
                                #{epNum}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-black text-slate-900">
                                  {ep.title}
                                </p>
                                <p className="truncate text-[10px] font-bold text-slate-400">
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
                                  : "bg-slate-100 text-slate-600"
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

              <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-3 text-[11px] font-semibold text-slate-400">
                <span>Now Previewing:</span>
                <span className="max-w-[180px] truncate font-black text-slate-800">
                  {heroBook.title}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. INTERACTIVE STORY CATALOG TABLE & FILTERS */}
      <section className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-sm sm:rounded-[2.25rem]">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stories, characters, or genres..."
              className="w-full rounded-full bg-slate-100/90 py-2 pr-4 pl-10 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center rounded-full bg-slate-100 p-1">
              {(["all", ...LEVEL_ORDER] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold capitalize transition ${
                    selectedLevel === lvl
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {lvl === "all" ? "All Levels" : lvl}
                </button>
              ))}
            </div>

            <div className="flex items-center rounded-full bg-slate-100 p-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "in-progress", label: "In Progress" },
                  { id: "completed", label: "Completed" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStatus(st.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                    selectedStatus === st.id
                      ? "bg-white text-sky-700 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-bold text-slate-700">
              No stories match your current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCharSlug("all");
                setSelectedBookId(null);
                setSelectedLevel("all");
                setSelectedStatus("all");
                setSearchQuery("");
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-4 py-1.5 text-xs font-extrabold text-sky-700 hover:bg-sky-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredBooks.map((book) => {
              const pct =
                book.totalPages > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (book.completedCheckpointsCount / book.totalPages) *
                          100,
                      ),
                    )
                  : 0;
              const isPreviewed = heroBook?.id === book.id;

              return (
                <div
                  key={book.id}
                  className={`group flex flex-col gap-4 p-4 transition sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
                    isPreviewed ? "bg-sky-50/50" : "hover:bg-slate-50/80"
                  }`}
                >
                  <div
                    onClick={() => setSelectedBookId(book.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-4"
                  >
                    <div className="relative aspect-[16/10] w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-b-4 border-slate-200 bg-slate-200 shadow-2xs sm:w-36">
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      {book.isCompleted && (
                        <div className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-xs">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-0.5 pr-2.5 pl-1 text-[10px] font-bold text-slate-700">
                          <img
                            src={book.characterAvatarUrl}
                            alt={book.characterName}
                            className="h-4 w-4 rounded-full object-cover"
                          />
                          {book.characterName}
                        </span>

                        {book.episodeNumber && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700 uppercase">
                            Ep. {book.episodeNumber}
                          </span>
                        )}

                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-700 uppercase">
                          {normalizeBookLevel(book.levelBand)}
                        </span>

                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500 capitalize">
                          {book.genre}
                        </span>
                      </div>

                      <h4 className="truncate text-base font-black text-slate-900 transition-colors group-hover:text-sky-600">
                        {book.title}
                      </h4>

                      <p className="line-clamp-1 text-xs text-slate-500">
                        {book.synopsis}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <div className="w-28 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span>
                          {book.completedCheckpointsCount}/{book.totalPages}
                        </span>
                        <span
                          className={
                            book.isCompleted
                              ? "font-extrabold text-emerald-600"
                              : ""
                          }
                        >
                          {book.isCompleted
                            ? "Completed"
                            : pct > 0
                              ? `${pct}%`
                              : `${book.totalPages} Pages`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${
                            book.isCompleted
                              ? "bg-emerald-500"
                              : "bg-gradient-to-r from-sky-500 to-emerald-400"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedBookId(book.id)}
                      className={`hidden sm:inline-flex items-center gap-1 rounded-xl border-2 border-b-[3px] px-3 py-1.5 text-xs font-black transition ${
                        isPreviewed
                          ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-600 hover:border-sky-300"
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{isPreviewed ? "Previewing" : "Preview"}</span>
                    </button>

                    <Link
                      href={`/books/${book.slug}`}
                      className={`inline-flex items-center gap-1.5 rounded-xl border-b-[3px] px-4 py-2 text-xs font-black text-white shadow-2xs transition hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 ${
                        book.isCompleted
                          ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600"
                          : book.currentPage > 0
                            ? "border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                            : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600"
                      }`}
                    >
                      <span>
                        {book.isCompleted
                          ? "Re-read"
                          : book.currentPage > 0
                            ? "Resume"
                            : "Read"}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}