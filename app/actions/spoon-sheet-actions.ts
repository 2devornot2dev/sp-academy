import { prisma } from "@/lib/prisma";

export async function getAllSheets() {
  const sheets = await prisma.spoonSheet.findMany({
    include: {
      results: {
        include: {
          user: {
            select: {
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
