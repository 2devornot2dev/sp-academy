// lib/curriculum/get-curriculum-roadmap.ts
"use server";

import { unstable_cache } from "next/cache";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "@/lib/prisma";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";
import { toLanguageCode } from "@/lib/languages";
import { MAX_COURSE_SPOONS } from "@/lib/foundation/curriculum-limits";

const CURRICULUM_VERSION = process.env.CURRICULUM_VERSION || "2.2.0";
const CURRICULUM_BUCKET =
  process.env.CURRICULUM_BUCKET ||
  process.env.AWS_S3_BUCKET_NAME ||
  process.env.AWS_BUCKET_NAME ||
  process.env.S3_BUCKET ||
  "spoon-academy";

interface RawBakedModule {
  id: string;
  topic: string;
  level?: string;
  phase?: number;
  sequence?: number;
  can_do?: string | string[];
}

export type MilestoneStatus =
  | "COMPLETED"
  | "BOSS_READY"
  | "IN_PROGRESS"
  | "UPCOMING";

export interface RoadmapMilestoneItem {
  id: string;
  index: number; // 1..N
  topic: string;
  phase: number;
  sequence: number;
  canDo: string | null;
  standardStatus: MilestoneStatus;
  standardSpoonsDone: number;
  standardBossPassed: boolean;
  standardMilestoneNumber: number | null;
  standardImageUrl: string | null;
  hardStatus: MilestoneStatus;
  hardSpoonsDone: number;
  hardBossPassed: boolean;
  hardMilestoneNumber: number | null;
  hardImageUrl: string | null;
}

export interface CurriculumRoadmapData {
  targetLanguage: string;
  version: string;
  totalMilestones: number;
  standardCompletedCount: number;
  hardCompletedCount: number;
  activeStandardIndex: number | null;
  activeHardIndex: number | null;
  items: RoadmapMilestoneItem[];
}

function normTopic(raw?: string | null): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP_WORDS = new Set([
  "and",
  "the",
  "of",
  "in",
  "at",
  "on",
  "to",
  "for",
  "a",
  "an",
  "with",
  "about",
  "basic",
]);

function significantTokens(topic: string): Set<string> {
  return new Set(
    normTopic(topic)
      .split(" ")
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w)),
  );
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

