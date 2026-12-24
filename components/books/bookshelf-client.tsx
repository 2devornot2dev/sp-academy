// components/books/bookshelf-client.tsx
"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Heart,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import type { DbBookCharacter } from "@/lib/actions/get-books";
import {
  LEVEL_ORDER,
  matchesCharacter,
  normalizeBookLevel,
  type BookshelfItem,
} from "./shelf/bookshelf-utils";
import { BookshelfHeroPreview } from "./shelf/bookshelf-hero-preview";
import { BookshelfSeriesPanel } from "./shelf/bookshelf-series-panel";
import {
  getBookPairOptions,
  type BookPairMode,
} from "@/lib/books/reading-pair";

export type { BookshelfItem } from "./shelf/bookshelf-utils";

const FAVORITES_STORAGE_KEY = "spoon:book-favorites:v1";
const PAIR_MODE_STORAGE_KEY = "spoon:book-pair-mode:v1";

function pickDefaultBook(pool: BookshelfItem[]): BookshelfItem | null {
  if (!pool.length) return null;

  const inProgress = pool
    .filter((b) => !b.isCompleted && b.currentPage > 0)
    .sort((a, b) => (b.lastReadAt || "").localeCompare(a.lastReadAt || ""));
  if (inProgress.length > 0) return inProgress[0];

  const recentlyRead = pool
    .filter((b) => b.lastReadAt)
    .sort((a, b) => (b.lastReadAt || "").localeCompare(a.lastReadAt || ""));
  if (recentlyRead.length > 0) return recentlyRead[0];

  return pool[0];
}

