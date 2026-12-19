// components/books/shelf/bookshelf-browse-client.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { DbBookCharacter } from "@/lib/actions/get-books";
import {
  LEVEL_ORDER,
  matchesCharacter,
  normalizeBookLevel,
  type BookshelfItem,
} from "./bookshelf-utils";

const STATUS_OPTIONS = [
  { key: "all", label: "All" },
  { key: "in-progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
] as const;

export function BookshelfBrowseClient({
  books,
  characters = [],
}: {
  books: BookshelfItem[];
  characters?: DbBookCharacter[];
}) {
  const [selectedCharSlug, setSelectedCharSlug] = useState<string>("all");
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [expandedBookId, setExpandedBookId] = useState<string | null>(
    books[0]?.id ?? null,
  );
  const [isVideoMuted, setIsVideoMuted] = useState<boolean>(true);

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

  const availableLevels = useMemo(() => {
    const unique = Array.from(
      new Set(books.map((b) => normalizeBookLevel(b.levelBand))),
    );
    return unique.sort(
      (a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b),
    );
  }, [books]);

  const filteredBooks = useMemo(() => {
    const activeChar = activeCharacters.find(
      (c) => c.slug === selectedCharSlug,
    );

    const list = books.filter((book) => {
      if (activeChar && !matchesCharacter(book, activeChar)) return false;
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

    return [...list].sort((a, b) => {
      if (activeChar) {
        return (a.episodeNumber ?? 999) - (b.episodeNumber ?? 999);
      }
      const charCmp = a.characterName.localeCompare(b.characterName);
      if (charCmp !== 0) return charCmp;
      return (a.episodeNumber ?? 999) - (b.episodeNumber ?? 999);
    });
  }, [
    books,
    activeCharacters,
    selectedCharSlug,
    selectedLevel,
    selectedStatus,
    searchQuery,
  ]);

  const toggleBook = (bookId: string) => {
    setExpandedBookId((prev) => {
      const next = prev === bookId ? null : bookId;
      if (next !== prev) setIsVideoMuted(true);
      return next;
    });
  };

  const resetFilters = () => {
    setSelectedCharSlug("all");
    setSelectedLevel("all");
    setSelectedStatus("all");
    setSearchQuery("");
  };

  const hasActiveFilters =
    selectedCharSlug !== "all" ||
    selectedLevel !== "all" ||
    selectedStatus !== "all" ||
    searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20">
      {/* Sticky Compact Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-3.5 pt-3 pb-2.5 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Link
                href="/books"
                aria-label="Back to bookshelf"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                <h1 className="text-base leading-tight font-black text-slate-900">
                  Browse Books
                </h1>
                <p className="text-[11px] font-semibold text-slate-500">
                  {filteredBooks.length} of {books.length} stories
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-extrabold text-slate-600 transition hover:bg-slate-50"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowSearch((prev) => {
                    if (prev) setSearchQuery("");
                    return !prev;
                  });
                }}
                aria-label={showSearch ? "Close search" : "Search books"}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95 ${
                  showSearch
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {showSearch ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Smooth Toggleable Search Input */}
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
              showSearch
                ? "mt-2.5 grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles, characters, or genres..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-100/80 py-2.5 pr-9 pl-9 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-3.5 pt-4 sm:px-6">
        {/* Horizontal Character Avatar Strip */}
        <section aria-label="Filter by character">
          <div className="flex items-start gap-3 overflow-x-auto px-0.5 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => {
                setSelectedCharSlug("all");
                setExpandedBookId(null);
                setIsVideoMuted(true);
              }}
              className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-center"
            >
              <span
                className={`relative flex h-14 w-14 items-center justify-center rounded-full border-2 text-xs font-black transition ${
                  selectedCharSlug === "all"
                    ? "border-sky-500 bg-slate-900 text-white shadow-md ring-2 ring-sky-200"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                <BookOpen className="h-5 w-5" />
                <span className="absolute -right-1 -bottom-0.5 rounded-full bg-sky-500 px-1.5 py-0.5 text-[9px] leading-none font-black text-white ring-2 ring-slate-50">
                  {books.length}
                </span>
              </span>
              <span
                className={`w-full truncate text-[11px] font-extrabold ${
                  selectedCharSlug === "all"
                    ? "text-sky-700"
                    : "text-slate-600"
                }`}
              >
                All
              </span>
            </button>

            {activeCharacters.map((char) => {
              const isSelected = selectedCharSlug === char.slug;
              return (
                <button
                  key={char.slug}
                  type="button"
                  onClick={() => {
                    setSelectedCharSlug(char.slug);
                    const firstInSeries = books
                      .filter((b) => matchesCharacter(b, char))
                      .sort(
                        (a, b) =>
                          (a.episodeNumber ?? 999) - (b.episodeNumber ?? 999),
                      )[0];
                    setExpandedBookId(firstInSeries?.id ?? null);
                    setIsVideoMuted(true);
                  }}
                  className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-center"
                >
                  <span
                    className={`relative h-14 w-14 rounded-full p-0.5 transition ${
                      isSelected
                        ? "bg-gradient-to-tr from-sky-500 to-emerald-400 shadow-md"
                        : "bg-slate-200"
                    }`}
                  >
                    <img
                      src={char.avatarUrl}
                      alt={char.name}
                      className="h-full w-full rounded-full object-cover ring-2 ring-white"
                    />
                    <span className="absolute -right-1 -bottom-0.5 rounded-full bg-slate-900 px-1.5 py-0.5 text-[9px] leading-none font-black text-white ring-2 ring-slate-50">
                      {seriesCounts[char.slug] ?? 0}
                    </span>
                  </span>
                  <span
                    className={`w-full truncate text-[11px] font-extrabold ${
                      isSelected ? "text-sky-700" : "text-slate-600"
                    }`}
                  >
                    {char.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Single Non-Wrapping Horizontal Filter Chip Row */}
        <section
          aria-label="Filter by level and progress"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            onClick={() => setSelectedLevel("all")}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition ${
              selectedLevel === "all"
                ? "bg-slate-900 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            All Levels
          </button>

          {availableLevels.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() =>
                setSelectedLevel(selectedLevel === level ? "all" : level)
              }
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold whitespace-nowrap capitalize transition ${
                selectedLevel === level
                  ? "bg-sky-500 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              {level}
            </button>
          ))}

          <span className="mx-1 h-4 w-px shrink-0 bg-slate-300" />

          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelectedStatus(opt.key)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition ${
                selectedStatus === opt.key
                  ? "bg-emerald-500 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </section>

        {/* Smooth Inline Expandable Book List */}
        {filteredBooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
            <BookOpen className="h-8 w-8 text-slate-300" />
            <p className="text-sm font-black text-slate-800">
              No matching stories
            </p>
            <p className="text-xs font-medium text-slate-500">
              Try clearing a filter or searching another keyword.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-black text-white"
            >
              Show all {books.length} books
            </button>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {filteredBooks.map((book) => {
              const isExpanded = expandedBookId === book.id;
              const coverSrc = book.coverUrl || book.characterAvatarUrl;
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

              const ctaLabel = book.isCompleted
                ? "Read Again"
                : book.currentPage > 0
                  ? `Continue • Page ${book.currentPage}`
                  : "Start Reading";

              return (
                <li
                  key={book.id}
                  className={`overflow-hidden rounded-2xl border-2 transition-colors duration-200 ${
                    isExpanded
                      ? "border-slate-900 bg-slate-950 shadow-xl"
                      : "border-slate-200/90 bg-white shadow-xs"
                  }`}
                >
                  {/* Collapsed Header Row */}
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleBook(book.id)}
                    className="flex w-full items-center gap-3 p-2.5 text-left"
                  >
                    <div className="relative aspect-[16/10] w-16 shrink-0 overflow-hidden rounded-xl bg-slate-800">
                      <img
                        src={coverSrc}
                        alt={book.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      {book.isCompleted && (
                        <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow">
                          <CheckCircle2 className="h-3 w-3" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-black ${
                          isExpanded ? "text-white" : "text-slate-900"
                        }`}
                      >
                        {book.episodeNumber ? `#${book.episodeNumber} ` : ""}
                        {book.title}
                      </p>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-bold">
                        <span
                          className={
                            isExpanded ? "text-slate-300" : "text-slate-500"
                          }
                        >
                          {book.characterName}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span
                          className={
                            isExpanded ? "text-emerald-400" : "text-sky-600"
                          }
                        >
                          {normalizeBookLevel(book.levelBand)}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span
                          className={
                            book.isCompleted
                              ? isExpanded
                                ? "text-amber-300"
                                : "text-emerald-600"
                              : isExpanded
                                ? "text-slate-400"
                                : "text-slate-500"
                          }
                        >
                          {book.isCompleted
                            ? "Completed"
                            : `${book.completedCheckpointsCount}/${book.totalPages}`}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 ${
                        isExpanded
                          ? "rotate-180 bg-white/10 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </button>

                  {/* Smooth Tailwind Inline Expansion Panel */}
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isExpanded
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="space-y-3.5 px-3 pt-1 pb-3.5">
                        {/* Larger 16:9 Intro Video (only mounted while expanded) or Cover */}
                        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-slate-800">
                          {isExpanded && book.introVideoUrl ? (
                            <video
                              key={book.id}
                              src={book.introVideoUrl}
                              poster={coverSrc}
                              autoPlay
                              muted={isVideoMuted}
                              loop
                              playsInline
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <img
                              src={coverSrc}
                              alt={book.title}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          )}

                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

                          {isExpanded && book.introVideoUrl && (
                            <button
                              type="button"
                              onClick={() => setIsVideoMuted((m) => !m)}
                              aria-label={
                                isVideoMuted
                                  ? "Unmute preview video"
                                  : "Mute preview video"
                              }
                              className="absolute top-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/75 text-white backdrop-blur-md transition hover:bg-slate-900"
                            >
                              {isVideoMuted ? (
                                <VolumeX className="h-4 w-4" />
                              ) : (
                                <Volume2 className="h-4 w-4" />
                              )}
                            </button>
                          )}

                          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded-full bg-slate-950/75 py-1 pr-2.5 pl-1 text-[11px] font-bold text-white backdrop-blur-md">
                            <img
                              src={book.characterAvatarUrl}
                              alt={book.characterName}
                              className="h-5 w-5 rounded-full object-cover"
                            />
                            {book.characterName}
                          </div>
                        </div>

                        {/* Metadata Pills */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {book.episodeNumber && (
                            <span className="rounded-full bg-sky-500 px-2.5 py-0.5 text-[10px] font-black text-white uppercase">
                              Ep. {book.episodeNumber}
                            </span>
                          )}
                          <span className="rounded-full bg-emerald-400 px-2.5 py-0.5 text-[10px] font-black text-slate-950 uppercase">
                            {normalizeBookLevel(book.levelBand)}
                          </span>
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-slate-200">
                            {book.genre}
                          </span>
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-slate-200">
                            {book.totalPages} Pages
                          </span>
                        </div>

                        {/* Full Title & Synopsis */}
                        <div className="space-y-1">
                          <h2 className="text-lg leading-snug font-black text-white">
                            {book.title}
                          </h2>
                          {book.synopsis && (
                            <p className="text-xs leading-relaxed font-medium text-slate-300">
                              {book.synopsis}
                            </p>
                          )}
                        </div>

                        {/* Checkpoint Progress */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="inline-flex items-center gap-1 text-slate-200">
                              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                              {book.completedCheckpointsCount} of{" "}
                              {book.totalPages} Checkpoints Solved
                            </span>
                            <span className="text-emerald-400">{pct}%</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        {/* Languages + Action CTA */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                          {book.availableLanguages.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              {book.availableLanguages.map((lang) => (
                                <span
                                  key={lang}
                                  className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-black text-slate-200 uppercase"
                                >
                                  {lang}
                                </span>
                              ))}
                            </div>
                          )}

                          <Link
                            href={`/books/${book.slug}`}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-sm font-black text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:flex-initial"
                          >
                            <Play className="h-4 w-4 fill-current" />
                            <span>{ctaLabel}</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}