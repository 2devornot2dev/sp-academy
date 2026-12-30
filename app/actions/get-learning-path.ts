// app/actions/get-learning-path.ts
"use server";
import { LevelBand } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";
import { getFreestyleRedisState, getStartOfToday } from "@/lib/upstash";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import {
  MAX_COURSE_MILESTONES,
  MAX_COURSE_SPOONS,
} from "@/lib/foundation/curriculum-limits";

type VisualContent = { imageS3Key?: string; altText?: string } | null;

export type HydratedSheetTouch = {
  sheetId: string;
  touch: 1 | 2 | 3;
  milestoneIndex: number;
  verb: string;
  meaning: string;
  tense: string;
  title: string;
  imageUrl: string | null;
  rows: Array<{ subject: string; conjugation: string; translation: string }>;
  passed: boolean;
};

type BossScenarioData = {
  boss?: {
    name?: string;
    persona?: string;
    appearance?: string;
    introMessage?: string;
    sceneDescription?: string;
    coverUrl?: string;
    avatar?: {
      default?: string;
      happy?: string;
      sad?: string;
      angry?: string;
      confused?: string;
    };
  };
  rules?: {
    passingScore?: number;
    totalExercises?: number;
  };
  title?: string;
  setting?: string;
  description?: string;
  aiRole?: string;
  objective?: string;
  coverUrl?: string;
  coverS3Key?: string;
  imageS3Key?: string;
} | null;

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

async function safePresign(key?: string | null): Promise<string | null> {
  if (!key) return null;
  if (key.startsWith("http://") || key.startsWith("https://")) return key;
  try {
    return await getPresignedImageUrl(key);
  } catch {
    return null;
  }
}