export function BookshelfClient({
  books,
  characters = [],
  nativeLang = "en-US",
  targetLang = "fr-FR",
}: {
  books: BookshelfItem[];
  characters?: DbBookCharacter[];
  nativeLang?: string;
  targetLang?: string;
}) {
  const [pairMode, setPairMode] = useState<BookPairMode>("target-native");
  // Favorites (hydrated client-side from localStorage to avoid SSR mismatch)
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [showDesktopFavorites, setShowDesktopFavorites] =
    useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setFavoriteIds(
          parsed.filter((id): id is string => typeof id === "string"),
        );
      }
    } catch {
      // Ignore storage errors (private mode / quota)
    }
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PAIR_MODE_STORAGE_KEY);
      if (
        saved === "target-native" ||
        saved === "native-target" ||
        saved === "native-native"
      ) {
        setPairMode(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleChangePairMode = (next: BookPairMode) => {
    setPairMode(next);
    try {
      window.localStorage.setItem(PAIR_MODE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const favoriteIdSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const favoriteBooks = useMemo(
    () => books.filter((b) => favoriteIdSet.has(b.id)),
    [books, favoriteIdSet],
  );

  // Desktop state
  const [selectedCharSlug, setSelectedCharSlug] = useState<string>("all");
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);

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

  const desktopStats = useMemo(() => {
    const totalBooks = books.length;
    const completedBooks = books.filter((b) => b.isCompleted).length;
    const totalCheckpoints = books.reduce((sum, b) => sum + b.totalPages, 0);
    const solvedCheckpoints = books.reduce(
      (sum, b) => sum + b.completedCheckpointsCount,
      0,
    );
    const completedSeriesSlugs = new Set<string>();
    for (const char of activeCharacters) {
      const charBooks = books.filter((b) => matchesCharacter(b, char));
      if (charBooks.length > 0 && charBooks.every((b) => b.isCompleted)) {
        completedSeriesSlugs.add(char.slug);
      }
    }
    const completionPct =
      totalBooks > 0 ? Math.round((completedBooks / totalBooks) * 100) : 0;

    return {
      totalBooks,
      completedBooks,
      totalCheckpoints,
      solvedCheckpoints,
      completedSeriesCount: completedSeriesSlugs.size,
      completedSeriesSlugs,
      totalSeries: activeCharacters.length,
      completionPct,
    };
  }, [books, activeCharacters]);

  const nextUnreadBook = useMemo(() => {
    const inProgress = books
      .filter((b) => !b.isCompleted && b.currentPage > 0)
      .sort((a, b) => (b.lastReadAt || "").localeCompare(a.lastReadAt || ""));
    if (inProgress.length > 0) return inProgress[0];
    return books.find((b) => !b.isCompleted) ?? null;
  }, [books]);

  // Mobile state: bottom bar switches between "characters" | "episodes" | "favorites"
  const [mobileBarMode, setMobileBarMode] = useState<
    "characters" | "episodes" | "favorites"
  >("characters");
  const [mobileCharSlug, setMobileCharSlug] = useState<string>(() => {
    const defaultBook = pickDefaultBook(books);
    if (defaultBook) {
      const matched = activeCharacters.find((c) =>
        matchesCharacter(defaultBook, c),
      );
      if (matched) return matched.slug;
    }
    return activeCharacters[0]?.slug ?? "";
  });
  const [mobileBookId, setMobileBookId] = useState<string | null>(null);

  const toggleFavorite = (bookId: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(bookId);
      const next = exists
        ? prev.filter((id) => id !== bookId)
        : [bookId, ...prev];

      try {
        window.localStorage.setItem(
          FAVORITES_STORAGE_KEY,
          JSON.stringify(next),
        );
      } catch {
        // Ignore storage errors
      }

      if (exists && !books.some((b) => next.includes(b.id))) {
        setShowDesktopFavorites(false);
        setMobileBarMode((mode) =>
          mode === "favorites" ? "characters" : mode,
        );
      }

      return next;
    });
  };

  const activeMobileChar = useMemo(
    () =>
      activeCharacters.find((c) => c.slug === mobileCharSlug) ??
      activeCharacters[0] ??
      null,
    [activeCharacters, mobileCharSlug],
  );

  const mobileSeriesBooks = useMemo(() => {
    const list = activeMobileChar
      ? books.filter((b) => matchesCharacter(b, activeMobileChar))
      : books;
    return [...list].sort(
      (a, b) => (a.episodeNumber ?? 999) - (b.episodeNumber ?? 999),
    );
  }, [books, activeMobileChar]);

  const mobileBook = useMemo(() => {
    const pool =
      mobileBarMode === "favorites" && favoriteBooks.length > 0
        ? favoriteBooks
        : mobileSeriesBooks.length > 0
          ? mobileSeriesBooks
          : books;

    if (mobileBookId) {
      const explicit = pool.find((b) => b.id === mobileBookId);
      if (explicit) return explicit;
    }
    return pickDefaultBook(pool);
  }, [books, mobileBarMode, favoriteBooks, mobileSeriesBooks, mobileBookId]);

  const mobileBookIdx = useMemo(() => {
    if (!mobileBook) return 0;
    const pool =
      mobileBarMode === "favorites" && favoriteBooks.length > 0
        ? favoriteBooks
        : mobileSeriesBooks;
    const idx = pool.findIndex((b) => b.id === mobileBook.id);
    return idx >= 0 ? idx : 0;
  }, [mobileBarMode, favoriteBooks, mobileSeriesBooks, mobileBook]);

  // Desktop memos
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

    return pickDefaultBook(pool);
  }, [books, seriesBooks, selectedBookId]);

  const [carouselIdx, setCarouselIdx] = useState<number>(() => {
    if (!activeCharacters.length || !heroBook) return 0;
    const idx = activeCharacters.findIndex((c) =>
      matchesCharacter(heroBook, c),
    );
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
    setShowDesktopFavorites(false);
  };

  const jumpToBookOnDesktop = (book: BookshelfItem) => {
    const idx = activeCharacters.findIndex((c) => matchesCharacter(book, c));
    if (idx >= 0) {
      setCarouselIdx(idx);
      setSelectedCharSlug(activeCharacters[idx].slug);
    } else {
      setSelectedCharSlug("all");
    }
    setSelectedBookId(book.id);
  };

  if (!books.length) {
    return (
      <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white p-12 text-center shadow-xs dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
          <BookOpen className="h-10 w-10 text-sky-500" />
          <h3 className="text-lg font-extrabold text-slate-800 dark:text-zinc-100">
            Your bookshelf is empty
          </h3>
          <p className="max-w-sm text-xs text-slate-500 dark:text-zinc-400">
            Once your SpoonBook generator finishes baking stories, they will
            appear right here.
          </p>
        </div>
      </div>
    );
  }

  // Mobile derived values
  const mobilePct =
    mobileBook && mobileBook.totalPages > 0
      ? Math.min(
          100,
          Math.round(
            (mobileBook.completedCheckpointsCount / mobileBook.totalPages) *
              100,
          ),
        )
      : 0;

  const mobileEpisodeNum =
    mobileBook?.episodeNumber ?? (mobileBook ? mobileBookIdx + 1 : 1);

  const mobileStatusLabel =
    mobileBook && mobileBarMode === "favorites"
      ? `Favorite • Ep. ${mobileEpisodeNum}`
      : mobileBook && mobileBookId === mobileBook.id
        ? `Selected • Ep. ${mobileEpisodeNum}`
        : mobileBook && !mobileBook.isCompleted && mobileBook.currentPage > 0
          ? `Continue • Page ${mobileBook.currentPage}`
          : mobileBook?.lastReadAt
            ? "Last Read Story"
            : `Ep. ${mobileEpisodeNum} of ${mobileSeriesBooks.length}`;

  // Desktop derived values
  const heroPct =
    heroBook && heroBook.totalPages > 0
      ? Math.min(
          100,
          Math.round(
            (heroBook.completedCheckpointsCount / heroBook.totalPages) * 100,
          ),
        )
      : 0;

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

  const effectiveShowDesktopFavorites =
    showDesktopFavorites && favoriteBooks.length > 0;

  const canSwitchPair =
    nativeLang !== targetLang &&
    books.some((b) => b.availableLanguages.includes(nativeLang));

  const pairOptions = canSwitchPair
    ? getBookPairOptions(targetLang, nativeLang)
    : [];

  return (
    <div className="relative z-20 mx-auto -mt-6 max-w-7xl px-3.5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:px-6 lg:space-y-5 lg:px-8 lg:pb-6">
      {/* MOBILE: Clean single Hero card + light-mode stateful bottom bar */}
      {mobileBook && (
        <div className="lg:hidden">
          <div className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-xl dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
            <BookshelfHeroPreview
              heroBook={mobileBook}
              heroEpisodeNum={mobileEpisodeNum}
              heroStatusLabel={mobileStatusLabel}
              heroPct={mobilePct}
              isFavorite={favoriteIdSet.has(mobileBook.id)}
              onToggleFavorite={() => toggleFavorite(mobileBook.id)}
              nativeLang={nativeLang}
              targetLang={targetLang}
              pairMode={pairMode}
              onChangePairMode={handleChangePairMode}
            />
          </div>

          <nav
            aria-label={
              mobileBarMode === "characters"
                ? "Select character series"
                : mobileBarMode === "favorites"
                  ? "Favorite books"
                  : `${activeMobileChar?.name ?? "Series"} episodes`
            }
            className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-lg lg:hidden dark:border-zinc-800 dark:bg-zinc-950/95"
          >
            {mobileBarMode === "characters" ? (
              <div className="flex min-h-[58px] items-center gap-3 overflow-x-auto pr-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {favoriteBooks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileBookId(favoriteBooks[0].id);
                      setMobileBarMode("favorites");
                    }}
                    className="flex w-13 shrink-0 flex-col items-center gap-0.5 transition active:scale-95"
                  >
                    <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-500 ring-2 ring-rose-200">
                      <Heart className="h-4.5 w-4.5 fill-rose-500" />
                      <span className="absolute -right-1 -bottom-0.5 rounded-full bg-rose-500 px-1 py-px text-[8px] leading-none font-black text-white ring-2 ring-white">
                        {favoriteBooks.length}
                      </span>
                    </span>
                    <span className="w-full truncate text-center text-[10px] leading-tight font-extrabold text-rose-600">
                      Saved
                    </span>
                  </button>
                )}

                {activeCharacters.map((char) => {
                  const isSelected = activeMobileChar?.slug === char.slug;
                  return (
                    <button
                      key={char.slug}
                      type="button"
                      onClick={() => {
                        setMobileCharSlug(char.slug);
                        setMobileBookId(null);
                        setMobileBarMode("episodes");
                      }}
                      className="flex w-13 shrink-0 flex-col items-center gap-0.5 transition active:scale-95"
                    >
                      <span
                        className={`relative h-10 w-10 rounded-full p-0.5 transition ${
                          isSelected
                            ? "bg-gradient-to-tr from-emerald-400 to-teal-400 shadow-[0_2px_10px_rgba(16,185,129,0.35)]"
                            : "bg-slate-200"
                        }`}
                      >
                        <img
                          src={char.avatarUrl}
                          alt={char.name}
                          className="h-full w-full rounded-full object-cover ring-2 ring-white"
                        />
                        <span
                          className={`absolute -right-1 -bottom-0.5 rounded-full px-1 py-px text-[8px] leading-none font-black text-white ring-2 ring-white ${
                            isSelected ? "bg-emerald-500" : "bg-slate-800"
                          }`}
                        >
                          {seriesCounts[char.slug] ?? 0}
                        </span>
                      </span>
                      <span
                        className={`w-full truncate text-center text-[10px] leading-tight font-extrabold ${
                          isSelected ? "text-emerald-700" : "text-slate-600"
                        }`}
                      >
                        {char.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : mobileBarMode === "favorites" ? (
              <div className="flex min-h-[58px] items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileBarMode("characters")}
                  aria-label="Back to characters"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 border-b-[3px] border-b-slate-300 bg-slate-100 text-slate-700 transition hover:bg-slate-200 active:translate-y-0.5 active:border-b"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-500 ring-2 ring-rose-300">
                  <Heart className="h-5 w-5 fill-rose-500" />
                </span>

                <span className="h-7 w-px shrink-0 bg-slate-200" />

                <div className="flex flex-1 items-center gap-2 overflow-x-auto pr-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {favoriteBooks.map((book) => {
                    const isActive = book.id === mobileBook.id;
                    return (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => setMobileBookId(book.id)}
                        className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-2xl px-2 pr-3.5 text-xs font-black whitespace-nowrap transition active:translate-y-0.5 active:border-b-0 ${
                          isActive
                            ? "border-b-[3px] border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_4px_14px_rgba(16,185,129,0.35)]"
                            : "border border-slate-200 border-b-[3px] border-b-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        <img
                          src={book.characterAvatarUrl}
                          alt={book.characterName}
                          className="h-7 w-7 rounded-full object-cover ring-1 ring-white/70"
                        />
                        <span>
                          {book.episodeNumber
                            ? `Ep. ${book.episodeNumber}`
                            : book.characterName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex min-h-[58px] items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileBarMode("characters")}
                  aria-label="Back to characters"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 border-b-[3px] border-b-slate-300 bg-slate-100 text-slate-700 transition hover:bg-slate-200 active:translate-y-0.5 active:border-b"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                {activeMobileChar && (
                  <button
                    type="button"
                    onClick={() => setMobileBarMode("characters")}
                    aria-label={`Change series from ${activeMobileChar.name}`}
                    className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-white p-0.5 ring-2 ring-emerald-500/80 transition active:scale-95"
                  >
                    <img
                      src={activeMobileChar.avatarUrl}
                      alt={activeMobileChar.name}
                      className="h-full w-full rounded-full object-cover"
                    />
                  </button>
                )}

                <span className="h-7 w-px shrink-0 bg-slate-200" />

                <div className="flex flex-1 items-center gap-2 overflow-x-auto pr-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {mobileSeriesBooks.map((book, idx) => {
                    const isActive = book.id === mobileBook.id;
                    const epNum = book.episodeNumber ?? idx + 1;
                    return (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => setMobileBookId(book.id)}
                        className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-2xl px-4 text-xs font-black whitespace-nowrap transition active:translate-y-0.5 active:border-b-0 ${
                          isActive
                            ? "border-b-[3px] border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_4px_14px_rgba(16,185,129,0.35)]"
                            : "border border-slate-200 border-b-[3px] border-b-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        <span>Ep. {epNum}</span>
                        {book.isCompleted && (
                          <Check
                            className={`h-3.5 w-3.5 stroke-[3] ${
                              isActive ? "text-white" : "text-emerald-600"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </nav>
        </div>
      )}

      {/* DESKTOP: No-scroll 2-column Hero + Series panel + slim Stats, Favorites/Avatars & Pair mode */}
      <div className="hidden lg:block lg:space-y-5">
        {heroBook && (
          <div className="overflow-hidden rounded-[2.25rem] border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-xl dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
            <div className="grid grid-cols-12">
              <BookshelfHeroPreview
                heroBook={heroBook}
                heroEpisodeNum={heroEpisodeNum}
                heroStatusLabel={heroStatusLabel}
                heroPct={heroPct}
                isFavorite={favoriteIdSet.has(heroBook.id)}
                onToggleFavorite={() => toggleFavorite(heroBook.id)}
                nativeLang={nativeLang}
                targetLang={targetLang}
                pairMode={pairMode}
                onChangePairMode={handleChangePairMode}
              />

              <BookshelfSeriesPanel
                totalBooksCount={books.length}
                activeCharacters={activeCharacters}
                selectedCharSlug={selectedCharSlug}
                effectiveCarouselIdx={effectiveCarouselIdx}
                seriesCounts={seriesCounts}
                seriesLevelLabels={seriesLevelLabels}
                seriesBooks={seriesBooks}
                heroBook={heroBook}
                onSelectAllStories={() => {
                  setSelectedCharSlug("all");
                  setSelectedBookId(null);
                  setShowDesktopFavorites(false);
                }}
                onSelectCarouselIndex={selectCarouselIndex}
                onSelectBook={setSelectedBookId}
              />
            </div>
          </div>
        )}

        {/* Slim horizontal Stats + Favorites Toggle / Quick Character Switcher + Language Pair */}
        <div className="flex items-center justify-between gap-4 rounded-3xl border-2 border-b-[4px] border-slate-200/90 border-b-slate-300 bg-white px-5 py-3 shadow-md xl:gap-6 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
          {/* Stats cluster */}
          <div className="flex shrink-0 items-center gap-4 xl:gap-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <BookOpen className="h-4 w-4" />
              </span>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-sm font-black text-slate-900 dark:text-zinc-100">
                    {desktopStats.completedBooks}/{desktopStats.totalBooks}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400 dark:text-zinc-500">
                    {desktopStats.completionPct}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 xl:w-24 dark:bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-500 transition-all duration-500"
                    style={{ width: `${desktopStats.completionPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-500/15 dark:text-amber-400">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm leading-tight font-black text-slate-900 dark:text-zinc-100">
                  {desktopStats.solvedCheckpoints}/
                  {desktopStats.totalCheckpoints}
                </p>
                <p className="text-[10px] font-bold tracking-wide text-slate-500 uppercase dark:text-zinc-400">
                  Checkpoints
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
                <Trophy className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm leading-tight font-black text-slate-900 dark:text-zinc-100">
                  {desktopStats.completedSeriesCount}/{desktopStats.totalSeries}
                </p>
                <p className="text-[10px] font-bold tracking-wide text-slate-500 uppercase dark:text-zinc-400">
                  Series Done
                </p>
              </div>
            </div>
          </div>

          <span className="h-9 w-px shrink-0 bg-slate-200 dark:bg-zinc-800" />

          {/* Favorites toggle + Avatar Strip (or saved book covers when toggled) + Pair mode */}
          <div className="flex min-w-0 flex-1 items-center justify-between gap-2.5">
            <button
              type="button"
              disabled={favoriteBooks.length === 0}
              title={
                favoriteBooks.length === 0
                  ? "Tap the heart on any book to save it"
                  : effectiveShowDesktopFavorites
                    ? "Show character series"
                    : "Show favorite books"
              }
              onClick={() => {
                const next = !showDesktopFavorites;
                setShowDesktopFavorites(next);
                if (next && favoriteBooks[0]) {
                  jumpToBookOnDesktop(favoriteBooks[0]);
                }
              }}
              className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-black transition ${
                effectiveShowDesktopFavorites
                  ? "border-rose-300 bg-rose-500 text-white shadow-sm dark:border-rose-500"
                  : favoriteBooks.length > 0
                    ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                    : "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-600"
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  favoriteBooks.length > 0 ? "fill-current" : ""
                }`}
              />
              <span>{favoriteBooks.length}</span>
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5 pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {effectiveShowDesktopFavorites
                ? favoriteBooks.map((book) => {
                    const isActive = heroBook?.id === book.id;
                    return (
                      <button
                        key={book.id}
                        type="button"
                        title={book.title}
                        onClick={() => jumpToBookOnDesktop(book)}
                        className={`group flex h-10 shrink-0 items-center gap-2 rounded-full border pr-3 pl-1 text-xs font-extrabold transition ${
                          isActive
                            ? "border-emerald-400 bg-emerald-50 text-emerald-800 shadow-sm dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-sky-500/50 dark:hover:bg-zinc-700"
                        }`}
                      >
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          className="h-8 w-8 rounded-full object-cover ring-1 ring-white dark:ring-zinc-900"
                        />
                        <span className="max-w-[120px] truncate">
                          {book.title}
                        </span>
                      </button>
                    );
                  })
                : activeCharacters.map((char, idx) => {
                    const isSelected = selectedCharSlug === char.slug;
                    const isSeriesDone = desktopStats.completedSeriesSlugs.has(
                      char.slug,
                    );
                    return (
                      <button
                        key={char.slug}
                        type="button"
                        title={`${char.name} • ${seriesCounts[char.slug] ?? 0} eps`}
                        onClick={() => selectCarouselIndex(idx)}
                        className="group relative shrink-0 transition hover:-translate-y-0.5 active:scale-95"
                      >
                        <span
                          className={`block h-10 w-10 rounded-full p-0.5 transition ${
                            isSelected
                              ? "bg-gradient-to-tr from-emerald-400 to-teal-400 shadow-[0_2px_10px_rgba(16,185,129,0.4)]"
                              : "bg-slate-200 group-hover:bg-sky-300 dark:bg-zinc-700 dark:group-hover:bg-rose-500/60"
                          }`}
                        >
                          <img
                            src={char.avatarUrl}
                            alt={char.name}
                            className="h-full w-full rounded-full object-cover ring-2 ring-white dark:ring-zinc-900"
                          />
                        </span>
                        {isSeriesDone && (
                          <span className="absolute -right-0.5 -bottom-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-slate-950 ring-2 ring-white dark:ring-zinc-900">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
            </div>

            {canSwitchPair && (
              <div className="inline-flex h-10 shrink-0 items-center gap-0.5 rounded-full border border-slate-200 bg-slate-100 p-1 dark:border-zinc-800 dark:bg-zinc-950">
                {pairOptions.map((opt) => (
                  <button
                    key={opt.mode}
                    type="button"
                    title={opt.title}
                    onClick={() => handleChangePairMode(opt.mode)}
                    className={`h-8 rounded-full px-2.5 text-[10px] font-black whitespace-nowrap transition ${
                      pairMode === opt.mode
                        ? "bg-slate-900 text-white shadow-xs dark:bg-rose-600 dark:text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {effectiveShowDesktopFavorites ? (
              <button
                type="button"
                onClick={() => setShowDesktopFavorites(false)}
                aria-label="Close favorites"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            ) : nextUnreadBook ? (
              <button
                type="button"
                onClick={() => jumpToBookOnDesktop(nextUnreadBook)}
                className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-black text-emerald-700 whitespace-nowrap transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
              >
                Next Unread
              </button>
            ) : (
              <span className="shrink-0 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-black text-amber-700 whitespace-nowrap dark:bg-amber-500/15 dark:text-amber-300">
                All Caught Up!
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
