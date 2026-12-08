// app/matrix/actions.ts
import { prisma } from "@/lib/prisma";

export async function getUserMatrix(userId: string) {
  // Clean up any ad-hoc freestyle review explanation rows that polluted WordStat
  await prisma.wordStat
    .deleteMany({
      where: {
        languageProfile: { userId },
        seenCount: { lte: 1 },
        heardCount: 0,
        tappedCorrect: 0,
        spokenAttempts: 0,
        OR: [
          { translation: { contains: "Try to pronounce" } },
          { translation: { contains: "is a natural way to" } },
          { translation: { contains: "Natives say" } },
          { translation: { contains: "For room numbers" } },
          { translation: { contains: "A clear way to" } },
          { translation: { contains: "explains the issue" } },
          { translation: { contains: "It sounded like" } },
        ],
      },
    })
    .catch(() => {});

  const matrix = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      languageProfiles: {
        select: {
          languageCode: true,
          wordStats: true,
        },
      },
    },
  });
  return matrix;
}