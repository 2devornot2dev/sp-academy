import { prisma } from "@/lib/prisma"

export async function getAllSheets() {
  const sheets = await prisma.spoonSheet.findMany()

  return sheets
}

export type UserSheets = Awaited<ReturnType<typeof getAllSheets>>


export async function getSheet(sheetId: string) {
  const sheet = await prisma.spoonSheet.findUnique({
    where: { id: sheetId },
    include: {
      user: {
        select: {
          firstName: true,
          avatarUrl: true,
          username: true,
          image: true
        }
      }
    },
  })

  return sheet
}

export type UserSheet = Awaited<ReturnType<typeof getSheet>>