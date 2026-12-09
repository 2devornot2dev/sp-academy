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
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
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
  });

  return sheets;
}

export type UserSheets = Awaited<ReturnType<typeof getAllSheets>>;

export async function getSheet(sheetId: string) {
  const sessionUser = await requireUser();

  const sheet = await prisma.spoonSheet.findUnique({
    where: { id: sheetId },
    include: {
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
  });

  if (!sheet) return null;

  const pageUrls = (
    await Promise.all((sheet.pageKeys || []).map((k) => resolveS3Key(k)))
  ).filter((u): u is string => Boolean(u));

  const userResult =
    sheet.results.find((r) => r.userId === sessionUser.id) ?? null;

  return {
    ...sheet,
    pageUrls,
    currentUserId: sessionUser.id,
    userResult,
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
}) {
  const sessionUser = await requireUser();

  const existing = await prisma.sheetResult.findUnique({
    where: {
      userId_sheetId: {
        userId: sessionUser.id,
        sheetId: input.sheetId,
      },
    },
    select: { result: true },
  });

  const prevResult =
    existing?.result && typeof existing.result === "object"
      ? (existing.result as Record<string, unknown>)
      : {};

  const resultPayload = {
    ...prevResult,
    completedAt: new Date().toISOString(),
    answers: input.answers ?? {},
    uploadedFileNames: input.uploadedFileNames ?? [],
    score: input.score ?? null,
    total: input.total ?? null,
    aiShared: Boolean(input.aiShared),
  };

  const saved = await prisma.sheetResult.upsert({
    where: {
      userId_sheetId: {
        userId: sessionUser.id,
        sheetId: input.sheetId,
      },
    },
    update: {
      result: resultPayload,
    },
    create: {
      userId: sessionUser.id,
      sheetId: input.sheetId,
      result: resultPayload,
    },
  });

  revalidatePath("/sheets");
  revalidatePath(`/sheets/${input.sheetId}`);

  return {
    ok: true,
    resultId: saved.id,
  };
}