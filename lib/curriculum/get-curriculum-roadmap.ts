// lib/curriculum/get-curriculum-roadmap.ts
"use server";

import { unstable_cache } from "next/cache";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "@/lib/prisma";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";
import { toLanguageCode } from "@/lib/languages";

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

export type MilestoneStatus = "COMPLETED" | "IN_PROGRESS" | "UPCOMING";

export interface RoadmapMilestoneItem {
  id: string;
  index: number; // 1..N
  topic: string;
  level: string;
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
    .replace(/\s+/g, " ");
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

function computeTopicProgressMap(course?: CourseProgressSlice | null) {
  const map = new Map<
    string,
    {
      spoonsTotal: number;
      spoonsCompleted: number;
      bossPassed: boolean;
      milestoneNumber: number;
      hasActiveSpoon: boolean;
      imageS3Key: string | null;
    }
  >();

  if (!course) return map;

  const bridgePassedByIdx = new Map(
    course.foundationBridges.map((b) => [b.bridgeIndex, b.passed]),
  );
  const bossPassedByMilestone = new Map(
    course.foundationBossStages.map((b) => [b.milestoneIndex, b.passed]),
  );

  for (const l of course.lessons) {
    const lh = (l.lessonHandoff as Record<string, any>) || {};
    const vc = (l.visualContent as Record<string, any>) || {};
    const topicStr = normTopic(lh.theme || l.title);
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
      spoonsTotal: 0,
      spoonsCompleted: 0,
      bossPassed: false,
      milestoneNumber: milestoneNum,
      hasActiveSpoon: false,
      imageS3Key: null,
    };

    prev.spoonsTotal += 1;
    if (lessonDone) prev.spoonsCompleted += 1;
    if (bossPassed) prev.bossPassed = true;
    if (!lessonDone || !bossPassed) prev.hasActiveSpoon = true;
    if (!prev.imageS3Key && candidateImageKey) {
      prev.imageS3Key = candidateImageKey;
    }
    prev.milestoneNumber = Math.min(prev.milestoneNumber, milestoneNum);

    map.set(topicStr, prev);
  }

  return map;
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
      : Array.from(stdProgress.entries()).map(([topicKey, info], idx) => ({
          id: `M${info.milestoneNumber}`,
          topic:
            standardCourse?.lessons.find(
              (l) =>
                normTopic((l.lessonHandoff as any)?.theme || l.title) ===
                topicKey,
            )?.title || topicKey,
          level: "A1",
          phase: 1,
          sequence: idx + 1,
        }));

  // Presign all milestone Spoon images in parallel
  const items: RoadmapMilestoneItem[] = await Promise.all(
    sourceModules.map(async (mod, idx) => {
      const key = normTopic(mod.topic);
      const std = stdProgress.get(key);
      const hrd = hardProgress.get(key);

      const [standardImageUrl, hardImageUrl] = await Promise.all([
        safePresign(std?.imageS3Key),
        safePresign(hrd?.imageS3Key || std?.imageS3Key),
      ]);

      const standardSpoonsDone = Math.min(3, std?.spoonsCompleted ?? 0);
      const standardBossPassed = Boolean(std?.bossPassed);
      const standardStatus: MilestoneStatus =
        standardBossPassed || standardSpoonsDone >= 3
          ? "COMPLETED"
          : (std?.spoonsTotal ?? 0) > 0
            ? "IN_PROGRESS"
            : "UPCOMING";

      const hardSpoonsDone = Math.min(3, hrd?.spoonsCompleted ?? 0);
      const hardBossPassed = Boolean(hrd?.bossPassed);
      const hardStatus: MilestoneStatus =
        hardBossPassed || hardSpoonsDone >= 3
          ? "COMPLETED"
          : (hrd?.spoonsTotal ?? 0) > 0
            ? "IN_PROGRESS"
            : "UPCOMING";

      const canDo = Array.isArray(mod.can_do)
        ? mod.can_do[0] || null
        : typeof mod.can_do === "string"
          ? mod.can_do
          : null;

      return {
        id: mod.id,
        index: idx + 1,
        topic: mod.topic,
        level: mod.level || "A1",
        phase: mod.phase ?? 1,
        sequence: mod.sequence ?? idx + 1,
        canDo,
        standardStatus,
        standardSpoonsDone,
        standardBossPassed,
        standardMilestoneNumber: std?.milestoneNumber ?? null,
        standardImageUrl,
        hardStatus,
        hardSpoonsDone,
        hardBossPassed,
        hardMilestoneNumber: hrd?.milestoneNumber ?? null,
        hardImageUrl,
      };
    }),
  );

  const orderedItems = [...items].sort((a, b) => {
    const rank = (s: MilestoneStatus) =>
      s === "COMPLETED" ? 0 : s === "IN_PROGRESS" ? 1 : 2;
    const ra = rank(a.standardStatus);
    const rb = rank(b.standardStatus);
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

  const activeStd = orderedItems.find((i) => i.standardStatus === "IN_PROGRESS");
  const activeHard = orderedItems.find((i) => i.hardStatus === "IN_PROGRESS");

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