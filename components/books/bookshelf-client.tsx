// components/books/bookshelf-client.tsx
"use client";

import React, { useState, useMemo } from "react";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import type { DbBookCharacter } from "@/lib/actions/get-books";
import {
  LEVEL_ORDER,
  matchesCharacter,
  normalizeBookLevel,
  type BookshelfItem,
} from "./shelf/bookshelf-utils";
import { BookshelfHeroPreview } from "./shelf/bookshelf-hero-preview";
import { BookshelfSeriesPanel } from "./shelf/bookshelf-series-panel";
import { BookshelfCatalog } from "./shelf/bookshelf-catalog";

export type { BookshelfItem } from "./shelf/bookshelf-utils";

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
}: {
  books: BookshelfItem[];
  characters?: DbBookCharacter[];
}) {
  // Desktop state (untouched)
  const [selectedCharSlug, setSelectedCharSlug] = useState<string>("all");
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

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

  // Mobile state: always anchored to ONE character (never "all")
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
    const pool = mobileSeriesBooks.length > 0 ? mobileSeriesBooks : books;
    if (mobileBookId) {
      const explicit = pool.find((b) => b.id === mobileBookId);
      if (explicit) return explicit;
    }
    return pickDefaultBook(pool);
  }, [books, mobileSeriesBooks, mobileBookId]);

  const mobileBookIdx = useMemo(() => {
    if (!mobileBook) return 0;
    const idx = mobileSeriesBooks.findIndex((b) => b.id === mobileBook.id);
    return idx >= 0 ? idx : 0;
  }, [mobileSeriesBooks, mobileBook]);

  const stepMobileBook = (delta: number) => {
    if (mobileSeriesBooks.length <= 1) return;
    const nextIdx =
      (mobileBookIdx + delta + mobileSeriesBooks.length) %
      mobileSeriesBooks.length;
    setMobileBookId(mobileSeriesBooks[nextIdx].id);
  };

  // Desktop memos (untouched)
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
    mobileBook && !mobileBook.isCompleted && mobileBook.currentPage > 0
      ? `Continue • Page ${mobileBook.currentPage}`
      : mobileBook?.lastReadAt
        ? "Last Read Story"
        : `Ep. ${mobileEpisodeNum} of ${mobileSeriesBooks.length}`;

  // Desktop derived values (untouched)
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

  return (
    <div className="relative z-20 mx-auto -mt-6 max-w-7xl px-3.5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:space-y-8 lg:px-8 lg:pb-0">
      {/* MOBILE: One full card + episode pagination + fixed bottom character bar */}
      {mobileBook && (
        <div className="lg:hidden">
          <div className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-xl">
            <BookshelfHeroPreview
              heroBook={mobileBook}
              heroEpisodeNum={mobileEpisodeNum}
              heroStatusLabel={mobileStatusLabel}
              heroPct={mobilePct}
            />

            {/* Episode pagination for the active character series */}
            {mobileSeriesBooks.length > 1 && (
              <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-950 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => stepMobileBook(-1)}
                  aria-label="Previous episode"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {mobileSeriesBooks.map((book, idx) => {
                    const isActive = idx === mobileBookIdx;
                    const epLabel = book.episodeNumber ?? idx + 1;
                    return (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => setMobileBookId(book.id)}
                        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-black transition ${
                          isActive
                            ? "bg-emerald-400 text-slate-950 shadow-sm"
                            : "bg-white/10 text-slate-300 hover:bg-white/20"
                        }`}
                      >
                        Ep. {epLabel}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => stepMobileBook(1)}
                  aria-label="Next episode"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile-only bottom character switcher (no "All") */}
          <nav
            aria-label="Character series"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-lg lg:hidden"
          >
            <div className="flex items-center gap-3 overflow-x-auto px-3.5 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {activeCharacters.map((char) => {
                const isSelected = activeMobileChar?.slug === char.slug;
                return (
                  <button
                    key={char.slug}
                    type="button"
                    onClick={() => {
                      setMobileCharSlug(char.slug);
                      setMobileBookId(null);
                    }}
                    className="flex w-14 shrink-0 flex-col items-center gap-1"
                  >
                    <span
                      className={`relative h-11 w-11 rounded-full p-0.5 transition ${
                        isSelected
                          ? "bg-gradient-to-tr from-sky-500 to-emerald-400 shadow-sm"
                          : "bg-slate-200"
                      }`}
                    >
                      <img
                        src={char.avatarUrl}
                        alt={char.name}
                        className="h-full w-full rounded-full object-cover ring-2 ring-white"
                      />
                      <span className="absolute -right-1 -bottom-0.5 rounded-full bg-slate-900 px-1 py-px text-[8px] leading-none font-black text-white ring-2 ring-white">
                        {seriesCounts[char.slug] ?? 0}
                      </span>
                    </span>
                    <span
                      className={`w-full truncate text-center text-[10px] font-extrabold ${
                        isSelected ? "text-sky-700" : "text-slate-500"
                      }`}
                    >
                      {char.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      )}

      {/* DESKTOP: Completely untouched */}
      <div className="hidden lg:block lg:space-y-8">
        {heroBook && (
          <div className="overflow-hidden rounded-[2.25rem] border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-xl">
            <div className="grid grid-cols-12">
              <BookshelfHeroPreview
                heroBook={heroBook}
                heroEpisodeNum={heroEpisodeNum}
                heroStatusLabel={heroStatusLabel}
                heroPct={heroPct}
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
                }}
                onSelectCarouselIndex={selectCarouselIndex}
                onSelectBook={setSelectedBookId}
              />
            </div>
          </div>
        )}

        <BookshelfCatalog
          filteredBooks={filteredBooks}
          heroBookId={heroBook?.id ?? null}
          searchQuery={searchQuery}
          selectedLevel={selectedLevel}
          selectedStatus={selectedStatus}
          onSearchChange={setSearchQuery}
          onLevelChange={setSelectedLevel}
          onStatusChange={setSelectedStatus}
          onSelectBook={setSelectedBookId}
          onResetFilters={() => {
            setSelectedCharSlug("all");
            setSelectedBookId(null);
            setSelectedLevel("all");
            setSelectedStatus("all");
            setSearchQuery("");
          }}
        />
      </div>
    </div>
  );
}