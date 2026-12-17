// app/actions/get-home-dashboard.ts
"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { getCurriculumRoadmap } from "@/lib/curriculum/get-curriculum-roadmap";

export type WordSuperlativeItem = {
  word: string;
  translation: string;
  count: number;
  subLabel: string;
};

export type WordSuperlative = WordSuperlativeItem & {
  top3: WordSuperlativeItem[]; // [1st, 2nd, 3rd]
};

export interface UserProfileData {
  id: string;
  email: string;
  image: string | null;
  avatarUrl: string | null;
  username: string | null;
  firstName: string | null;
  displayUsername: string | null;
}

export interface HomeDashboardData {
  user: {
    id: string;
    firstName: string;
    name: string;
    avatarUrl: string | null;
    profile: UserProfileData | null;
  };
  languageCard: {
    courseId: string;
    nativeLanguage: string;
    targetLanguage: string;
    languageLabel: string;
    flag: string;
    rankTitle: string;
    tierNumber: number;
    spoonsCompleted: number;
    bridgesCompleted: number;
    bossesDefeated: number;
    totalWordsBanked: number;
    spokenResonanceAvg: number;
    currentMilestone: number;
    totalMilestones: number;
    currentMilestoneTopic: string | null;
    spoonsInCurrentCycle: number; // 0, 1, 2, or 3
    isStandardComplete: boolean;
    isHardTrackActive: boolean;
  };
  wordSuperlatives: {
    mostSeen: WordSuperlative | null;
    mostTapped: WordSuperlative | null;
    mostSpoken: WordSuperlative | null;
    mostHeard: WordSuperlative | null;
  };
  sprite: {
    name: string;
    slug: string;
    avatarUrl: string;
    energy: number;
    maxEnergy: number;
    isSnoozing: boolean;
  };
  upcoming: {
    focusType: "SPOON" | "BRIDGE" | "BOSS" | "HARD_MODE";
    title: string;
    href: string;
    ctaLabel: string;
    stepsUntilNextBoss: number;
    nextBossReward: string;
  };
}

const BOSS_UNLOCK_CATALOG = [
  "Storybook #1: The Midnight Ticket",
  "3-Round Mistake Repair Arcade",
  "Storybook #2: The Missing Croissant",
  "Bistro Regular Rank Emblem",
  "Storybook #3: Table for Two",
  "Street Conversationalist Frame",
  "VIP Immersion Vault",
  "Native Flow Certification",
];

const RANK_TITLES = [
  "Day-One Explorer",
  "Café Regular",
  "Street Survivor",
  "Bistro Conversationalist",
  "Fluent Navigator",
  "Local Insider",
  "Master Speaker",
];

function getLanguageMeta(code?: string | null) {
  const c = (code || "fr-FR").toLowerCase();
  if (c.startsWith("fr")) return { label: "French", flag: "🇫🇷" };
  if (c.startsWith("es")) return { label: "Spanish", flag: "🇪🇸" };
  return { label: "English", flag: "🇬🇧" };
}

function getRomanStep(orderIndex: number, isHard: boolean) {
  const step = ((Math.max(1, orderIndex) - 1) % 3) + 1;
  if (isHard) return step === 1 ? "IV" : step === 2 ? "V" : "VI";
  return step === 1 ? "I" : step === 2 ? "II" : "III";
}

