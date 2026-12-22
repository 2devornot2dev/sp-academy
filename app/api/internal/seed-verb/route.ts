// app/api/internal/seed-verb/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { LevelBand, SheetType, VerbCategory } from "@prisma/client";
import type { SeedVerbJobPayload } from "@/lib/qstash";
import {
  findExistingMediaLockForVerb,
  seedSheet,
} from "@/lib/foundation/sheet-seeder";

async function handler(req: NextRequest) {
  const body = (await req.json()) as SeedVerbJobPayload;
  const {
    mode,
    orderIndex,
    targets,
    targetLanguage,
    primaryNativeLanguage = "English",
    tense,
    summary,
    regularity,
    verbCategory = VerbCategory.CORE,
    pageCount = 2,
    levelBands,
    forceRegenerate = false,
    forceRegenerateMedia = false,
    lessonId,
  } = body;

  const mediaLock = await findExistingMediaLockForVerb(targetLanguage, targets);

  // If mediaLock already exists (or this is the follow-up "levels" job), dispatch all requested bands now.
  // Otherwise dispatch only the FIRST band (e.g. ZERO); its webhook will enqueue the remaining bands with mediaLock.
  const bandsToDispatch: LevelBand[] =
    mediaLock || mode === "levels" ? levelBands : [levelBands[0]];

  const results = await Promise.all(
    bandsToDispatch.map((levelBand) =>
      seedSheet({
        sheetType: SheetType.VERBS,
        levelBand,
        verbCategory,
        orderIndex,
        targetLanguage,
        nativeLanguage: primaryNativeLanguage,
        targets,
        summary,
        pageCount,
        lessonId: lessonId ?? undefined,
        forceRegenerate,
        forceRegenerateMedia: mediaLock ? false : forceRegenerateMedia,
        skipPending: !forceRegenerate,
        mediaLock,
        contextData: { tense, regularity, levelBand },
      }),
    ),
  );

  // Notice: we do NOT dispatch spanish->french here.
  // handleSheetGeneration already triggers sibling native-language sheets when English finishes READY.
  return NextResponse.json({
    ok: true,
    mode,
    reusedMediaLock: Boolean(mediaLock),
    dispatchedBands: bandsToDispatch,
    results,
  });
}

export const POST = verifySignatureAppRouter(handler);