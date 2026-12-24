// app/(dashboard)/conversation/page.tsx
import { getUserLanguage } from "@/app/actions/get-user-language";
import FreestyleWrapper, {
  type LastReadBookInfo,
} from "@/components/freestyle/freestyle-wrapper";
import { requireUser } from "@/lib/auth-guard";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { prisma } from "@/lib/prisma";
import { getFreestyleRedisState, getStartOfToday } from "@/lib/upstash";

export const dynamic = "force-dynamic";

function mapBookLevelToFreestyleLevel(
  raw?: string | null,
): "ZERO" | "EASY" | "MEDIUM" | "FLUENT" {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "zero" || val === "a0" || val === "0" || val === "starter") {
    return "ZERO";
  }
  if (val === "beginner" || val === "easy" || val === "a1") {
    return "EASY";
  }
  if (
    val === "intermediate" ||
    val === "medium" ||
    val === "a2" ||
    val === "b1" ||
    val === "b2"
  ) {
    return "MEDIUM";
  }
  if (val === "advanced" || val === "fluent" || val === "c1" || val === "c2") {
    return "FLUENT";
  }
  return "EASY";
}

export default async function ConversationPage() {
  const user = await requireUser();
  const startOfToday = getStartOfToday();

  const [
    { lang },
    entitlements,
    redisState,
    todaySessions,
    totalReviewsCount,
    readBooks,
  ] = await Promise.all([
    getUserLanguage(user.id),
    getUserEntitlements(user.id),
    getFreestyleRedisState(user.id),
    prisma.freestyleSession.findMany({
      where: {
        userId: user.id,
        status: { in: ["REVIEW_PENDING", "REVIEWED"] },
        createdAt: { gte: startOfToday },
        isFoundation: false,
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.freestyleSession.count({
      where: {
        userId: user.id,
        status: { in: ["REVIEW_PENDING", "REVIEWED"] },
        isFoundation: false,
      },
    }),
    prisma.spoonBook.findMany({
      where: {
        isPublished: true,
        progress: { some: { userId: user.id } },
      },
      include: {
        character: true,
        progress: {
          where: { userId: user.id },
          orderBy: { updatedAt: "desc" },
          take: 1,
        },
      },
    }),
  ]);

  const defaultNative = lang?.nativeLanguage ?? "ENGLISH";
  const defaultTarget = lang?.targetLanguage ?? "fr-FR";

  // Resolve the user's most recently read book
  let lastReadBook: LastReadBookInfo | null = null;
  if (readBooks.length > 0) {
    const sorted = [...readBooks].sort((a, b) => {
      const aTime = a.progress[0]?.updatedAt?.getTime() ?? 0;
      const bTime = b.progress[0]?.updatedAt?.getTime() ?? 0;
      return bTime - aTime;
    });

    const latestBook = sorted[0];
    const prog = latestBook.progress[0];
    const translations = (latestBook.translations || {}) as Record<string, any>;
    const activeEdition =
      translations[defaultTarget] ||
      translations["fr-FR"] ||
      translations[Object.keys(translations)[0]];

    const totalPages =
      activeEdition?.pages?.length || latestBook.pageImageS3Keys?.length || 8;
    const completedCheckpoints = Array.isArray(prog?.completedCheckpoints)
      ? (prog.completedCheckpoints as number[])
      : [];
    const isCompleted =
      Boolean(prog?.hasRead || prog?.completedAt) ||
      completedCheckpoints.length >= totalPages;

    const rawLevel =
      latestBook.levelBand || latestBook.character?.levelBand || "beginner";

    lastReadBook = {
      id: latestBook.id,
      slug: latestBook.slug,
      title: activeEdition?.title || latestBook.slug,
      synopsis: activeEdition?.synopsis || "",
      characterName:
        latestBook.character?.name || latestBook.characterName || "Spoon Story",
      characterAvatarUrl:
        latestBook.character?.avatarUrl || latestBook.characterAvatarUrl || "",
      episodeNumber: latestBook.episodeNumber ?? null,
      rawLevelBand: rawLevel,
      level: mapBookLevelToFreestyleLevel(rawLevel),
      isCompleted,
      currentPage: prog?.currentPage ?? 0,
      totalPages,
    };
  }

  const cooldownMs = entitlements.freestyleCooldownSeconds * 1000;

  let initialCooldown: {
    sessionId: string;
    remainingSeconds: number;
  } | null = null;

  if (cooldownMs > 0) {
    if (redisState.cooldownSessionId && redisState.cooldownSecondsLeft > 0) {
      initialCooldown = {
        sessionId: redisState.cooldownSessionId,
        remainingSeconds: redisState.cooldownSecondsLeft,
      };
    } else if (todaySessions[0]) {
      const latest = todaySessions[0];
      const endedMs = new Date(latest.updatedAt ?? latest.createdAt).getTime();
      const elapsedMs = Date.now() - endedMs;
      if (elapsedMs < cooldownMs) {
        initialCooldown = {
          sessionId: latest.id,
          remainingSeconds: Math.max(
            1,
            Math.ceil((cooldownMs - elapsedMs) / 1000),
          ),
        };
      }
    }
  }

  const dailySessionsUsed = todaySessions.length;

  return (
    <div className="flex h-full min-h-0 flex-1 w-full flex-col bg-slate-100 transition-colors duration-300 dark:bg-zinc-950">
      <FreestyleWrapper
        userId={user.id}
        userName={user.firstName}
        defaultNative={defaultNative}
        defaultTarget={defaultTarget}
        initialCooldown={initialCooldown}
        dailySessionsUsed={dailySessionsUsed}
        dailySessionsMax={entitlements.dailyFreestyleMax}
        cooldownSeconds={entitlements.freestyleCooldownSeconds}
        isTrial={entitlements.isTrial}
        reviewsCount={totalReviewsCount}
        lastReadBook={lastReadBook}
      />
    </div>
  );
}