// app/actions/spoon-sheet-actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { LevelBand, SheetType, SystemTaskType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";
import { lambda, createCommand } from "@/lib/aws/lambda";

const APP_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "https://spoonacademy.com";

function normalizeLanguageName(
  raw?: string | null,
  fallback = "English",
): string {
  if (!raw) return fallback;
  const v = raw.trim().toLowerCase();
  if (v === "english" || v.startsWith("en")) return "English";
  if (v === "french" || v.startsWith("fr")) return "French";
  if (v === "spanish" || v.startsWith("es")) return "Spanish";
  return raw;
}

function mapRawLevelBand(raw?: string | null): LevelBand {
  const v = (raw || "").trim().toLowerCase();
  if (v === "zero") return LevelBand.ZERO;
  if (v === "beginner") return LevelBand.BEGINNER;
  if (v === "intermediate" || v === "advanced") return LevelBand.INTERMEDIATE;
  return LevelBand.ZERO;
}

async function resolveUserLevelBand(
  userId: string,
  targetLanguage: string,
): Promise<LevelBand> {
  const profiles = await prisma.languageProfile.findMany({
    where: { userId },
    select: {
      languageCode: true,
      levelBand: true,
      _count: { select: { wordStats: true } },
    },
  });

  const matching = profiles
    .filter(
      (p) =>
        normalizeLanguageName(p.languageCode, "").toLowerCase() ===
        targetLanguage.toLowerCase(),
    )
    .sort((a, b) => b._count.wordStats - a._count.wordStats);

  return mapRawLevelBand(matching[0]?.levelBand);
}

async function resolveS3Key(key?: string | null): Promise<string | null> {
  if (!key) return null;
  if (key.startsWith("http://") || key.startsWith("https://")) return key;
  try {
    return await getPresignedImageUrl(key);
  } catch {
    return null;
  }
}

const SHEET_INCLUDE = {
  verbMeta: true,
  bookMeta: true,
  results: {
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          image: true,
          avatarUrl: true,
          username: true,
          displayUsername: true,
        },
      },
    },
  },
} as const;

export async function getAllSheets() {
  const sessionUser = await requireUser();

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      nativeLanguage: true,
      targetLanguage: true,
      spriteProfile: {
        select: {
          nativeLanguage: true,
          targetLanguage: true,
        },
      },
    },
  });

  const nativeLanguage = normalizeLanguageName(
    dbUser?.spriteProfile?.nativeLanguage || dbUser?.nativeLanguage,
    "English",
  );

  const targetLanguage = normalizeLanguageName(
    dbUser?.spriteProfile?.targetLanguage || dbUser?.targetLanguage,
    "French",
  );

  const [userLevelBand, allSheets] = await Promise.all([
    resolveUserLevelBand(sessionUser.id, targetLanguage),
    prisma.spoonSheet.findMany({
      where: {
        nativeLanguage: { equals: nativeLanguage, mode: "insensitive" },
        targetLanguage: { equals: targetLanguage, mode: "insensitive" },
      },
      orderBy: [{ orderIndex: "asc" }, { createdAt: "desc" }],
      include: SHEET_INCLUDE,
    }),
  ]);

  const scopedSheets = allSheets.filter(
    (s) =>
      !s.key?.startsWith("MILESTONE:usr_") &&
      (!s.key?.startsWith("MILESTONE:") ||
        s.key.startsWith(`MILESTONE:${sessionUser.id}:`)),
  );

  const verbBestByTarget = new Map<string, (typeof scopedSheets)[number]>();
  const nonVerbSheets: typeof scopedSheets = [];

  for (const s of scopedSheets) {
    if (s.type !== SheetType.VERBS) {
      nonVerbSheets.push(s);
      continue;
    }

    const verbKey =
      [...(s.targets || [])]
        .map((t) => t.toLowerCase().trim())
        .sort()
        .join("|") || s.id;

    const existing = verbBestByTarget.get(verbKey);
    const rank = (sheet: typeof s) => {
      if (sheet.levelBand === userLevelBand && sheet.status === "READY") return 4;
      if (sheet.levelBand === userLevelBand) return 3;
      if (sheet.levelBand === null && sheet.status === "READY") return 2;
      if (sheet.status === "READY") return 1;
      return 0;
    };

    if (!existing || rank(s) > rank(existing)) {
      verbBestByTarget.set(verbKey, s);
    }
  }

  const visibleSheets = [
    ...Array.from(verbBestByTarget.values()).sort(
      (a, b) => (a.orderIndex ?? 999) - (b.orderIndex ?? 999),
    ),
    ...nonVerbSheets,
  ];

  return Promise.all(
    visibleSheets.map(async (s) => {
      const coverImages = (
        await Promise.all((s.coverImageKeys || []).map((k) => resolveS3Key(k)))
      ).filter((u): u is string => Boolean(u));

      return { ...s, coverImages };
    }),
  );
}

