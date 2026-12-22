// lib/qstash.ts
import { Client } from "@upstash/qstash";
import type { LevelBand, VerbCategory } from "@prisma/client";

export const APP_BASE_URL =
  process.env.APP_BASE_URL || "https://spoonacademy.com";

export const qstash = new Client({
  token: process.env.QSTASH_TOKEN!,
});

function safeId(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type SeedVerbJobPayload = {
  mode: "verb" | "levels";
  orderIndex: number;
  targets: string[];
  targetLanguage: string;
  primaryNativeLanguage?: string;
  tense: string;
  summary?: string;
  regularity?: string;
  verbCategory?: VerbCategory;
  pageCount?: number;
  levelBands: LevelBand[];
  forceRegenerate?: boolean;
  forceRegenerateMedia?: boolean;
  lessonId?: string | null;
};

/**
 * Enqueues a verb batch job.
 * If a READY sheet with media already exists, the route dispatches all levels immediately.
 * Otherwise it dispatches the first level (e.g. ZERO) and the webhook chains the rest with mediaLock.
 */
export async function enqueueVerbSeed(payload: SeedVerbJobPayload) {
  const dedup = safeId(
    `seed-${payload.mode}-${payload.targetLanguage}-${payload.tense}-${payload.targets.join("-")}-${payload.levelBands.join("-")}`,
  );

  return qstash.publishJSON({
    url: `${APP_BASE_URL}/api/internal/seed-verb`,
    body: payload,
    retries: 3,
    deduplicationId: dedup,
    flowControl: {
      key: "sheet-seed",
      parallelism: 2, // keep Replicate / LLM / DB pressure smooth
    },
  });
}

/**
 * Called by handleSheetGeneration once the primary native-language sheet (e.g. English ZERO)
 * finishes READY and now has a reusable PNG+MP4 mediaLock ($0 Replicate for remaining bands).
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
  const allBands = input.allLevelBands ?? (["ZERO", "BEGINNER", "INTERMEDIATE"] as LevelBand[]);
  const remainingBands = allBands.filter((b) => b !== input.completedLevelBand);
  if (remainingBands.length === 0) return null;

  return enqueueVerbSeed({
    mode: "levels",
    orderIndex: input.orderIndex,
    targets: input.targets,
    targetLanguage: input.targetLanguage,
    tense: input.tense,
    summary: input.summary ?? undefined,
    regularity: input.regularity ?? undefined,
    verbCategory: input.verbCategory,
    levelBands: remainingBands,
    forceRegenerate: false,
    forceRegenerateMedia: false,
    lessonId: input.lessonId ?? null,
  });
}