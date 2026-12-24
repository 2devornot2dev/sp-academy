// app/books/page.tsx
import { BookOpen } from "lucide-react";
import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { LockedFeaturePage } from "@/components/billing/locked-feature-page";
import { BookshelfClient } from "@/components/books/bookshelf-client";
import { getBookshelfData } from "@/lib/actions/get-books";

export default async function BooksPage() {
  const user = await requireUser();
  const entitlements = await getUserEntitlements(user.id);

  if (!entitlements.canAccessBooks) {
    return (
      <LockedFeaturePage
        badge="Founder Unlimited+ Exclusive"
        title="Unlock Interactive Audio Books"
        description="Read bilingual Spoon Original stories with native tap-to-hear audio, interactive definitions, and live Azure pronunciation checkpoints."
        ctaLabel="Upgrade to Unlimited+"
        ctaHref="/pricing"
      />
    );
  }

  const [{ books, characters }, spriteProfile] = await Promise.all([
    getBookshelfData(),
    prisma.spriteProfile.findUnique({
      where: { userId: user.id },
      select: { nativeLanguage: true, targetLanguage: true },
    }),
  ]);

  const nativeLang = spriteProfile?.nativeLanguage || "en-US";
  const targetLang = spriteProfile?.targetLanguage || "fr-FR";

  return (
    <div className="min-h-screen bg-slate-50/60 pb-0 transition-colors duration-300 lg:pb-8 dark:bg-zinc-950">
      <header className="relative shrink-0 overflow-hidden animate-bg pt-3.5 pb-10 text-white shadow-lg sm:pt-6 sm:pb-14">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/25 via-slate-950/15 to-slate-950/35 backdrop-blur-[2px]" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[850px] -translate-x-1/2 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3 sm:mb-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/35 px-3 py-1 text-[10px] font-extrabold tracking-wide text-white uppercase shadow-sm backdrop-blur-md sm:gap-2 sm:px-4 sm:py-1.5 sm:text-xs">
              <BookOpen className="h-3.5 w-3.5 text-cyan-300 sm:h-4 sm:w-4" />
              <span>Bilingual Reading Library</span>
            </div>
          </div>

          <div className="max-w-3xl">
            <h1 className="flex items-center gap-2.5 text-xl font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(15,23,42,0.22)] sm:gap-3.5 sm:text-3xl md:text-4xl">
              <span>Interactive Books</span>
              <BookOpen
                strokeWidth={2}
                className="size-6 text-white/95 drop-shadow-md sm:size-10"
              />
            </h1>
            <p className="mt-1 text-sm leading-snug font-medium text-white/90 drop-shadow-[0_1px_4px_rgba(15,23,42,0.18)] sm:mt-2 sm:text-base sm:leading-relaxed lg:text-lg">
              <span className="sm:hidden">
                Bilingual stories with native audio &amp; speaking drills.
              </span>
              <span className="hidden sm:inline">
                Explore Spoon Original series, pick up right where you left off,
                and master new vocabulary in context.
              </span>
            </p>
          </div>
        </div>
      </header>

      <BookshelfClient
        books={books}
        characters={characters}
        nativeLang={nativeLang}
        targetLang={targetLang}
      />
    </div>
  );
}