export type UserSheets = Awaited<ReturnType<typeof getAllSheets>>;

export async function getSheet(sheetId: string) {
  const sessionUser = await requireUser();

  const [requestedSheet, spriteProfile] = await Promise.all([
    prisma.spoonSheet.findUnique({
      where: { id: sheetId },
      include: SHEET_INCLUDE,
    }),
    prisma.spriteProfile.findUnique({
      where: { userId: sessionUser.id },
      select: { energy: true },
    }),
  ]);

  if (!requestedSheet) return null;

  let sheet = requestedSheet;

  // Always serve the user's matching levelBand for VERBS sheets
  if (sheet.type === SheetType.VERBS && sheet.targets.length > 0) {
    const userLevelBand = await resolveUserLevelBand(
      sessionUser.id,
      normalizeLanguageName(sheet.targetLanguage, "French"),
    );

    if (sheet.levelBand !== userLevelBand) {
      const matchedBandSheet = await prisma.spoonSheet.findFirst({
        where: {
          type: SheetType.VERBS,
          status: "READY",
          nativeLanguage: { equals: sheet.nativeLanguage, mode: "insensitive" },
          targetLanguage: { equals: sheet.targetLanguage, mode: "insensitive" },
          levelBand: userLevelBand,
          targets: { equals: sheet.targets },
        },
        include: SHEET_INCLUDE,
      });

      if (matchedBandSheet) {
        sheet = matchedBandSheet;
      }
    }
  }

  const pageUrls = (
    await Promise.all((sheet.pageKeys || []).map((k) => resolveS3Key(k)))
  ).filter((u): u is string => Boolean(u));

  const userResult =
    sheet.results.find((r) => r.userId === sessionUser.id) ?? null;

  const todayKey = new Date().toISOString().slice(0, 10);
  const resObj = (userResult?.result ?? {}) as Record<string, any>;
  const voiceSecondsUsedToday =
    resObj.voiceBudgetDate === todayKey
      ? Math.max(0, Number(resObj.voiceSecondsUsed || 0))
      : 0;

  return {
    ...sheet,
    pageUrls,
    currentUserId: sessionUser.id,
    userResult,
    spriteEnergy: spriteProfile?.energy ?? 0,
    voiceSecondsUsedToday,
  };
}

export type UserSheet = Awaited<ReturnType<typeof getSheet>>;

