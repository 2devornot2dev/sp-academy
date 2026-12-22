// app/api/internal/seed-verb/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { SheetType, VerbCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  enqueueSingleSheetSeed,
  type SeedSheetJobPayload,
} from "@/lib/qstash";
import {
  findExistingMediaLockForVerb,
  seedSheet,
} from "@/lib/foundation/sheet-seeder";

const MAX_DEFERS = 40; // ~23 mins max wait before giving up
const IN_FLIGHT_WINDOW_MS = 3 * 60 * 1000; // ignore stuck PENDING older than 3m

async function handler(req: NextRequest) {
  const body = (await req.json()) as SeedSheetJobPayload;
  const {
    orderIndex,
    targets,
    targetLanguage,
    primaryNativeLanguage = "English",
    tense,
    summary,
    regularity,
    verbCategory = VerbCategory.CORE,
    pageCount = 2,
    levelBand,
    forceRegenerate = false,
    forceRegenerateMedia = false,
    lessonId,
    deferCount = 0,
  } = body;

  // Hard concurrency guard: if ANY sheet is actively generating right now, defer 35s
  const inFlight = await prisma.spoonSheet.count({
    where: {
      status: "PENDING",
      updatedAt: { gte: new Date(Date.now() - IN_FLIGHT_WINDOW_MS) },
    },
  });

  if (inFlight >= 1) {
    if (deferCount >= MAX_DEFERS) {
      return NextResponse.json(
        { ok: false, error: "Exceeded max defer attempts waiting for active sheet" },
        { status: 500 },
      );
    }

    await enqueueSingleSheetSeed(
      { ...body, deferCount: deferCount + 1 },
      { delay: "35s", skipDedup: true },
    );

    return NextResponse.json({
      ok: true,
      deferred: true,
      inFlight,
      deferCount: deferCount + 1,
    });
  }

  const mediaLock = await findExistingMediaLockForVerb(targetLanguage, targets);

  const result = await seedSheet({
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
  });

  return NextResponse.json({
    ok: true,
    reusedMediaLock: Boolean(mediaLock),
    result,
  });
}

export const POST = verifySignatureAppRouter(handler);