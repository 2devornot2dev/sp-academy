// components/books/shelf/bookshelf-catalog.tsx
"use client";

import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Eye,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  LEVEL_ORDER,
  normalizeBookLevel,
  type BookshelfItem,
} from "./bookshelf-utils";

interface BookshelfCatalogProps {
  filteredBooks: BookshelfItem[];
  heroBookId: string | null;
  searchQuery: string;
  selectedLevel: string;
  selectedStatus: string;
  onSearchChange: (q: string) => void;
  onLevelChange: (lvl: string) => void;
  onStatusChange: (st: string) => void;
  onSelectBook: (bookId: string) => void;
  onResetFilters: () => void;
}

export function BookshelfCatalog({
  filteredBooks,
  heroBookId,
  searchQuery,
  selectedLevel,
  selectedStatus,
  onSearchChange,
  onLevelChange,
  onStatusChange,
  onSelectBook,
  onResetFilters,
}: BookshelfCatalogProps) {
  return (
    <section className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-sm sm:rounded-[2.25rem]">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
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
                onClick={() => onLevelChange(lvl)}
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
                onClick={() => onStatusChange(st.id)}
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
            onClick={onResetFilters}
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
                      (book.completedCheckpointsCount / book.totalPages) * 100,
                    ),
                  )
                : 0;
            const isPreviewed = heroBookId === book.id;

            return (
              <div
                key={book.id}
                className={`group flex flex-col gap-4 p-4 transition sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
                  isPreviewed ? "bg-sky-50/50" : "hover:bg-slate-50/80"
                }`}
              >
                <div
                  onClick={() => onSelectBook(book.id)}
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
                    onClick={() => onSelectBook(book.id)}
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
  );
}