export async function completeSpoonSheet(input: {
  sheetId: string;
  answers?: Record<string, string>;
  uploadedFileNames?: string[];
  score?: number;
  total?: number;
  aiShared?: boolean;
  aiReviewFinished?: boolean;
  markCompleted?: boolean;
  touch1Done?: boolean;
  touch2Done?: boolean;
}) {
  const sessionUser = await requireUser();

  const existing = await prisma.sheetResult.findUnique({
    where: {
      userId_sheetId: {
        userId: sessionUser.id,
        sheetId: input.sheetId,
      },
    },
    select: { isCompleted: true, photoVerified: true, result: true },
  });

  const prevResult =
    existing?.result && typeof existing.result === "object"
      ? (existing.result as Record<string, unknown>)
      : {};

  const nowCompleted = Boolean(existing?.isCompleted || input.markCompleted);

  const resultPayload = {
    ...prevResult,
    ...(input.answers ? { answers: input.answers } : {}),
    ...(input.score !== undefined ? { digitalScore: input.score } : {}),
    ...(input.total !== undefined ? { digitalTotal: input.total } : {}),
    aiShared: Boolean(input.aiShared ?? prevResult.aiShared),
    aiReviewFinished: Boolean(
      input.aiReviewFinished ?? prevResult.aiReviewFinished,
    ),
    touch1Done: Boolean(input.touch1Done ?? prevResult.touch1Done),
    touch2Done: Boolean(input.touch2Done ?? prevResult.touch2Done),
    ...(nowCompleted
      ? {
          completedAt:
            (prevResult.completedAt as string) || new Date().toISOString(),
        }
      : {}),
  };

  const saved = await prisma.sheetResult.upsert({
    where: {
      userId_sheetId: {
        userId: sessionUser.id,
        sheetId: input.sheetId,
      },
    },
    update: {
      isCompleted: nowCompleted,
      result: resultPayload,
    },
    create: {
      userId: sessionUser.id,
      sheetId: input.sheetId,
      isCompleted: nowCompleted,
      photoVerified: false,
      result: resultPayload,
    },
  });

  // Sync touch/completion state across all levelBand rows for this verb so Hub pathing never locks
  const sourceSheet = await prisma.spoonSheet.findUnique({
    where: { id: input.sheetId },
    select: {
      type: true,
      nativeLanguage: true,
      targetLanguage: true,
      targets: true,
    },
  });

  if (
    sourceSheet?.type === SheetType.VERBS &&
    sourceSheet.targets.length > 0
  ) {
    const siblingBands = await prisma.spoonSheet.findMany({
      where: {
        id: { not: input.sheetId },
        type: SheetType.VERBS,
        nativeLanguage: {
          equals: sourceSheet.nativeLanguage,
          mode: "insensitive",
        },
        targetLanguage: {
          equals: sourceSheet.targetLanguage,
          mode: "insensitive",
        },
        targets: { equals: sourceSheet.targets },
      },
      select: { id: true },
    });

    await Promise.all(
      siblingBands.map(async (sib) => {
        const sibExisting = await prisma.sheetResult.findUnique({
          where: {
            userId_sheetId: { userId: sessionUser.id, sheetId: sib.id },
          },
          select: { isCompleted: true, result: true },
        });
        const sibPrev =
          sibExisting?.result && typeof sibExisting.result === "object"
            ? (sibExisting.result as Record<string, unknown>)
            : {};
        const sibCompleted = Boolean(sibExisting?.isCompleted || nowCompleted);
        const sibPayload = {
          ...sibPrev,
          aiShared: Boolean(resultPayload.aiShared || sibPrev.aiShared),
          aiReviewFinished: Boolean(
            resultPayload.aiReviewFinished || sibPrev.aiReviewFinished,
          ),
          touch1Done: Boolean(resultPayload.touch1Done || sibPrev.touch1Done),
          touch2Done: Boolean(resultPayload.touch2Done || sibPrev.touch2Done),
          ...(sibCompleted
            ? {
                completedAt:
                  (sibPrev.completedAt as string) || new Date().toISOString(),
              }
            : {}),
        };

        await prisma.sheetResult.upsert({
          where: {
            userId_sheetId: { userId: sessionUser.id, sheetId: sib.id },
          },
          update: { isCompleted: sibCompleted, result: sibPayload },
          create: {
            userId: sessionUser.id,
            sheetId: sib.id,
            isCompleted: sibCompleted,
            photoVerified: false,
            result: sibPayload,
          },
        });
        revalidatePath(`/sheets/${sib.id}`);
      }),
    );
  }

  revalidatePath("/sheets");
  revalidatePath(`/sheets/${input.sheetId}`);
  revalidatePath("/learning-hub");

  return {
    ok: true,
    resultId: saved.id,
    isCompleted: saved.isCompleted,
  };
}

