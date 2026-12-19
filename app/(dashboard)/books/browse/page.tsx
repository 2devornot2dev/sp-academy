// app/books/browse/page.tsx
import { requireUser } from "@/lib/auth-guard";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { LockedFeaturePage } from "@/components/billing/locked-feature-page";
import { getBookshelfData } from "@/lib/actions/get-books";
import { BookshelfBrowseClient } from "@/components/books/shelf/bookshelf-browse-client";

export default async function BrowseBooksPage() {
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

  const { books, characters } = await getBookshelfData();

  return <BookshelfBrowseClient books={books} characters={characters} />;
}