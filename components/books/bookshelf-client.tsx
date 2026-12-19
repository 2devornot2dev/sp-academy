// components/books/bookshelf-client.tsx
"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, Compass } from "lucide-react";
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
    <div className="relative z-20 mx-auto -mt-6 max-w-7xl space-y-4 px-3.5 pb-10 sm:space-y-8 sm:px-6 lg:px-8">
      {heroBook && (
        <div className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-xl sm:rounded-[2.25rem]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <BookshelfHeroPreview
              heroBook={heroBook}
              heroEpisodeNum={heroEpisodeNum}
              heroStatusLabel={heroStatusLabel}
              heroPct={heroPct}
            />

            {/* Desktop keeps the side-by-side series panel */}
            <div className="hidden lg:contents">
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
        </div>
      )}

      {/* Mobile-only CTA to dedicated /books/browse page */}
      <Link
        href="/books/browse"
        className="group flex items-center justify-between gap-3 rounded-3xl border-2 border-b-[5px] border-slate-200 border-b-slate-300 bg-white p-3.5 shadow-md transition active:translate-y-0.5 active:border-b-2 lg:hidden"
      >
        <div className="flex min-w-0 items-center gap-3">
          {activeCharacters.length > 0 ? (
            <div className="flex shrink-0 -space-x-2.5">
              {activeCharacters.slice(0, 4).map((char) => (
                <img
                  key={char.slug}
                  src={char.avatarUrl}
                  alt={char.name}
                  className="h-10 w-10 rounded-full object-cover ring-2 ring-white"
                />
              ))}
            </div>
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
              <Compass className="h-5 w-5" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-slate-900">
                Browse All Books
              </span>
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-700">
                {books.length}
              </span>
            </div>
            <p className="truncate text-xs font-medium text-slate-500">
              {activeCharacters.length} character series • Filter by level
            </p>
          </div>
        </div>

        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white transition group-hover:bg-emerald-500">
          <ChevronRight className="h-5 w-5" />
        </span>
      </Link>

      {/* Desktop keeps the full catalog below */}
      <div className="hidden lg:block">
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