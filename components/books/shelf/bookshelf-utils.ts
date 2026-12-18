// components/books/shelf/bookshelf-utils.ts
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

export const ACCENT_BADGE_MAP: Record<string, string> = {
  emerald: "bg-emerald-100 text-emerald-800",
  violet: "bg-violet-100 text-violet-800",
  amber: "bg-amber-100 text-amber-800",
  sky: "bg-sky-100 text-sky-800",
};

export const LEVEL_ORDER = [
  "zero",
  "beginner",
  "intermediate",
  "advanced",
] as const;

export type BookLevel = (typeof LEVEL_ORDER)[number];

export function normalizeBookLevel(raw?: string | null): BookLevel {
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

export function matchesCharacter(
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