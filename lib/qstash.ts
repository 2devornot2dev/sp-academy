// lib/qstash.ts
import { Client } from "@upstash/qstash";
import type { LevelBand, VerbCategory } from "@prisma/client";

export const APP_BASE_URL =
  process.env.APP_BASE_URL || "https://spoonacademy.com";

export const qstash = new Client({
  token: process.env.QSTASH_TOKEN!,
  baseUrl: process.env.QSTASH_URL,
});

function safeId(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type SeedSheetJobPayload = {
  orderIndex: number;
  targets: string[];
  targetLanguage: string;
  primaryNativeLanguage?: string;
  tense: string;
  summary?: string;
  regularity?: string;
  verbCategory?: VerbCategory;
  pageCount?: number;
  levelBand: LevelBand;
  forceRegenerate?: boolean;
  forceRegenerateMedia?: boolean;
  lessonId?: string | null;
  deferCount?: number;
};

/**
 * Enqueues ONE single sheet into a strictly rate-limited QStash bucket (1 per 60s).
 */
export async function enqueueSingleSheetSeed(
  payload: SeedSheetJobPayload,
  opts?: { delay?: number | `${bigint}s`; skipDedup?: boolean },
) {
  const dedup =
    opts?.skipDedup || payload.forceRegenerate
      ? undefined
      : safeId(
          `seed-sheet-${payload.targetLanguage}-${payload.tense}-${payload.levelBand}-${payload.targets.join("-")}`,
        );

  const res = await qstash.publishJSON({
    url: `${APP_BASE_URL}/api/internal/seed-verb`,
    body: payload,
    retries: 3,
    ...(opts?.delay !== undefined ? { delay: opts.delay } : {}),
    ...(dedup ? { deduplicationId: dedup } : {}),
    flowControl: {
      key: "sheet-seed-serial",
      parallelism: 1,
      rate: 1,
      period: "60s",
    },
  });

  return {
    messageId: "messageId" in res ? res.messageId : null,
  };
}

/**
 * Called by handleSheetGeneration once an English sheet finishes READY and now has
 * reusable PNG+MP4 media. Enqueues each remaining levelBand as its OWN 1-sheet job.
 */
export async function enqueueLevelBandSiblings(input: {
  orderIndex: number;
  targets: string[];
  targetLanguage: string;
  tense: string;
  summary?: string | null;
  regularity?: string | null;
  verbCategory?: VerbCategory;
  completedLevelBand: LevelBand;
  allLevelBands?: LevelBand[];
  lessonId?: string | null;
}) {
  const allBands =
    input.allLevelBands ??
    (["ZERO", "BEGINNER", "INTERMEDIATE"] as LevelBand[]);
  const remainingBands = allBands.filter((b) => b !== input.completedLevelBand);
  if (remainingBands.length === 0) return [];

  const results: Array<{ messageId: string | null }> = [];
  for (const levelBand of remainingBands) {
    results.push(
      await enqueueSingleSheetSeed({
        orderIndex: input.orderIndex,
        targets: input.targets,
        targetLanguage: input.targetLanguage,
        primaryNativeLanguage: "English",
        tense: input.tense,
        summary: input.summary ?? undefined,
        regularity: input.regularity ?? undefined,
        verbCategory: input.verbCategory,
        levelBand,
        forceRegenerate: false,
        forceRegenerateMedia: false,
        lessonId: input.lessonId ?? null,
      }),
    );
  }
  return results;
}