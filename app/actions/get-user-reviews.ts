// app/actions/get-user-reviews.ts
"use server";

import { prisma } from "@/lib/prisma";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";
import type { ReviewApiResponse } from "@/components/freestyle/review/freestyle-review-hub";
import { extractTrickyWords } from "@/lib/freestyle/grades";
import {
  ReviewData,
  SpriteOutro,
} from "@/components/freestyle/review/review-types";

async function safePresign(key?: string | null): Promise<string | null> {
  if (!key) return null;
  if (key.startsWith("http://") || key.startsWith("https://")) return key;
  try {
    return await getPresignedImageUrl(key);
  } catch {
    return null;
  }
}

export interface BookImageReviewSummary {
  pageNumber: number;
  imageUrl: string | null;
  bookTitle: string | null;
  pageTextTarget: string | null;
  vocabWord: string | null;
  tutorPrompt: string | null;
  userDescription: string | null;
  userTranslation: string | null;
}

export interface UserReviewListItem {
  id: string;
  mode: string;
  topic: string | null;
  level: string;
  targetLanguage: string;
  nativeLanguage: string;
  duration: number;
  status: string;
  createdAt: string;
  overallScore: number | null;
  grammarScore: number | null;
  vocabScore: number | null;
  pronunciationScore: number | null;
  fluencyScore: number | null;
  summary: string | null;
  topWeakness: string | null;
  topUpgrade: { original: string; better: string } | null;
  mistakesCount: number;
  vocabUpgradesCount: number;
  isReady: boolean;
  tutorExerciseId: string | null;
  tutorExerciseStatus: "BUILDING" | "READY" | "COMPLETED" | "FAILED" | null;
  hasUserReviewed: boolean;
}

export async function getUserReviews(
  userId: string,
): Promise<UserReviewListItem[]> {
  const sessions = await prisma.freestyleSession.findMany({
    where: {
      userId,
      status: { in: ["REVIEW_PENDING", "REVIEWED"] },
      isFoundation: false,
    },
    orderBy: { createdAt: "desc" },
    include: {
      review: {
        include: {
          tutorExercise: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      },
    },
  });

  return sessions.map((s) => {
    const rev = s.review;
    const metrics = (rev?.metrics as any) || null;
    const grammar = (rev?.grammarAnalysis as any) || null;
    const feedback = (rev?.overallFeedback as any) || null;
    const upgrades = Array.isArray(rev?.vocabUpgrades)
      ? (rev.vocabUpgrades as any[])
      : [];
    const mistakes = Array.isArray(rev?.mistakes) ? rev.mistakes : [];
    const isReady = Boolean(rev && rev.lambdaStatus === "SUCCESS");
    const ex = rev?.tutorExercise ?? null;

    return {
      id: s.id,
      mode: s.mode,
      topic: s.topic,
      level: s.level,
      targetLanguage: s.targetLanguage,
      nativeLanguage: s.nativeLanguage,
      duration: s.duration,
      status: s.status,
      createdAt: s.createdAt.toISOString(),
      overallScore: metrics?.overallScore ?? null,
      grammarScore: metrics?.grammarScore ?? null,
      vocabScore: metrics?.vocabScore ?? null,
      pronunciationScore: metrics?.pronunciationScore ?? null,
      fluencyScore: metrics?.fluencyScore ?? null,
      summary: feedback?.summary ?? null,
      topWeakness: grammar?.topWeakness ?? null,
      topUpgrade: upgrades[0]
        ? { original: upgrades[0].original, better: upgrades[0].better }
        : null,
      mistakesCount: mistakes.length,
      vocabUpgradesCount: upgrades.length,
      isReady,
      tutorExerciseId: ex?.id ?? null,
      tutorExerciseStatus:
        (ex?.status as UserReviewListItem["tutorExerciseStatus"]) ?? null,
      hasUserReviewed: Boolean(rev?.hasUserReviewed),
    };
  });
}

export async function getConversationReview(
  sessionId: string,
  userId: string,
): Promise<{
  found: boolean;
  isBaking: boolean;
  isFailed: boolean;
  data: (ReviewApiResponse & { bookImageChallenge?: BookImageReviewSummary | null }) | null;
}> {
  const session = await prisma.freestyleSession.findFirst({
    where: {
      id: sessionId,
      userId,
      isFoundation: false,
    },
    include: { review: true },
  });

  if (!session) {
    return { found: false, isBaking: false, isFailed: false, data: null };
  }

  if (!session.review || session.review.lambdaStatus === "PENDING") {
    return {
      found: true,
      isBaking: session.status === "REVIEW_PENDING",
      isFailed: false,
      data: null,
    };
  }

  if (session.review.lambdaStatus === "FAILED") {
    return { found: true, isBaking: false, isFailed: true, data: null };
  }

  const rawFeedback = (session.review.overallFeedback as any) || {};
  const rawOutro = rawFeedback.spriteOutro || null;

  let spriteOutro: SpriteOutro | null = null;
  if (rawOutro) {
    const [nativeAudioUrl, targetAudioUrl] = await Promise.all([
      safePresign(rawOutro.nativeAudioKey),
      safePresign(rawOutro.targetAudioKey),
    ]);
    spriteOutro = {
      spriteName: rawOutro.spriteName,
      nativeLine: rawOutro.nativeLine,
      targetLine: rawOutro.targetLine,
      nativeAudioUrl,
      targetAudioUrl,
    };
  }

  // Extract the Scene Snapshot turn from session.messages if an image was shown
  const rawMessages = Array.isArray(session.messages)
    ? (session.messages as any[])
    : [];
  let bookImageChallenge: BookImageReviewSummary | null = null;

  const userImgTurn = rawMessages.find(
    (m) => m?.role === "user" && m?.bookImage,
  );
  const aiImgTurn = rawMessages.find(
    (m) => m?.role === "assistant" && m?.bookImage,
  );
  const rawBookImg = userImgTurn?.bookImage || aiImgTurn?.bookImage || null;

  if (rawBookImg) {
    const freshImageUrl = await safePresign(
      rawBookImg.imageS3Key || rawBookImg.imageUrl,
    );
    bookImageChallenge = {
      pageNumber: Number(rawBookImg.pageNumber || 1),
      imageUrl: freshImageUrl,
      bookTitle: rawBookImg.bookTitle || session.topic || null,
      pageTextTarget: rawBookImg.pageTextTarget || null,
      vocabWord: rawBookImg.vocabWord || null,
      tutorPrompt: aiImgTurn?.text || null,
      userDescription: userImgTurn?.text || null,
      userTranslation: userImgTurn?.translation || null,
    };
  }

  const reviewData: ReviewData = {
    metrics: session.review.metrics as unknown as ReviewData["metrics"],
    mistakes:
      (session.review.mistakes as unknown as ReviewData["mistakes"]) || [],
    overallFeedback: rawFeedback as ReviewData["overallFeedback"],
    grammarAnalysis:
      (session.review
        .grammarAnalysis as unknown as ReviewData["grammarAnalysis"]) ??
      undefined,
    vocabUpgrades:
      (session.review
        .vocabUpgrades as unknown as ReviewData["vocabUpgrades"]) ?? undefined,
    spriteOutro,
  };

  return {
    found: true,
    isBaking: false,
    isFailed: false,
    data: {
      session: {
        id: session.id,
        nativeLanguage: session.nativeLanguage,
        targetLanguage: session.targetLanguage,
        level: session.level,
        mode: session.mode,
        topic: session.topic,
        duration: session.duration,
      },
      review: reviewData,
      trickyWords: extractTrickyWords(session.messages),
      bookImageChallenge,
    },
  };
}