async function hydrateTrack(
  course: {
    id: string;
    nativeLanguage: string;
    targetLanguage: string;
    createdAt: Date;
    lessons: Array<{
      id: string;
      title: string | null;
      orderIndex: number;
      visualContent: any;
      completedAt: Date | null;
      feedback: any;
      createdAt: Date;
    }>;
  },
  userId: string,
  userLevelBand: LevelBand,
  freestyleSessions: Array<{
    id: string;
    milestoneIndex: number | null;
    createdAt: Date;
  }>,
  hitDailyCap: boolean,
  isTrial: boolean,
) {
  if (!course) return null;

  const normNative = normalizeLanguageName(course.nativeLanguage, "English");
  const normTarget = normalizeLanguageName(course.targetLanguage, "French");

  const [bridges, bossStages, verbSheets, finalGraduation] = await Promise.all([
    prisma.foundationBridge.findMany({
      where: { foundationCourseId: course.id, userId },
      orderBy: { bridgeIndex: "asc" },
      select: {
        id: true,
        bridgeIndex: true,
        vocabMoment: true,
        passed: true,
        score: true,
        attempts: true,
        completedAt: true,
        createdAt: true,
      },
    }),
    prisma.foundationBossStage.findMany({
      where: { foundationCourseId: course.id, userId },
      select: {
        id: true,
        milestoneIndex: true,
        status: true,
        passed: true,
        targetLessonIds: true,
        targetBridgeIds: true,
        scenarioData: true,
        completedAt: true,
      },
    }),
    prisma.spoonSheet.findMany({
      where: {
        type: "VERBS",
        status: "READY",
        nativeLanguage: { equals: normNative, mode: "insensitive" },
        targetLanguage: { equals: normTarget, mode: "insensitive" },
      },
      include: {
        verbMeta: true,
        results: {
          where: { userId },
          take: 1,
        },
      },
    }),
     prisma.milestoneGraduation.findFirst({
      where: {
        foundationCourseId: course.id,
        userId,
        status: "READY",
        milestoneIndex: { gte: MAX_COURSE_MILESTONES },
      },
      orderBy: { milestoneIndex: "desc" },
      select: { id: true, milestoneIndex: true },
    }),
  ]);

  const bestSheetByMilestone = new Map<number, (typeof verbSheets)[number]>();
  const rankSheet = (s: (typeof verbSheets)[number]) => {
    if (s.levelBand === userLevelBand) return 3;
    if (s.levelBand === null) return 2;
    return 1;
  };

  for (const s of verbSheets) {
    const existing = bestSheetByMilestone.get(s.orderIndex);
    if (
      !existing ||
      rankSheet(s) > rankSheet(existing) ||
      (rankSheet(s) === rankSheet(existing) && s.updatedAt > existing.updatedAt)
    ) {
      bestSheetByMilestone.set(s.orderIndex, s);
    }
  }

  // On Trial, pin the "manger" / "comer" / "eat" verb sheet to Milestone 1 without disturbing Paid order
  if (isTrial) {
    const trialEatSheet = verbSheets
      .filter((s) =>
        (s.targets || []).some((t) =>
          /^(manger|comer|to eat|eat)$/i.test(t.trim()),
        ),
      )
      .sort((a, b) => rankSheet(b) - rankSheet(a))[0];

    if (trialEatSheet) {
      bestSheetByMilestone.set(1, trialEatSheet);
    }
  }

  const selectedVerbSheets = Array.from(bestSheetByMilestone.values());

  const resolvedSheetsByMilestone = new Map<
    number,
    {
      sheetId: string;
      verb: string;
      meaning: string;
      tense: string;
      title: string;
      singularImageUrl: string | null;
      pluralImageUrl: string | null;
      singularRows: Array<{
        subject: string;
        conjugation: string;
        translation: string;
      }>;
      pluralRows: Array<{
        subject: string;
        conjugation: string;
        translation: string;
      }>;
      touch1Done: boolean;
      touch2Done: boolean;
      touch3Done: boolean;
    }
  >();

  await Promise.all(
    selectedVerbSheets.map(async (s) => {
      const contentObj = (s.content ?? {}) as {
        tables?: Array<{
          rows?: Array<{
            subject?: string;
            conjugation?: string;
            translation?: string;
          }>;
        }>;
        verbIntros?: Array<{ meaning?: string; imageKey?: string }>;
      };

      const rawImg0 =
        s.coverImageKeys?.[0] || contentObj.verbIntros?.[0]?.imageKey || null;
      const rawImg1 =
        s.coverImageKeys?.[1] ||
        contentObj.verbIntros?.[1]?.imageKey ||
        rawImg0;

      const [singularImageUrl, pluralImageUrl] = await Promise.all([
        safePresign(rawImg0),
        safePresign(rawImg1),
      ]);

      const t1Rows = (contentObj.tables?.[0]?.rows || []).map((r) => ({
        subject: r.subject || "",
        conjugation: r.conjugation || "",
        translation: r.translation || "",
      }));
      const t2Rows = (contentObj.tables?.[1]?.rows || []).map((r) => ({
        subject: r.subject || "",
        conjugation: r.conjugation || "",
        translation: r.translation || "",
      }));

      const userRes = s.results?.[0];
      const resJson = (userRes?.result ?? {}) as Record<string, any>;
      const ansMap = (resJson.answers ?? {}) as Record<string, string>;

      const s1Answered = Object.keys(ansMap).filter(
        (k) => k.startsWith("s1_") && Boolean(ansMap[k]?.trim()),
      ).length;
      const s2Answered = Object.keys(ansMap).filter(
        (k) => k.startsWith("s2_") && Boolean(ansMap[k]?.trim()),
      ).length;

      const isFullyDone = Boolean(
        userRes?.isCompleted ||
          userRes?.photoVerified ||
          resJson.photoVerified ||
          resJson.completedAt,
      );
      const touch1Done = Boolean(
        isFullyDone || resJson.touch1Done || s1Answered >= 6,
      );
      const touch2Done = Boolean(
        isFullyDone || resJson.touch2Done || s2Answered >= 6,
      );

      const rawMeaning =
        s.verbMeta?.meanings?.[0] ||
        contentObj.verbIntros?.[0]?.meaning ||
        "";
      const cleanMeaning = rawMeaning.replace(/\s*\([^)]*\)/g, "").trim();

      const targetMilestone =
        isTrial && bestSheetByMilestone.get(1)?.id === s.id ? 1 : s.orderIndex;

      resolvedSheetsByMilestone.set(targetMilestone, {
        sheetId: s.id,
        verb: s.targets?.[0] || s.title,
        meaning: cleanMeaning,
        tense: s.verbMeta?.tense || "Présent",
        title: s.title,
        singularImageUrl,
        pluralImageUrl,
        singularRows: t1Rows.slice(0, 3),
        pluralRows: (t2Rows.length > 0 ? t2Rows : t1Rows.slice(3, 6)).slice(
          0,
          3,
        ),
        touch1Done,
        touch2Done,
        touch3Done: isFullyDone,
      });
    }),
  );

  const bridgeByIndex = new Map(bridges.map((b) => [b.bridgeIndex, b]));

  const resolvedBossStages = await Promise.all(
    bossStages.map(async (b) => {
      const scenario = b.scenarioData as unknown as BossScenarioData;

      const rawCover =
        scenario?.boss?.coverUrl ??
        (b as any).coverUrl ??
        (b as any).coverS3Key ??
        scenario?.coverUrl ??
        scenario?.coverS3Key ??
        scenario?.imageS3Key ??
        null;

      const rawAvatar = scenario?.boss?.avatar?.default ?? null;

      const [presignedCover, presignedAvatar] = await Promise.all([
        safePresign(rawCover),
        safePresign(rawAvatar),
      ]);

      const enrichedScenario: BossScenarioData = scenario
        ? {
            ...scenario,
            boss: scenario.boss
              ? {
                  ...scenario.boss,
                  coverUrl: presignedCover ?? scenario.boss.coverUrl,
                  avatar: scenario.boss.avatar
                    ? {
                        ...scenario.boss.avatar,
                        default:
                          presignedAvatar ?? scenario.boss.avatar.default,
                      }
                    : undefined,
                }
              : undefined,
          }
        : null;

      const mIndex = b.milestoneIndex ?? 1;
      const milestoneSessions = freestyleSessions.filter(
        (s) => s.milestoneIndex === mIndex && s.createdAt >= course.createdAt,
      );

      const freestyleUnlocked =
        isTrial ||
        Boolean(b.passed) ||
        milestoneSessions.length >= 1 ||
        hitDailyCap;

      return {
        ...b,
        coverUrl: presignedCover,
        avatarUrl: presignedAvatar,
        scenarioData: enrichedScenario,
        freestyleUnlocked,
        completedFreestyleCount: milestoneSessions.length,
        requiredFreestyleCount: 1,
      };
    }),
  );

  const bossByMilestoneIndex = new Map(
    resolvedBossStages.map((b) => [b.milestoneIndex, b]),
  );

  const lessons = await Promise.all(
    course.lessons.map(async ({ visualContent, ...lesson }) => {
      const visual = visualContent as unknown as VisualContent;
      const isMilestoneEnd = lesson.orderIndex % 3 === 0;
      const milestoneIndex = Math.ceil(lesson.orderIndex / 3);
      const touchNum = (((lesson.orderIndex - 1) % 3) + 1) as 1 | 2 | 3;

      const mSheet = resolvedSheetsByMilestone.get(milestoneIndex);
      const sheetTouch: HydratedSheetTouch | null = mSheet
        ? {
            sheetId: mSheet.sheetId,
            touch: touchNum,
            milestoneIndex,
            verb: mSheet.verb,
            meaning: mSheet.meaning,
            tense: mSheet.tense,
            title: mSheet.title,
            imageUrl:
              touchNum === 1
                ? mSheet.singularImageUrl
                : mSheet.pluralImageUrl || mSheet.singularImageUrl,
            rows: touchNum === 1 ? mSheet.singularRows : mSheet.pluralRows,
            passed:
              touchNum === 1
                ? mSheet.touch1Done
                : touchNum === 2
                  ? mSheet.touch2Done
                  : mSheet.touch3Done,
          }
        : null;

      return {
        ...lesson,
        imageUrl: await safePresign(visual?.imageS3Key),
        imageAlt: visual?.altText ?? null,
        bridge: bridgeByIndex.get(lesson.orderIndex) ?? null,
        sheetTouch,
        bossStage: isMilestoneEnd
          ? (bossByMilestoneIndex.get(milestoneIndex) ?? null)
          : null,
      };
    }),
  );

  let currentFocus: {
    type: "SPOON" | "BRIDGE" | "SHEET" | "BOSS";
    data: (typeof lessons)[0];
  } | null = null;
  let nextLocked: {
    type: "SPOON" | "BRIDGE" | "SHEET" | "BOSS";
    data: (typeof lessons)[0];
  } | null = null;

  // Inside hydrateTrack, right at the start of the `for (let i = 0; i < lessons.length; i++)` loop:
  for (let i = 0; i < lessons.length; i++) {
    const lesson = lessons[i];

    // Ignore orphan unbuilt stub rows created past the 22-milestone (66-spoon) cap
    if (
      lesson.orderIndex > MAX_COURSE_SPOONS &&
      !lesson.completedAt &&
      !lesson.title &&
      !lesson.imageUrl
    ) {
      continue;
    }

    if (!lesson.completedAt) {
      currentFocus = { type: "SPOON", data: lesson };
      nextLocked = { type: "BRIDGE", data: lesson };
      break;
    }

    if (!lesson.bridge || !lesson.bridge.passed) {
      currentFocus = { type: "BRIDGE", data: lesson };
      nextLocked = lesson.sheetTouch
        ? { type: "SHEET", data: lesson }
        : lesson.orderIndex % 3 === 0
          ? { type: "BOSS", data: lesson }
          : lessons[i + 1]
            ? { type: "SPOON", data: lessons[i + 1] }
            : null;
      break;
    }

    if (lesson.sheetTouch && !lesson.sheetTouch.passed) {
      currentFocus = { type: "SHEET", data: lesson };
      nextLocked =
        lesson.orderIndex % 3 === 0
          ? { type: "BOSS", data: lesson }
          : lessons[i + 1]
            ? { type: "SPOON", data: lessons[i + 1] }
            : null;
      break;
    }

    if (lesson.orderIndex % 3 === 0) {
      const boss = lesson.bossStage;
      if (!boss || boss.status === "BUILDING" || !boss.passed) {
        currentFocus = { type: "BOSS", data: lesson };
        nextLocked = lessons[i + 1]
          ? { type: "SPOON", data: lessons[i + 1] }
          : null;
        break;
      }
    }
  }

  return {
    courseId: course.id,
    lessons,
    currentFocus,
    nextLocked,
    finalGraduationId: finalGraduation?.id ?? null, // <-- ADD THIS
  };
}

