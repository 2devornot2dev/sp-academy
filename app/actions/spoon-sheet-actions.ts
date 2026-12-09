// app/actions/spoon-sheet-actions.ts
"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";

function normalizeLanguageName(raw?: string | null, fallback = "English"): string {
  if (!raw) return fallback;
  const v = raw.trim().toLowerCase();
  if (v === "english" || v.startsWith("en")) return "English";
  if (v === "french" || v.startsWith("fr")) return "French";
  if (v === "spanish" || v.startsWith("es")) return "Spanish";
  return raw;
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

  return sheet;
}

export type UserSheet = Awaited<ReturnType<typeof getSheet>>;