export async function createMilestoneSheet(input: {
  courseId: string;
  milestoneIndex: number;
  milestoneTheme: string;
  confidence: "nailed" | "shaky" | "tough";
  focusArea: "verbs" | "phrases" | "speaking";
  sheetSize: "mini" | "full";
}) {
  const sessionUser = await requireUser();
  const mIdx = Math.max(1, Number(input.milestoneIndex) || 1);
  const startDay = (mIdx - 1) * 3 + 1;

  const [course, lessons, bossStage] = await Promise.all([
    prisma.foundationCourse.findUnique({
      where: { id: input.courseId },
      select: {
        id: true,
        nativeLanguage: true,
        targetLanguage: true,
        isHardMode: true,
      },
    }),
    prisma.foundationLesson.findMany({
      where: {
        foundationCourseId: input.courseId,
        orderIndex: { in: [startDay, startDay + 1, startDay + 2] },
      },
      orderBy: { orderIndex: "asc" },
      select: {
        orderIndex: true,
        title: true,
        grammarContent: true,
        lessonHandoff: true,
      },
    }),
    prisma.foundationBossStage.findUnique({
      where: {
        foundationCourseId_milestoneIndex: {
          foundationCourseId: input.courseId,
          milestoneIndex: mIdx,
        },
      },
      select: { score: true, scenarioData: true },
    }),
  ]);

  const rawNativeLang = course?.nativeLanguage || "en-US";
  const rawTargetLang = course?.targetLanguage || "fr-FR";
  const nativeLanguage = normalizeLanguageName(rawNativeLang, "English");
  const targetLanguage = normalizeLanguageName(rawTargetLang, "French");

  const langProfile = await prisma.languageProfile.findUnique({
    where: {
      userId_languageCode: {
        userId: sessionUser.id,
        languageCode: rawTargetLang,
      },
    },
    select: { id: true },
  });

  const weakWordRows = langProfile
    ? await prisma.wordStat.findMany({
        where: {
          languageProfileId: langProfile.id,
          OR: [{ tappedWrong: { gt: 0 } }, { avgSpokenScore: { lt: 78 } }],
        },
        orderBy: [{ tappedWrong: "desc" }, { avgSpokenScore: "asc" }],
        take: 6,
        select: { word: true, translation: true, avgSpokenScore: true },
      })
    : [];

  const spoonsPayload = lessons.map((l) => {
    const gc = (l.grammarContent ?? {}) as Record<string, any>;
    const lh = (l.lessonHandoff ?? {}) as Record<string, any>;
    return {
      spoonNumber: l.orderIndex,
      title: l.title || lh.theme || `Spoon ${l.orderIndex}`,
      targetSentence: gc.targetSentence || lh.targetSentence || "",
      nativeSentence: gc.nativeSentence || "",
      taughtChunks: Array.isArray(lh.taughtChunks) ? lh.taughtChunks : [],
    };
  });

  const targets = Array.from(
    new Set(
      spoonsPayload
        .flatMap((s) =>
          s.taughtChunks.length > 0 ? s.taughtChunks : [s.targetSentence],
        )
        .filter(Boolean),
    ),
  ).slice(0, 6);

  const sheetKey = `MILESTONE:${sessionUser.id}:m${mIdx}`;
  const title = `Milestone ${mIdx} Recap: ${input.milestoneTheme}`;

  const sheet = await prisma.spoonSheet.upsert({
    where: { key: sheetKey },
    update: {
      status: "PENDING",
      type: SheetType.MILESTONE,
      title,
      targets: targets.length > 0 ? targets : [input.milestoneTheme],
      nativeLanguage,
      targetLanguage,
      pageKeys: [],
      content: {
        schemaVersion: "v2_json",
        questionnaire: {
          confidence: input.confidence,
          focusArea: input.focusArea,
          sheetSize: input.sheetSize,
        },
      },
    },
    create: {
      key: sheetKey,
      title,
      type: SheetType.MILESTONE,
      nativeLanguage,
      targetLanguage,
      targets: targets.length > 0 ? targets : [input.milestoneTheme],
      status: "PENDING",
      pageKeys: [],
      content: {
        schemaVersion: "v2_json",
        questionnaire: {
          confidence: input.confidence,
          focusArea: input.focusArea,
          sheetSize: input.sheetSize,
        },
      },
    },
  });

  const systemTask = await prisma.systemTask.create({
    data: {
      type: SystemTaskType.SHEET_GENERATION,
      status: "PENDING",
    },
  });

  const webhookUrl = `${APP_BASE_URL}/api/webhooks/system-tasks/${systemTask.id}`;

  const lambdaPayload = {
    taskId: systemTask.id,
    sheetId: sheet.id,
    key: sheetKey,
    sheetType: "MILESTONE",
    targets: targets.length > 0 ? targets : [input.milestoneTheme],
    targetLanguage,
    nativeLanguage,
    pageCount: 2,
    forceRegenerate: true,
    webhookUrl,
    contextData: {
      milestoneIndex: mIdx,
      milestoneTheme: input.milestoneTheme,
      isHardMode: Boolean(course?.isHardMode),
      confidence: input.confidence,
      focusArea: input.focusArea,
      sheetSize: input.sheetSize,
      bossScore: bossStage?.score ?? null,
      spoons: spoonsPayload,
      weakWords: weakWordRows,
    },
  };

  try {
    await lambda.send(
      createCommand({
        functionName: "spoon-sheet-builder",
        payload: lambdaPayload,
        invocationType: "Event",
      }),
    );
  } catch (err: any) {
    await prisma.$transaction([
      prisma.spoonSheet.update({
        where: { id: sheet.id },
        data: { status: "FAILED" },
      }),
      prisma.systemTask.update({
        where: { id: systemTask.id },
        data: { status: "FAILED", error: err?.message || "Invoke failed" },
      }),
    ]);
    throw err;
  }

  revalidatePath("/sheets");
  return { ok: true, sheetId: sheet.id, taskId: systemTask.id };
}