export async function getHomeDashboardData(): Promise<HomeDashboardData | null> {
  const user = await requireUser();
  if (!user) return null;

  // Fetch BOTH tracks explicitly so activating Hard Mode never hijacks Standard stats
  const courses = await prisma.foundationCourse.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      lessons: {
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  const standardCourse = courses.find((c) => !c.isHardMode) ?? null;
  const hardCourse = courses.find((c) => c.isHardMode) ?? null;

  const targetLang =
    standardCourse?.targetLanguage || hardCourse?.targetLanguage || "fr-FR";

  const [
    roadmap,
    stdBridges,
    stdBossStages,
    hardBridges,
    hardBossStages,
    freestyleSessions,
    spriteProfile,
    wordMatrix,
    userProfile,
  ] = await Promise.all([
    getCurriculumRoadmap(user.id, targetLang),
    standardCourse
      ? prisma.foundationBridge.findMany({
          where: { foundationCourseId: standardCourse.id, userId: user.id },
          orderBy: { bridgeIndex: "asc" },
        })
      : Promise.resolve([]),
    standardCourse
      ? prisma.foundationBossStage.findMany({
          where: { foundationCourseId: standardCourse.id, userId: user.id },
          orderBy: { milestoneIndex: "asc" },
        })
      : Promise.resolve([]),
    hardCourse
      ? prisma.foundationBridge.findMany({
          where: { foundationCourseId: hardCourse.id, userId: user.id },
          orderBy: { bridgeIndex: "asc" },
        })
      : Promise.resolve([]),
    hardCourse
      ? prisma.foundationBossStage.findMany({
          where: { foundationCourseId: hardCourse.id, userId: user.id },
          orderBy: { milestoneIndex: "asc" },
        })
      : Promise.resolve([]),
    prisma.freestyleSession.findMany({
      where: {
        userId: user.id,
        status: { in: ["REVIEW_PENDING", "REVIEWED", "COMPLETED"] },
      },
      select: {
        id: true,
        milestoneIndex: true,
        createdAt: true,
      },
    }),
    prisma.spriteProfile.findUnique({
      where: { userId: user.id },
      include: { sprite: true },
    }),
    prisma.languageProfile.findUnique({
      where: {
        userId_languageCode: {
          userId: user.id,
          languageCode: targetLang,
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
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        image: true,
        avatarUrl: true,
        username: true,
        firstName: true,
        displayUsername: true,
      },
    }),
  ]);

  const totalMilestones = roadmap.totalMilestones || 22;
  const maxStandardSpoons = totalMilestones * 3; // 22 * 3 = 66 spoons

  const standardCrowns = Math.min(
    totalMilestones,
    roadmap.standardCompletedCount,
  );
  const hardCrowns = Math.min(totalMilestones, roadmap.hardCompletedCount);
  const isStandardComplete =
    totalMilestones > 0 && standardCrowns >= totalMilestones;

  const rawStdSpoonsDone = (standardCourse?.lessons ?? []).filter((l) =>
    Boolean(l.completedAt),
  ).length;
  const rawHardSpoonsDone = (hardCourse?.lessons ?? []).filter((l) =>
    Boolean(l.completedAt),
  ).length;

  // Cap Standard spoons at 66 (22 milestones * 3) before Hard Mode adds on top
  const spoonsCompleted =
    Math.min(rawStdSpoonsDone, maxStandardSpoons) +
    Math.min(rawHardSpoonsDone, maxStandardSpoons);
  const bridgesCompleted =
    Math.min(
      stdBridges.filter((b) => Boolean(b.passed)).length,
      maxStandardSpoons,
    ) +
    Math.min(
      hardBridges.filter((b) => Boolean(b.passed)).length,
      maxStandardSpoons,
    );
  const bossesDefeated = standardCrowns + hardCrowns;

  // Active track: Hard Mode once Standard is 22/22 AND Hard Mode course exists
  const isHardTrackActive = Boolean(isStandardComplete && hardCourse);
  const activeCourse = isHardTrackActive ? hardCourse : standardCourse;
  const activeCourseId = activeCourse?.id ?? "default";
  const activeBridges = isHardTrackActive ? hardBridges : stdBridges;
  const activeBossStages = isHardTrackActive ? hardBossStages : stdBossStages;

  const bridgeByIndex = new Map(
    activeBridges.map((b) => [b.bridgeIndex, b] as const),
  );
  const bossByMilestoneIndex = new Map(
    activeBossStages.map((b) => [b.milestoneIndex, b] as const),
  );

  // Check 5-per-day cap for Freestyle sessions
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todaySessionCount = freestyleSessions.filter(
    (s) => new Date(s.createdAt) >= startOfToday,
  ).length;
  const hitDailyCap = todaySessionCount >= 5;

  const lessons = (activeCourse?.lessons ?? []).map((lesson) => {
    const isMilestone = lesson.orderIndex % 3 === 0;
    const milestoneIndex = isMilestone ? lesson.orderIndex / 3 : null;
    return {
      ...lesson,
      bridge: bridgeByIndex.get(lesson.orderIndex) ?? null,
      bossStage: milestoneIndex
        ? (bossByMilestoneIndex.get(milestoneIndex) ?? null)
        : null,
    };
  });

  // Derive current 1..22 milestone straight from the Curriculum Roadmap (single source of truth!)
  const roadmapActiveIdx = isHardTrackActive
    ? roadmap.activeHardIndex
    : roadmap.activeStandardIndex;
  const completedOnActiveTrack = isHardTrackActive
    ? hardCrowns
    : standardCrowns;
  const currentMilestone = Math.min(
    totalMilestones,
    roadmapActiveIdx ?? Math.max(1, completedOnActiveTrack + 1),
  );
  const currentRoadmapItem =
    roadmap.items.find((i) => i.index === currentMilestone) ?? null;
  const currentMilestoneTopic = currentRoadmapItem?.topic ?? null;

  // =========================================================================
  // UPCOMING FOCUS & HERO CARD STATE
  // =========================================================================
  let focusType: "SPOON" | "BRIDGE" | "BOSS" | "HARD_MODE" = "SPOON";
  let upcomingTitle = `${isHardTrackActive ? "Hard Spoon IV" : "Spoon I"}`;
  let upcomingHref = "/learning-hub";
  let ctaLabel = upcomingTitle;
  let spoonsInCurrentCycle = isHardTrackActive
    ? (currentRoadmapItem?.hardSpoonsDone ?? 0)
    : (currentRoadmapItem?.standardSpoonsDone ?? 0);

  if (isStandardComplete && !hardCourse) {
    // All 22 Standard Milestones (66 Spoons) Crowned -> Handoff to Hard Mode!
    focusType = "HARD_MODE";
    upcomingTitle = "Enter Hard Mode (Parts IV–VI)";
    upcomingHref = "/learning-hub";
    ctaLabel = "Enter Hard Mode";
    spoonsInCurrentCycle = 3;
  } else if (isHardTrackActive && hardCrowns >= totalMilestones) {
    focusType = "HARD_MODE";
    upcomingTitle = "All Standard & Hard Milestones Crowned!";
    upcomingHref = "/learning-hub";
    ctaLabel = "Open Learning Hub";
    spoonsInCurrentCycle = 3;
  } else {
    // Walk lessons on active track (strictly within the 22-milestone / 66-spoon cap)
    const cappedLessons = lessons.filter(
      (l) => l.orderIndex <= maxStandardSpoons,
    );
    let foundPending = false;

    for (let i = 0; i < cappedLessons.length; i++) {
      const lesson = cappedLessons[i];
      const mIdx = Math.ceil(lesson.orderIndex / 3);
      const stepRoman = getRomanStep(lesson.orderIndex, isHardTrackActive);
      const spoonLabel = isHardTrackActive
        ? `Hard Spoon ${stepRoman}`
        : `Spoon ${stepRoman}`;

      if (!lesson.completedAt) {
        focusType = "SPOON";
        upcomingTitle = lesson.title || spoonLabel;
        upcomingHref = `/foundation/${lesson.id}/${activeCourseId}`;
        ctaLabel = `Start ${spoonLabel}`;
        foundPending = true;
        break;
      }

      if (!lesson.bridge || !lesson.bridge.passed) {
        focusType = "BRIDGE";
        upcomingTitle = `${isHardTrackActive ? "Hard " : ""}Vocab Bridge ${stepRoman}`;
        upcomingHref = lesson.bridge
          ? `/foundation/vocab/${lesson.bridge.id}`
          : "/learning-hub";
        ctaLabel = `Start Bridge ${stepRoman}`;
        foundPending = true;
        break;
      }

      if (lesson.orderIndex % 3 === 0) {
        const boss = lesson.bossStage;
        if (!boss || boss.status === "BUILDING" || !boss.passed) {
          focusType = "BOSS";

          const hasConvoForMilestone = freestyleSessions.some(
            (s) => s.milestoneIndex === mIdx,
          );
          const freestyleUnlocked =
            Boolean(boss?.passed) || hasConvoForMilestone || hitDailyCap;

          if (!boss || boss.status === "BUILDING") {
            upcomingTitle = `Building Milestone ${currentMilestone} Boss...`;
            upcomingHref = "/learning-hub";
            ctaLabel = `View Boss Stage`;
          } else if (!freestyleUnlocked) {
            upcomingTitle = `Unlock Milestone ${currentMilestone} Boss`;
            upcomingHref = "/conversation";
            ctaLabel = `Start 3-Min AI Chat`;
          } else {
            upcomingTitle = `${isHardTrackActive ? "Hard " : ""}Milestone ${currentMilestone} Boss`;
            upcomingHref = `/foundation/boss/${boss.id}`;
            ctaLabel = `Challenge Boss`;
          }
          foundPending = true;
          break;
        }
      }
    }

    if (!foundPending) {
      const nextStepRoman = getRomanStep(
        spoonsInCurrentCycle + 1,
        isHardTrackActive,
      );
      upcomingTitle = isHardTrackActive
        ? `Hard Spoon ${nextStepRoman}`
        : `Spoon ${nextStepRoman}`;
      upcomingHref = "/learning-hub";
      ctaLabel = `Open Learning Hub`;
    }
  }

  const stepsUntilNextBoss =
    focusType === "BOSS" || focusType === "HARD_MODE"
      ? 0
      : Math.max(1, 3 - spoonsInCurrentCycle);

  // =========================================================================
  // WORD MATRIX STATS (Top 3 per category: 1st, 2nd, 3rd)
  // =========================================================================
  const allWords = (wordMatrix?.wordStats ?? []) as any[];
  const totalWordsBanked = allWords.length;

  const spokenWords = allWords.filter(
    (w) => (w.spokenAttempts ?? 0) > 0 && w.avgSpokenScore != null,
  );
  const spokenResonanceAvg =
    spokenWords.length > 0
      ? Math.round(
          spokenWords.reduce((acc, w) => acc + (w.avgSpokenScore || 0), 0) /
            spokenWords.length,
        )
      : 0;

  const usedPrimaryWords = new Set<string>();

  const sortUniqueByMetric = (list: any[], scoreFn: (w: any) => number) => {
    const valid = list.filter((w) => w?.word && scoreFn(w) > 0);
    const sorted = [...valid].sort((a, b) => scoreFn(b) - scoreFn(a));

    const seen = new Set<string>();
    const deduped: any[] = [];
    for (const item of sorted) {
      const key = String(item.word).trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push(item);
      }
    }
    return deduped;
  };

  const buildCategory = (
    list: any[],
    scoreFn: (w: any) => number,
    subFn: (w: any, val: number) => string,
  ): WordSuperlative | null => {
    const deduped = sortUniqueByMetric(list, scoreFn);
    if (deduped.length === 0) return null;

    const primary =
      deduped.find(
        (w) => !usedPrimaryWords.has(String(w.word).trim().toLowerCase()),
      ) ?? deduped[0];

    const primaryKey = String(primary.word).trim().toLowerCase();
    usedPrimaryWords.add(primaryKey);

    const remaining = deduped.filter(
      (w) => String(w.word).trim().toLowerCase() !== primaryKey,
    );
    const unusedRemaining = remaining.filter(
      (w) => !usedPrimaryWords.has(String(w.word).trim().toLowerCase()),
    );
    const runnersUp = (
      unusedRemaining.length >= 2 ? unusedRemaining : remaining
    ).slice(0, 2);

    const top3: WordSuperlativeItem[] = [primary, ...runnersUp].map((item) => {
      const val = scoreFn(item);
      return {
        word: item.word,
        translation: item.translation || "Vocabulary item",
        count: val,
        subLabel: subFn(item, val),
      };
    });

    return {
      ...top3[0],
      top3,
    };
  };

  const mostSpoken = buildCategory(
    allWords,
    (w) => Number(w.spokenAttempts ?? 0),
    (w, v) =>
      `${v}x${
        w.avgSpokenScore != null ? ` · ${Math.round(w.avgSpokenScore)}%` : ""
      }`,
  );

  const mostTapped = buildCategory(
    allWords,
    (w) => Number(w.tappedCorrect ?? 0) + Number(w.tappedWrong ?? 0),
    (w, v) => `${v} taps (${w.tappedCorrect ?? v} hit)`,
  );

  const mostHeard = buildCategory(
    allWords,
    (w) => Number(w.heardCount ?? w.seenCount ?? 0),
    (_, v) => `Heard ${v}x`,
  );

  const mostSeen = buildCategory(
    allWords,
    (w) => Number(w.seenCount ?? 0),
    (_, v) => `Seen ${v}x`,
  );

  const nextBossReward =
    focusType === "HARD_MODE"
      ? "Hard Mode Gauntlet (Parts IV–VI)"
      : BOSS_UNLOCK_CATALOG[currentMilestone - 1] ||
        `Milestone ${currentMilestone} Crown`;

  const langMeta = getLanguageMeta(targetLang);
  const rankTitle =
    RANK_TITLES[Math.min(RANK_TITLES.length - 1, bossesDefeated)];

  return {
    user: {
      id: user.id,
      firstName:
        (user as any).firstName || user.name?.split(" ")[0] || "Learner",
      name: user.name || (user as any).firstName || "Learner",
      avatarUrl: user.image ?? null,
      profile: userProfile ?? null,
    },
    languageCard: {
      courseId: activeCourseId,
      nativeLanguage: standardCourse?.nativeLanguage || "en-US",
      targetLanguage: targetLang,
      languageLabel: langMeta.label,
      flag: langMeta.flag,
      rankTitle,
      tierNumber: Math.min(totalMilestones, bossesDefeated + 1),
      spoonsCompleted,
      bridgesCompleted,
      bossesDefeated,
      totalWordsBanked,
      spokenResonanceAvg,
      currentMilestone,
      totalMilestones,
      currentMilestoneTopic,
      spoonsInCurrentCycle,
      isStandardComplete,
      isHardTrackActive,
    },
    wordSuperlatives: {
      mostSeen,
      mostTapped,
      mostSpoken,
      mostHeard,
    },
    sprite: {
      name: spriteProfile?.sprite?.name || "Vox",
      slug: spriteProfile?.sprite?.slug || "vox",
      avatarUrl: spriteProfile?.sprite?.avatarUrl || "/sprite-m.png",
      energy: (spriteProfile as any)?.energy ?? 1,
      maxEnergy: (spriteProfile as any)?.maxEnergy ?? 3,
      isSnoozing: focusType === "BRIDGE",
    },
    upcoming: {
      focusType,
      title: upcomingTitle,
      href: upcomingHref,
      ctaLabel,
      stepsUntilNextBoss,
      nextBossReward,
    },
  };
}