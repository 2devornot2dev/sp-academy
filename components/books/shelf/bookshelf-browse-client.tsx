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
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { DbBookCharacter } from "@/lib/actions/get-books";
import {
  LEVEL_ORDER,
  matchesCharacter,
  normalizeBookLevel,
  type BookshelfItem,
} from "./bookshelf-utils";

export function BookshelfBrowseClient({
  books,
  characters = [],
}: {
  books: BookshelfItem[];
  characters?: DbBookCharacter[];
}) {
  const [selectedCharSlug, setSelectedCharSlug] = useState<string>("all");
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  // Start collapsed so all slim episode cards are immediately scannable
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);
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

  const activeCharacter = useMemo(
    () => activeCharacters.find((c) => c.slug === selectedCharSlug) ?? null,
    [activeCharacters, selectedCharSlug],
  );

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
    const list = books.filter((book) => {
      if (activeCharacter && !matchesCharacter(book, activeCharacter)) {
        return false;
      }
      if (
        selectedLevel !== "all" &&
        normalizeBookLevel(book.levelBand) !== selectedLevel
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (activeCharacter) {
        return (a.episodeNumber ?? 999) - (b.episodeNumber ?? 999);
      }
      const charCmp = a.characterName.localeCompare(b.characterName);
      if (charCmp !== 0) return charCmp;
      return (a.episodeNumber ?? 999) - (b.episodeNumber ?? 999);
    });
  }, [books, activeCharacter, selectedLevel]);

  const selectCharacter = (slug: string) => {
    setSelectedCharSlug(slug);
    setSelectedLevel("all");
    setExpandedBookId(null);
    setIsVideoMuted(true);
  };

  const toggleBook = (bookId: string) => {
    setExpandedBookId((prev) => {
      const next = prev === bookId ? null : bookId;
      if (next !== prev) setIsVideoMuted(true);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
      {/* Natural-scrolling compact heading (never fights the top navbar) */}
      <main className="mx-auto max-w-3xl space-y-3 px-3.5 pt-3.5 sm:px-6">
        <div className="flex items-baseline justify-between gap-2 px-0.5">
          <h1 className="truncate text-lg font-black tracking-tight text-slate-900">
            {activeCharacter ? activeCharacter.name : "All Stories"}
          </h1>
          <span className="shrink-0 text-xs font-extrabold text-slate-500">
            {filteredBooks.length}{" "}
            {filteredBooks.length === 1 ? "book" : "books"}
          </span>
        </div>

        {/* Slim Level Chips (only shown when browsing All) */}
        {!activeCharacter && availableLevels.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => {
                setSelectedLevel("all");
                setExpandedBookId(null);
              }}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold whitespace-nowrap transition ${
                selectedLevel === "all"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              All
            </button>
            {availableLevels.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => {
                  setSelectedLevel(selectedLevel === level ? "all" : level);
                  setExpandedBookId(null);
                }}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold whitespace-nowrap capitalize transition ${
                  selectedLevel === level
                    ? "bg-sky-500 text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        )}

        {/* Slim Episode Column — Tap to expand into animate-bg card */}
        {filteredBooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
            <BookOpen className="h-8 w-8 text-slate-300" />
            <p className="text-sm font-black text-slate-800">
              No stories at this level yet
            </p>
            <button
              type="button"
              onClick={() => setSelectedLevel("all")}
              className="mt-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-black text-white"
            >
              Show all
            </button>
          </div>
        ) : (
          <ul className="space-y-2">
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
                  className={`relative overflow-hidden rounded-2xl transition-all duration-200 ${
                    isExpanded
                      ? "animate-bg border-2 border-white/25 shadow-xl"
                      : "border border-slate-200/90 bg-white shadow-xs"
                  }`}
                >
                  {/* Same translucent scrim style as your /books header */}
                  {isExpanded && (
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/35 via-slate-950/20 to-slate-950/50 backdrop-blur-[2px]" />
                  )}

                  <div className="relative z-10">
                    {/* Slim Card Header (no duplicate title or thumbnail when open) */}
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleBook(book.id)}
                      className="flex w-full items-center gap-3 p-2.5 text-left"
                    >
                      {!isExpanded && (
                        <div className="relative aspect-[16/10] w-14 shrink-0 overflow-hidden rounded-xl bg-slate-800">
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
                      )}

                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-black ${
                            isExpanded
                              ? "text-base leading-snug text-white drop-shadow-[0_1px_4px_rgba(15,23,42,0.35)]"
                              : "truncate text-sm text-slate-900"
                          }`}
                        >
                          {book.episodeNumber ? `#${book.episodeNumber} ` : ""}
                          {book.title}
                        </p>

                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] font-bold">
                          <span
                            className={
                              isExpanded ? "text-white/90" : "text-slate-500"
                            }
                          >
                            {book.characterName}
                          </span>
                          <span
                            className={
                              isExpanded ? "text-white/40" : "text-slate-300"
                            }
                          >
                            •
                          </span>
                          <span
                            className={`capitalize ${
                              isExpanded ? "text-emerald-200" : "text-sky-600"
                            }`}
                          >
                            {normalizeBookLevel(book.levelBand)}
                          </span>
                          <span
                            className={
                              isExpanded ? "text-white/40" : "text-slate-300"
                            }
                          >
                            •
                          </span>
                          <span
                            className={
                              book.isCompleted
                                ? isExpanded
                                  ? "text-amber-300"
                                  : "text-emerald-600"
                                : isExpanded
                                  ? "text-white/80"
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
                            ? "rotate-180 bg-white/20 text-white backdrop-blur-sm"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </span>
                    </button>

                    {/* Smooth Expanded Details */}
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                        isExpanded
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="space-y-3 px-2.5 pt-0.5 pb-3">
                          {/* Intro Video (mounted only when open) or Cover */}
                          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-slate-900 shadow-lg ring-1 ring-white/20">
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

                            {isExpanded && book.introVideoUrl && (
                              <button
                                type="button"
                                onClick={() => setIsVideoMuted((m) => !m)}
                                aria-label={
                                  isVideoMuted
                                    ? "Unmute preview video"
                                    : "Mute preview video"
                                }
                                className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/70 text-white backdrop-blur-md transition hover:bg-slate-900"
                              >
                                {isVideoMuted ? (
                                  <VolumeX className="h-4 w-4" />
                                ) : (
                                  <Volume2 className="h-4 w-4" />
                                )}
                              </button>
                            )}

                            <div className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-slate-950/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                              <span>{book.genre}</span>
                              <span className="text-white/40">•</span>
                              <span>{book.totalPages}p</span>
                            </div>
                          </div>

                          {/* Synopsis */}
                          {book.synopsis && (
                            <p className="text-xs leading-relaxed font-medium text-white/95 drop-shadow-[0_1px_2px_rgba(15,23,42,0.3)]">
                              {book.synopsis}
                            </p>
                          )}

                          {/* Compact Checkpoint Progress Bar */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-bold text-white/90">
                              <span className="inline-flex items-center gap-1">
                                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                                {book.completedCheckpointsCount}/
                                {book.totalPages} Checkpoints
                              </span>
                              <span>{pct}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-950/35">
                              <div
                                className="h-full rounded-full bg-white transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          {/* Languages + Read CTA */}
                          <div className="flex items-center justify-between gap-2.5">
                            {book.availableLanguages.length > 0 && (
                              <div className="flex items-center gap-1">
                                {book.availableLanguages.map((lang) => (
                                  <span
                                    key={lang}
                                    className="rounded-full bg-slate-950/35 px-2 py-1 text-[10px] font-black text-white uppercase backdrop-blur-sm"
                                  >
                                    {lang}
                                  </span>
                                ))}
                              </div>
                            )}

                            <Link
                              href={`/books/${book.slug}`}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2.5 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:flex-initial"
                            >
                              <Play className="h-4 w-4 fill-current" />
                              <span>{ctaLabel}</span>
                            </Link>
                          </div>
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

      {/* Fixed Bottom Series Control Bar (Thumb Zone) */}
      <nav
        aria-label="Series switcher"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-lg"
      >
        <div className="mx-auto flex max-w-3xl items-center gap-2 pl-3 sm:px-6">
          {/* Back to /books */}
          <Link
            href="/books"
            aria-label="Back to bookshelf"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-800 transition hover:bg-slate-200 active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <span className="h-7 w-px shrink-0 bg-slate-200" />

          {/* Scrollable Character Avatars */}
          <div className="flex flex-1 items-center gap-2.5 overflow-x-auto pr-4 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => selectCharacter("all")}
              className="flex shrink-0 flex-col items-center gap-0.5"
            >
              <span
                className={`relative flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                  selectedCharSlug === "all"
                    ? "border-sky-500 bg-slate-900 text-white shadow-sm"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                <BookOpen className="h-4 w-4" />
                <span className="absolute -right-1 -bottom-0.5 rounded-full bg-sky-500 px-1 py-px text-[8px] leading-none font-black text-white ring-2 ring-white">
                  {books.length}
                </span>
              </span>
              <span
                className={`text-[10px] font-extrabold ${
                  selectedCharSlug === "all"
                    ? "text-sky-700"
                    : "text-slate-500"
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
                  onClick={() => selectCharacter(char.slug)}
                  className="flex w-13 shrink-0 flex-col items-center gap-0.5"
                >
                  <span
                    className={`relative h-10 w-10 rounded-full p-0.5 transition ${
                      isSelected
                        ? "bg-gradient-to-tr from-sky-500 to-emerald-400 shadow-sm"
                        : "bg-slate-200"
                    }`}
                  >
                    <img
                      src={char.avatarUrl}
                      alt={char.name}
                      className="h-full w-full rounded-full object-cover ring-1 ring-white"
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
        </div>
      </nav>
    </div>
  );
}