export async function getLearningPath(userId: string) {
  const courses = await prisma.foundationCourse.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      targetLanguage: true,
      nativeLanguage: true,
      isHardMode: true,
      lessons: {
        orderBy: { orderIndex: "asc" },
        select: {
          visualContent: true,
          title: true,
          id: true,
          orderIndex: true,
          completedAt: true,
          feedback: true,
          createdAt: true,
        },
      },
      user: { select: { firstName: true, username: true, id: true } },
    },
  });

  const standardCourse = courses.find((c) => !c.isHardMode);
  const hardCourse = courses.find((c) => c.isHardMode);

  if (!standardCourse) return null;

  const [
    freestyleSessions,
    redisState,
    wordMatrix,
    allLangProfiles,
    entitlements,
  ] = await Promise.all([
    prisma.freestyleSession.findMany({
      where: {
        userId,
        status: { in: ["REVIEW_PENDING", "REVIEWED", "COMPLETED"] },
        isFoundation: false,
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        milestoneIndex: true,
        createdAt: true,
      },
    }),
    getFreestyleRedisState(userId),
    prisma.languageProfile.findUnique({
      where: {
        userId_languageCode: {
          userId,
          languageCode: standardCourse.targetLanguage,
        },
      },
      include: {
        wordStats: {
          orderBy: [
            { spokenAttempts: "desc" },
            { masteryScore: "desc" },
            { seenCount: "desc" },
          ],
        },
      },
    }),
    prisma.languageProfile.findMany({
      where: { userId },
      select: {
        languageCode: true,
        levelBand: true,
        _count: { select: { wordStats: true } },
      },
    }),
    getUserEntitlements(userId),
  ]);

  const normTarget = normalizeLanguageName(
    standardCourse.targetLanguage,
    "French",
  );
  const bestLangProfile = allLangProfiles
    .filter(
      (p) =>
        normalizeLanguageName(p.languageCode, "").toLowerCase() ===
        normTarget.toLowerCase(),
    )
    .sort((a, b) => b._count.wordStats - a._count.wordStats)[0];

  const userLevelBand = mapRawLevelBand(
    wordMatrix?.levelBand ?? bestLangProfile?.levelBand,
  );

  const startOfToday = getStartOfToday();
  const dailyFreestyleCount = freestyleSessions.filter(
    (s) => s.createdAt >= startOfToday,
  ).length;

  const standardTrack = await hydrateTrack(
    standardCourse,
    userId,
    userLevelBand,
    freestyleSessions,
    redisState.hitDailyCap,
    entitlements.isTrial,
  );
  const hardTrack = hardCourse
    ? await hydrateTrack(
        hardCourse,
        userId,
        userLevelBand,
        freestyleSessions,
        redisState.hitDailyCap,
        entitlements.isTrial,
      )
    : null;

  if (!standardTrack) return null;

  const allStats = wordMatrix?.wordStats ?? [];

  const topWord =
    allStats
      .filter((w) => w.wordType === "WORD")
      .sort(
        (a, b) =>
          b.spokenAttempts - a.spokenAttempts ||
          b.tappedCorrect - a.tappedCorrect ||
          b.seenCount - a.seenCount,
      )[0] ?? null;

  const topPhrase =
    allStats
      .filter((w) => w.wordType === "PHRASE")
      .sort(
        (a, b) =>
          b.spokenAttempts - a.spokenAttempts ||
          b.tappedCorrect - a.tappedCorrect ||
          b.seenCount - a.seenCount,
      )[0] ?? null;

  const spokenItems = allStats.filter(
    (w) => w.spokenAttempts > 0 && w.avgSpokenScore != null,
  );
  const avgPronunciation =
    spokenItems.length > 0
      ? Math.round(
          spokenItems.reduce((sum, w) => sum + (w.avgSpokenScore ?? 0), 0) /
            spokenItems.length,
        )
      : null;

  const avgMastery =
    allStats.length > 0
      ? Math.round(
          allStats.reduce((sum, w) => sum + (w.masteryScore ?? 0), 0) /
            allStats.length,
        )
      : null;

  const statusCounts = {
    MASTERED: allStats.filter((w) => w.status === "MASTERED").length,
    FAMILIAR: allStats.filter((w) => w.status === "FAMILIAR").length,
    LEARNING: allStats.filter((w) => w.status === "LEARNING").length,
    NEW: allStats.filter((w) => w.status === "NEW").length,
  };

  const matrixStats = {
    totalTracked: allStats.length,
    wordsCount: allStats.filter((w) => w.wordType === "WORD").length,
    phrasesCount: allStats.filter((w) => w.wordType === "PHRASE").length,
    totalSpokenAttempts: allStats.reduce((s, w) => s + w.spokenAttempts, 0),
    avgPronunciation,
    avgMastery,
    statusCounts,
    topWord: topWord
      ? {
          word: topWord.word,
          translation: topWord.translation,
          partOfSpeech: topWord.partOfSpeech,
          gender: topWord.grammaticalGender,
          spokenAttempts: topWord.spokenAttempts,
          avgSpokenScore: topWord.avgSpokenScore
            ? Math.round(topWord.avgSpokenScore)
            : null,
          seenCount: topWord.seenCount,
          status: topWord.status,
        }
      : null,
    topPhrase: topPhrase
      ? {
          word: topPhrase.word,
          translation: topPhrase.translation,
          partOfSpeech: topPhrase.partOfSpeech,
          spokenAttempts: topPhrase.spokenAttempts,
          avgSpokenScore: topPhrase.avgSpokenScore
            ? Math.round(topPhrase.avgSpokenScore)
            : null,
          seenCount: topPhrase.seenCount,
          status: topPhrase.status,
        }
      : null,
    recentWords: allStats.slice(0, 4).map((w) => ({
      word: w.word,
      translation: w.translation,
      wordType: w.wordType,
      status: w.status,
    })),
  };

  return {
    dailyFreestyleCount,
    standardTrack: {
      ...standardTrack,
      targetLanguage: standardCourse.targetLanguage,
      nativeLanguage: standardCourse.nativeLanguage,
      user: standardCourse.user,
    },
    hardTrack:
      hardTrack && hardCourse
        ? {
            ...hardTrack,
            targetLanguage: hardCourse.targetLanguage,
            nativeLanguage: hardCourse.nativeLanguage,
            user: hardCourse.user,
          }
        : null,
    matrix: wordMatrix
      ? {
          id: wordMatrix.id,
          userId: wordMatrix.userId,
          languageCode: wordMatrix.languageCode,
        }
      : null,
    matrixStats,
  };
}

export type LearningPathData = NonNullable<
  Awaited<ReturnType<typeof getLearningPath>>
>;

export type LearningPath = LearningPathData;

export type LearningTrack = LearningPathData["standardTrack"];