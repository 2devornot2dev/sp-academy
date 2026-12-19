// app/books/[slug]/page.tsx
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { BookReaderClient } from "@/components/books/book-reader-client";
import type { SpoonBookWebhookPayload } from "@/lib/schema/book-schema";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";
import type { RelatedBookItem } from "@/components/spoon-books/book-wrapper";
import {
  parseBookPairMode,
  type BookPairMode,
} from "@/lib/books/reading-pair";

interface BookReaderPageProps {
  params: Promise<{ slug?: string; bookId?: string }>;
  searchParams: Promise<{ mode?: string }>;
}

async function resolveS3Key(key?: string | null): Promise<string | undefined> {
  if (!key) return undefined;
  if (key.startsWith("http")) return key;
  try {
    const signed = await getPresignedImageUrl(key);
    return signed || undefined;
  } catch (err) {
    console.error("Failed to presign S3 key:", key, err);
    return undefined;
  }
}

export default async function BookReaderPage({
  params,
  searchParams,
}: BookReaderPageProps) {
  const [resolvedParams, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);
  const identifier = resolvedParams.slug || resolvedParams.bookId;
  if (!identifier) notFound();

  const user = await requireUser();

  const [book, allPublishedBooks, dbUser] = await Promise.all([
    prisma.spoonBook.findFirst({
      where: {
        OR: [{ slug: identifier }, { id: identifier }],
      },
      include: {
        character: true,
        progress: {
          where: { userId: user.id },
        },
      },
    }),
    prisma.spoonBook.findMany({
      where: { isPublished: true },
      orderBy: [{ episodeNumber: "asc" }, { createdAt: "asc" }],
      include: {
        character: true,
        progress: {
          where: { userId: user.id },
        },
      },
    }),
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        BillingInformation: { select: { currentPlan: true } },
        spriteProfile: {
          select: { targetLanguage: true, nativeLanguage: true },
        },
      },
    }),
  ]);

  if (!book) {
    notFound();
  }

  const targetLang = dbUser?.spriteProfile?.targetLanguage || "fr-FR";
  const nativeLang = dbUser?.spriteProfile?.nativeLanguage || "en-US";

  // 1. Collect all unique S3 audio keys across all translations
  const translations =
    (book.translations as SpoonBookWebhookPayload["translations"]) || {};

  const requestedMode = parseBookPairMode(resolvedSearch.mode);
  const canUseNative =
    nativeLang !== targetLang && Boolean(translations[nativeLang]);
  const initialPairMode: BookPairMode = canUseNative
    ? requestedMode
    : "target-native";

  const activeLang =
    initialPairMode === "target-native" ? targetLang : nativeLang;

  // Never leak FR progress into EN runs; native-native is pure story mode (no checkpoints)
  const progress =
    initialPairMode === "native-native"
      ? undefined
      : book.progress.find((p) => p.targetLanguage === activeLang);

  const completedCheckpoints = Array.isArray(progress?.completedCheckpoints)
    ? (progress.completedCheckpoints as number[])
    : [];

  const audioKeysToSign = new Set<string>();

  for (const trans of Object.values(translations)) {
    for (const page of trans.pages || []) {
      for (const sent of page.sentences || []) {
        if (sent.audioS3Key) audioKeysToSign.add(sent.audioS3Key);
        if ((sent as any).sfx?.audioS3Key) {
          audioKeysToSign.add((sent as any).sfx.audioS3Key);
        }
      }
      for (const defn of page.definitions || []) {
        if (defn.audioS3Key) audioKeysToSign.add(defn.audioS3Key);
      }
    }
  }

  // 2. Presign cover, intro video, all page images, all audio keys, and related book covers in parallel!
  const otherRawBooks = allPublishedBooks.filter((b) => b.id !== book.id);

  const [
    coverImageUrl,
    introVideoUrl,
    pageImageUrls,
    signedAudioEntries,
    relatedBooksUnsorted,
  ] = await Promise.all([
    resolveS3Key(book.coverImageS3Key),
    resolveS3Key(book.introVideoS3Key),
    Promise.all(
      book.pageImageS3Keys.map(async (k) => (await resolveS3Key(k)) || k),
    ),
    Promise.all(
      Array.from(audioKeysToSign).map(async (key) => {
        const url = await resolveS3Key(key);
        return [key, url] as const;
      }),
    ),
    Promise.all(
      otherRawBooks.map(async (other): Promise<RelatedBookItem> => {
        const otherTrans = (other.translations || {}) as Record<string, any>;
        const edition =
          otherTrans[activeLang] ||
          otherTrans[targetLang] ||
          otherTrans["fr-FR"] ||
          otherTrans[Object.keys(otherTrans)[0]];
        const totalPages =
          edition?.pages?.length || other.pageImageS3Keys?.length || 8;
        const otherProg =
          initialPairMode === "native-native"
            ? undefined
            : other.progress.find((p) => p.targetLanguage === activeLang);
        const otherDoneCount = Array.isArray(otherProg?.completedCheckpoints)
          ? (otherProg.completedCheckpoints as number[]).length
          : 0;
        const isCompleted =
          Boolean(otherProg?.hasRead || otherProg?.completedAt) ||
          otherDoneCount >= totalPages;

        const avatarFallback =
          other.character?.avatarUrl || other.characterAvatarUrl;
        const signedCover =
          (await resolveS3Key(other.coverImageS3Key)) || avatarFallback;

        const isSameSeries =
          (Boolean(book.characterId) &&
            other.characterId === book.characterId) ||
          other.characterName.toLowerCase() ===
            book.characterName.toLowerCase();

        const isNextEpisode =
          isSameSeries &&
          typeof book.episodeNumber === "number" &&
          other.episodeNumber === book.episodeNumber + 1;

        return {
          id: other.id,
          slug: other.slug,
          title: edition?.title || other.slug,
          synopsis: edition?.synopsis || "",
          characterName: other.character?.name || other.characterName,
          characterAvatarUrl: avatarFallback,
          coverImageUrl: signedCover,
          episodeNumber: other.episodeNumber ?? null,
          levelBand: other.levelBand || other.character?.levelBand || "beginner",
          genre: other.genre,
          totalPages,
          isCompleted,
          isSameSeries,
          isNextEpisode,
        };
      }),
    ),
  ]);

  // Sort Netflix-style: Next Episode -> Same Character Series -> Same Level Band -> Everything Else
  const currentBookLevel = (
    book.levelBand ||
    book.character?.levelBand ||
    "beginner"
  ).toLowerCase();

  const relatedBooks = [...relatedBooksUnsorted].sort((a, b) => {
    if (a.isNextEpisode !== b.isNextEpisode) return a.isNextEpisode ? -1 : 1;
    if (a.isSameSeries !== b.isSameSeries) return a.isSameSeries ? -1 : 1;
    const aSameLvl = a.levelBand.toLowerCase() === currentBookLevel;
    const bSameLvl = b.levelBand.toLowerCase() === currentBookLevel;
    if (aSameLvl !== bSameLvl) return aSameLvl ? -1 : 1;
    return (a.episodeNumber ?? 99) - (b.episodeNumber ?? 99);
  });

  const sentenceAudioUrls: Record<string, string> = {};
  for (const [key, url] of signedAudioEntries) {
    if (url) sentenceAudioUrls[key] = url;
  }

  return (
    <BookReaderClient
      book={{
        id: book.id,
        slug: book.slug,
        characterName: book.character?.name || book.characterName,
        characterAvatarUrl:
          book.character?.avatarUrl || book.characterAvatarUrl,
        levelBand: book.levelBand || book.character?.levelBand || "beginner",
        genre: book.genre,
        coverImageS3Key: book.coverImageS3Key,
        introVideoS3Key: book.introVideoS3Key,
        pageImageS3Keys: book.pageImageS3Keys,
        translations,
        mediaUrls: {
          coverImageUrl,
          introVideoUrl,
          pageImageUrls,
          sentenceAudioUrls,
        },
      }}
      relatedBooks={relatedBooks}
      userPlan={
        dbUser?.BillingInformation?.currentPlan?.toLowerCase() || "founder"
      }
      initialPairMode={initialPairMode}
      nativeLang={nativeLang}
      targetLang={targetLang}
      initialPage={
        initialPairMode === "native-native"
          ? 0
          : progress?.completedAt
            ? 0
            : (progress?.currentPage ?? 0)
      }
      initialCompletedCheckpoints={completedCheckpoints}
    />
  );
}