async function fetchBakedCurriculumJsonUncached(
  targetLang: string,
): Promise<RawBakedModule[]> {
  const key = `curricula/${CURRICULUM_VERSION}/${targetLang}.json`;

  try {
    const signedUrl = await getPresignedImageUrl(key);
    if (signedUrl) {
      const res = await fetch(signedUrl, { cache: "no-store" });
      if (res.ok) {
        const parsed = await res.json();
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch {
    // Fall through to direct S3Client
  }

  try {
    const client = new S3Client({
      region: process.env.AWS_REGION || "us-east-1",
    });
    const out = await client.send(
      new GetObjectCommand({ Bucket: CURRICULUM_BUCKET, Key: key }),
    );
    const bodyStr = await out.Body?.transformToString("utf-8");
    if (bodyStr) {
      const parsed = JSON.parse(bodyStr);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn(`[getCurriculumRoadmap] Could not read ${key} from S3:`, err);
  }

  return [];
}

const getCachedBakedCurriculum = unstable_cache(
  async (targetLang: string) => fetchBakedCurriculumJsonUncached(targetLang),
  ["spoon-baked-curriculum-v2"],
  { revalidate: 3600 },
);

interface CourseProgressSlice {
  lessons: Array<{
    orderIndex: number;
    title: string | null;
    completedAt: Date | null;
    lessonHandoff: any;
    visualContent: any;
  }>;
  foundationBridges: Array<{
    bridgeIndex: number;
    passed: boolean;
  }>;
  foundationBossStages: Array<{
    milestoneIndex: number;
    passed: boolean;
  }>;
}

interface TopicProgressEntry {
  rawTopic: string;
  spoonsTotal: number;
  spoonsCompleted: number;
  bossPassed: boolean;
  milestoneNumber: number;
  imageS3Key: string | null;
}

function computeTopicProgressMap(course?: CourseProgressSlice | null) {
  const map = new Map<string, TopicProgressEntry>();
  if (!course) return map;

  const bridgePassedByIdx = new Map(
    course.foundationBridges.map((b) => [b.bridgeIndex, b.passed]),
  );
  const bossPassedByMilestone = new Map(
    course.foundationBossStages.map((b) => [b.milestoneIndex, b.passed]),
  );

  for (const l of course.lessons) {
    // Ignore orphan unbuilt stubs created beyond the 22-milestone (66-spoon) cap
    if (l.orderIndex > MAX_COURSE_SPOONS && !l.completedAt && !l.title) {
      continue;
    }

    const lh = (l.lessonHandoff as Record<string, any>) || {};
    const vc = (l.visualContent as Record<string, any>) || {};
    const rawTopic = String(lh.theme || l.title || "").trim();
    const topicStr = normTopic(rawTopic);
    if (!topicStr) continue;

    const milestoneNum = Math.ceil(l.orderIndex / 3);
    const bridgePassed = Boolean(bridgePassedByIdx.get(l.orderIndex));
    const lessonDone = Boolean(l.completedAt) && bridgePassed;
    const bossPassed = Boolean(bossPassedByMilestone.get(milestoneNum));
    const candidateImageKey =
      (vc?.imageS3Key as string | undefined) ||
      (lh?.imageS3Key as string | undefined) ||
      null;

    const prev = map.get(topicStr) || {
      rawTopic,
      spoonsTotal: 0,
      spoonsCompleted: 0,
      bossPassed: false,
      milestoneNumber: milestoneNum,
      imageS3Key: null,
    };

    prev.spoonsTotal += 1;
    if (lessonDone) prev.spoonsCompleted += 1;
    if (bossPassed) prev.bossPassed = true;
    if (!prev.imageS3Key && candidateImageKey) {
      prev.imageS3Key = candidateImageKey;
    }
    prev.milestoneNumber = Math.min(prev.milestoneNumber, milestoneNum);

    map.set(topicStr, prev);
  }

  return map;
}

/**
 * Matches S3 modules against DB topic progress:
 * Pass 1: Exact normalized topic match
 * Pass 2: Fuzzy token overlap for v2.1->v2.2 renames
 * Pass 3: Positional fallback for leftover passed legacy milestones so early accounts don't get stuck below 100%
 */
function resolveModuleMatches(
  modules: RawBakedModule[],
  progressMap: Map<string, TopicProgressEntry>,
): Map<string, TopicProgressEntry> {
  const matchedByModId = new Map<string, TopicProgressEntry>();
  const usedKeys = new Set<string>();

  // Pass 1: Exact normalized topic match
  for (const mod of modules) {
    const key = normTopic(mod.topic);
    const hit = progressMap.get(key);
    if (hit) {
      matchedByModId.set(mod.id, hit);
      usedKeys.add(key);
    }
  }

  // Pass 2: Fuzzy token overlap for renamed topics across curriculum versions
  for (const mod of modules) {
    if (matchedByModId.has(mod.id)) continue;
    const modTokens = significantTokens(mod.topic);
    if (modTokens.size === 0) continue;

    let bestKey: string | null = null;
    let bestScore = 0;

    for (const [k, entry] of progressMap.entries()) {
      if (usedKeys.has(k)) continue;
      const entryTokens = significantTokens(entry.rawTopic);
      let shared = 0;
      for (const t of modTokens) {
        if (entryTokens.has(t)) shared++;
      }
      const unionSize = new Set([...modTokens, ...entryTokens]).size;
      const ratio = unionSize > 0 ? shared / unionSize : 0;

      if ((shared >= 2 || ratio >= 0.5) && ratio > bestScore) {
        bestScore = ratio;
        bestKey = k;
      }
    }

    if (bestKey) {
      matchedByModId.set(mod.id, progressMap.get(bestKey)!);
      usedKeys.add(bestKey);
    }
  }

  // Pass 3: Pair leftover passed legacy milestones with remaining unmatched S3 modules
  const leftoverPassed = Array.from(progressMap.entries())
    .filter(([k, entry]) => !usedKeys.has(k) && entry.bossPassed)
    .sort((a, b) => a[1].milestoneNumber - b[1].milestoneNumber);

  if (leftoverPassed.length > 0) {
    let cursor = 0;
    for (const mod of modules) {
      if (matchedByModId.has(mod.id)) continue;
      if (cursor >= leftoverPassed.length) break;
      const [key, entry] = leftoverPassed[cursor++];
      matchedByModId.set(mod.id, entry);
      usedKeys.add(key);
    }
  }

  return matchedByModId;
}

function deriveStatusesForTrack(
  rawEntries: Array<{
    modId: string;
    spoonsTotal: number;
    spoonsCompleted: number;
    bossPassed: boolean;
    milestoneNumber: number | null;
  }>,
): Map<string, MilestoneStatus> {
  const result = new Map<string, MilestoneStatus>();

  let hasPriorUnfinishedWork = false;
  for (const e of rawEntries) {
    const spoons = Math.min(3, e.spoonsCompleted);
    if (e.bossPassed) {
      result.set(e.modId, "COMPLETED");
    } else if (spoons >= 3) {
      result.set(e.modId, "BOSS_READY");
      hasPriorUnfinishedWork = true;
    } else if (spoons > 0) {
      result.set(e.modId, "IN_PROGRESS");
      hasPriorUnfinishedWork = true;
    }
  }

  for (const e of rawEntries) {
    if (result.has(e.modId)) continue;
    if (e.spoonsTotal > 0 && !hasPriorUnfinishedWork) {
      result.set(e.modId, "IN_PROGRESS");
      hasPriorUnfinishedWork = true;
    } else {
      result.set(e.modId, "UPCOMING");
    }
  }

  return result;
}

export async function getCurriculumRoadmap(
  userId: string,
  rawTargetLanguage: string,
): Promise<CurriculumRoadmapData> {
  const targetLang = toLanguageCode(rawTargetLanguage || "fr-FR");

  const [bakedModules, courses] = await Promise.all([
    getCachedBakedCurriculum(targetLang),
    prisma.foundationCourse.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        isHardMode: true,
        lessons: {
          orderBy: { orderIndex: "asc" },
          select: {
            orderIndex: true,
            title: true,
            completedAt: true,
            lessonHandoff: true,
            visualContent: true,
          },
        },
        foundationBridges: {
          select: { bridgeIndex: true, passed: true },
        },
        foundationBossStages: {
          select: { milestoneIndex: true, passed: true },
        },
      },
    }),
  ]);

  const standardCourse = courses.find((c) => !c.isHardMode) ?? null;
  const hardCourse = courses.find((c) => c.isHardMode) ?? null;

  const stdProgress = computeTopicProgressMap(standardCourse);
  const hardProgress = computeTopicProgressMap(hardCourse);

  const sortedModules = [...bakedModules].sort(
    (a, b) =>
      (a.phase ?? 99) - (b.phase ?? 99) ||
      (a.sequence ?? 99) - (b.sequence ?? 99),
  );

  const sourceModules: RawBakedModule[] =
    sortedModules.length > 0
      ? sortedModules
      : Array.from(stdProgress.values()).map((info, idx) => ({
          id: `M${info.milestoneNumber}`,
          topic: info.rawTopic,
          phase: 1,
          sequence: idx + 1,
        }));

  const stdMatches = resolveModuleMatches(sourceModules, stdProgress);
  const hardMatches = resolveModuleMatches(sourceModules, hardProgress);

  const stdStatusMap = deriveStatusesForTrack(
    sourceModules.map((m) => {
      const e = stdMatches.get(m.id);
      return {
        modId: m.id,
        spoonsTotal: e?.spoonsTotal ?? 0,
        spoonsCompleted: e?.spoonsCompleted ?? 0,
        bossPassed: Boolean(e?.bossPassed),
        milestoneNumber: e?.milestoneNumber ?? null,
      };
    }),
  );

  const hardStatusMap = deriveStatusesForTrack(
    sourceModules.map((m) => {
      const e = hardMatches.get(m.id);
      return {
        modId: m.id,
        spoonsTotal: e?.spoonsTotal ?? 0,
        spoonsCompleted: e?.spoonsCompleted ?? 0,
        bossPassed: Boolean(e?.bossPassed),
        milestoneNumber: e?.milestoneNumber ?? null,
      };
    }),
  );

  const passedStdBossCount =
    standardCourse?.foundationBossStages.filter((b) => b.passed).length ?? 0;
  const passedHardBossCount =
    hardCourse?.foundationBossStages.filter((b) => b.passed).length ?? 0;

  const isStdFullyMastered =
    sourceModules.length > 0 && passedStdBossCount >= sourceModules.length;
  const isHardFullyMastered =
    sourceModules.length > 0 && passedHardBossCount >= sourceModules.length;

  if (isStdFullyMastered) {
    for (const m of sourceModules) stdStatusMap.set(m.id, "COMPLETED");
  }
  if (isHardFullyMastered) {
    for (const m of sourceModules) hardStatusMap.set(m.id, "COMPLETED");
  }

  const items: RoadmapMilestoneItem[] = await Promise.all(
    sourceModules.map(async (mod, idx) => {
      const std = stdMatches.get(mod.id);
      const hrd = hardMatches.get(mod.id);

      const [standardImageUrl, hardImageUrl] = await Promise.all([
        safePresign(std?.imageS3Key),
        safePresign(hrd?.imageS3Key || std?.imageS3Key),
      ]);

      const canDo = Array.isArray(mod.can_do)
        ? mod.can_do[0] || null
        : typeof mod.can_do === "string"
          ? mod.can_do
          : null;

      return {
        id: mod.id,
        index: idx + 1,
        topic: mod.topic,
        phase: mod.phase ?? 1,
        sequence: mod.sequence ?? idx + 1,
        canDo,
        standardStatus: stdStatusMap.get(mod.id) ?? "UPCOMING",
        standardSpoonsDone: isStdFullyMastered
          ? 3
          : Math.min(3, std?.spoonsCompleted ?? 0),
        standardBossPassed: isStdFullyMastered || Boolean(std?.bossPassed),
        standardMilestoneNumber: std?.milestoneNumber ?? null,
        standardImageUrl,
        hardStatus: hardStatusMap.get(mod.id) ?? "UPCOMING",
        hardSpoonsDone: isHardFullyMastered
          ? 3
          : Math.min(3, hrd?.spoonsCompleted ?? 0),
        hardBossPassed: isHardFullyMastered || Boolean(hrd?.bossPassed),
        hardMilestoneNumber: hrd?.milestoneNumber ?? null,
        hardImageUrl,
      };
    }),
  );

  const rankStatus = (s: MilestoneStatus) =>
    s === "COMPLETED"
      ? 0
      : s === "BOSS_READY"
        ? 1
        : s === "IN_PROGRESS"
          ? 2
          : 3;

  const orderedItems = [...items].sort((a, b) => {
    const ra = rankStatus(a.standardStatus);
    const rb = rankStatus(b.standardStatus);
    if (ra !== rb) return ra - rb;
    if (a.standardMilestoneNumber && b.standardMilestoneNumber) {
      return a.standardMilestoneNumber - b.standardMilestoneNumber;
    }
    return a.index - b.index;
  });

  orderedItems.forEach((item, idx) => {
    item.index = idx + 1;
  });

  const standardCompletedCount = orderedItems.filter(
    (i) => i.standardStatus === "COMPLETED",
  ).length;
  const hardCompletedCount = orderedItems.filter(
    (i) => i.hardStatus === "COMPLETED",
  ).length;

  const activeStd = orderedItems.find(
    (i) =>
      i.standardStatus === "BOSS_READY" || i.standardStatus === "IN_PROGRESS",
  );
  const activeHard = orderedItems.find(
    (i) => i.hardStatus === "BOSS_READY" || i.hardStatus === "IN_PROGRESS",
  );

  return {
    targetLanguage: targetLang,
    version: CURRICULUM_VERSION,
    totalMilestones: orderedItems.length,
    standardCompletedCount,
    hardCompletedCount,
    activeStandardIndex: activeStd?.index ?? null,
    activeHardIndex: activeHard?.index ?? null,
    items: orderedItems,
  };
}