// app/actions/spoon-sheet-actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";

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

async function resolveS3Key(key?: string | null): Promise<string | null> {
  if (!key) return null;
  if (key.startsWith("http://") || key.startsWith("https://")) return key;
  try {
    return await getPresignedImageUrl(key);
  } catch {
    return null;
  }
}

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

  const sheets = await prisma.spoonSheet.findMany({
    where: {
      nativeLanguage: {
        equals: nativeLanguage,
        mode: "insensitive",
      },
      targetLanguage: {
        equals: targetLanguage,
        mode: "insensitive",
      },
      type: {
        in: ["VERBS", "BOOK"],
      },
    },
    orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
    include: {
      verbMeta: true,
      bookMeta: true,
      results: {
        where: { userId: sessionUser.id },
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
    },
  });

  // Resolve presigned cover image URLs for the Primary Hero Card
  const enriched = await Promise.all(
    sheets.map(async (sheet) => {
      const contentObj = (sheet.content ?? {}) as {
        verbIntros?: Array<{ imageKey?: string | null }>;
        verbImages?: Record<string, string>;
      };

      const rawImageKeys: string[] = [...(sheet.coverImageKeys || [])];
      if (rawImageKeys.length === 0 && Array.isArray(contentObj.verbIntros)) {
        for (const intro of contentObj.verbIntros) {
          if (intro?.imageKey) rawImageKeys.push(intro.imageKey);
        }
      }
      if (
        rawImageKeys.length === 0 &&
        contentObj.verbImages &&
        typeof contentObj.verbImages === "object"
      ) {
        Object.values(contentObj.verbImages).forEach((k) => {
          if (typeof k === "string" && k) rawImageKeys.push(k);
        });
      }
      if (rawImageKeys.length === 0 && sheet.pageKeys?.length) {
        rawImageKeys.push(sheet.pageKeys[0]);
      }

      const coverImages = (
        await Promise.all(
          Array.from(new Set(rawImageKeys))
            .slice(0, 2)
            .map((k) => resolveS3Key(k)),
        )
      ).filter((u): u is string => Boolean(u));

      return {
        ...sheet,
        coverImages,
      };
    }),
  );

  return enriched;
}

export type UserSheets = Awaited<ReturnType<typeof getAllSheets>>;

export async function getSheet(sheetId: string) {
  const sessionUser = await requireUser();

  const [sheet, spriteProfile] = await Promise.all([
    prisma.spoonSheet.findUnique({
      where: { id: sheetId },
      include: {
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
      },
    }),
    prisma.spriteProfile.findUnique({
      where: { userId: sessionUser.id },
      select: { energy: true },
    }),
  ]);

  if (!sheet) return null;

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
    select: {
      isCompleted: true,
      photoVerified: true,
      drillsCompleted: true,
      aiReviewCompleted: true,
      result: true,
    },
  });

  const prevResult =
    existing?.result && typeof existing.result === "object"
      ? (existing.result as Record<string, unknown>)
      : {};

  const nowCompleted = Boolean(existing?.isCompleted || input.markCompleted);
  const nowTouch1Done = Boolean(
    input.touch1Done ?? prevResult.touch1Done ?? nowCompleted,
  );
  const nowTouch2Done = Boolean(
    input.touch2Done ?? prevResult.touch2Done ?? nowCompleted,
  );
  const nowDrillsCompleted = Boolean(
    existing?.drillsCompleted ||
      (nowTouch1Done && nowTouch2Done) ||
      input.score !== undefined,
  );
  const nowAiReviewCompleted = Boolean(
    existing?.aiReviewCompleted ||
      input.markCompleted ||
      prevResult.aiReviewFinished,
  );

  const prevVoiceUsed = Number(prevResult.voiceSecondsUsed || 0);
  const voiceSecondsUsed =
    !nowCompleted && prevVoiceUsed >= 540 ? 0 : prevVoiceUsed;

  const resultPayload = {
    ...prevResult,
    voiceSecondsUsed,
    touch1Done: nowTouch1Done,
    touch2Done: nowTouch2Done,
    ...(input.answers ? { answers: input.answers } : {}),
    ...(input.score !== undefined ? { digitalScore: input.score } : {}),
    ...(input.total !== undefined ? { digitalTotal: input.total } : {}),
    aiShared: Boolean(input.aiShared ?? prevResult.aiShared),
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
      drillsCompleted: nowDrillsCompleted,
      aiReviewCompleted: nowAiReviewCompleted,
      result: resultPayload,
    },
    create: {
      userId: sessionUser.id,
      sheetId: input.sheetId,
      isCompleted: nowCompleted,
      drillsCompleted: nowDrillsCompleted,
      aiReviewCompleted: nowAiReviewCompleted,
      photoVerified: false,
      result: resultPayload,
    },
  });

  revalidatePath("/sheets");
  revalidatePath(`/sheets/${input.sheetId}`);
  revalidatePath("/learning-hub");
  revalidatePath("/dashboard");

  return {
    ok: true,
    resultId: saved.id,
    isCompleted: saved.isCompleted,
  };
}