// lib/foundation/lesson-tasks.ts
import { Prisma, SystemTaskType } from "@prisma/client";
import type { InvokeEduBuilderPayload } from "@/app/actions/invoke-edu-builder";
import {
  getSpoonSpriteOrderIndex,
  getBridgeSpriteOrderIndex,
  getSheetSpriteOrderIndex,
} from "./tools";

export type SpriteStepType = "SPOON" | "BRIDGE" | "SHEET";

export interface PendingSpriteJob {
  stepType: SpriteStepType;
  orderIndex: number;
  nodeId: string;
  taskId: string;
  webhookUrl: string;
  touch?: 1 | 2 | 3;
}

export interface LessonDbContext {
  courseId: string;
  lessonId: string;
  taskId: string;
  vocabTaskId: string;
  spriteProfileId: string;
  webhookUrl: string;
  vocabWebhookUrl: string;
  spriteWebhookUrl: string | null;
  spriteSlug: string;
  spriteName: string;
  persona: string | null;
  nativeVoiceId: string;
  targetVoiceId: string;
  spriteJobs: PendingSpriteJob[];
}

const BASE = `${process.env.NEXT_PUBLIC_APP_URL2 ?? "https://spoonacademy.com"}/api/webhooks/system-tasks`;
const hookUrl = (taskId: string) => `${BASE}/${taskId}`;

const MAX_SHEET_MILESTONE = 22;

export async function createLessonBuildTasks(
  tx: Prisma.TransactionClient,
  input: {
    payload: InvokeEduBuilderPayload;
    courseId: string;
    isHardMode: boolean;
    lessonId: string;
    spriteProfile: {
      id: string;
      nativeLanguage: string;
      targetLanguage: string;
      nativeVoiceId: string;
      targetVoiceId: string;
    };
    sprite: {
      slug: string;
      name: string;
      persona: string | null;
    };
  },
): Promise<LessonDbContext> {
  const { payload, courseId, isHardMode, lessonId, spriteProfile, sprite } =
    input;
  const spoon = payload.spoon;
  const milestoneIndex = Math.ceil(spoon / 3);
  const subStep = (((spoon - 1) % 3) + 1) as 1 | 2 | 3;

  const makeNodeId = (orderIndex: number) =>
    `${sprite.slug}:${spriteProfile.nativeVoiceId}:${spriteProfile.targetVoiceId}:${orderIndex}`;

  const spoonOrderIndex = getSpoonSpriteOrderIndex(spoon);
  const spoonNodeId = makeNodeId(spoonOrderIndex);

  const candidates: Array<{
    stepType: SpriteStepType;
    orderIndex: number;
    nodeId: string;
    touch?: 1 | 2 | 3;
  }> = [
    { stepType: "SPOON", orderIndex: spoonOrderIndex, nodeId: spoonNodeId },
    {
      stepType: "BRIDGE",
      orderIndex: getBridgeSpriteOrderIndex(spoon),
      nodeId: makeNodeId(getBridgeSpriteOrderIndex(spoon)),
    },
  ];

  if (!isHardMode && milestoneIndex <= MAX_SHEET_MILESTONE) {
    const sheetOrderIndex = getSheetSpriteOrderIndex(spoon);
    candidates.push({
      stepType: "SHEET",
      orderIndex: sheetOrderIndex,
      nodeId: makeNodeId(sheetOrderIndex),
      touch: subStep,
    });
  }

  // Single batched cache check for all sprite nodes
  const cachedNodes = await tx.spriteNode.findMany({
    where: { nodeId: { in: candidates.map((c) => c.nodeId) } },
    select: { nodeId: true },
  });
  const cachedSet = new Set(cachedNodes.map((n) => n.nodeId));

  const baseFields = {
    ...payload,
    spriteSlug: sprite.slug,
    spriteName: sprite.name,
    persona: sprite.persona,
    nativeVoiceId: spriteProfile.nativeVoiceId,
    targetVoiceId: spriteProfile.targetVoiceId,
    foundationCourseId: courseId,
    foundationLessonId: lessonId,
    spriteProfileId: spriteProfile.id,
  };

  const baseMetadata = {
    type: payload.type,
    userId: payload.userId,
    courseId,
    foundationCourseId: courseId,
    foundationLessonId: lessonId,
    spriteProfileId: spriteProfile.id,
    nativeLanguage: spriteProfile.nativeLanguage,
    targetLanguage: spriteProfile.targetLanguage,
    day: spoon,
    spoon,
    milestoneIndex,
  };

  const coreTaskPayload = JSON.stringify({
    ...baseFields,
    spriteOrderIndex: spoonOrderIndex,
    orderIndex: spoonOrderIndex,
    nodeId: spoonNodeId,
  });

  const coreMetadata = {
    ...baseMetadata,
    spriteOrderIndex: spoonOrderIndex,
    orderIndex: spoonOrderIndex,
    nodeId: spoonNodeId,
  };

  const [lessonTask, vocabTask] = await Promise.all([
    tx.systemTask.create({
      data: {
        type: SystemTaskType.SPOON_GENERATION,
        payload: coreTaskPayload,
        metadata: coreMetadata,
      },
    }),
    tx.systemTask.create({
      data: {
        type: SystemTaskType.VOCAB_BRIDGE_GENERATION,
        payload: coreTaskPayload,
        metadata: coreMetadata,
      },
    }),
  ]);

  // Create SPRITE_NOTIFICATION_GENERATION tasks only for uncached nodes
  const spriteJobs: PendingSpriteJob[] = [];
  for (const step of candidates) {
    if (cachedSet.has(step.nodeId)) continue;

    const task = await tx.systemTask.create({
      data: {
        type: SystemTaskType.SPRITE_NOTIFICATION_GENERATION,
        payload: JSON.stringify({
          ...baseFields,
          stepType: step.stepType,
          subStep,
          ...(step.touch ? { touch: step.touch } : {}),
          spriteOrderIndex: step.orderIndex,
          orderIndex: step.orderIndex,
          nodeId: step.nodeId,
        }),
        metadata: {
          ...baseMetadata,
          stepType: step.stepType,
          ...(step.touch ? { touch: step.touch } : {}),
          spriteOrderIndex: step.orderIndex,
          orderIndex: step.orderIndex,
          nodeId: step.nodeId,
        },
      },
    });

    spriteJobs.push({
      stepType: step.stepType,
      orderIndex: step.orderIndex,
      nodeId: step.nodeId,
      taskId: task.id,
      webhookUrl: hookUrl(task.id),
      touch: step.touch,
    });
  }

  return {
    courseId,
    lessonId,
    taskId: lessonTask.id,
    vocabTaskId: vocabTask.id,
    spriteProfileId: spriteProfile.id,
    webhookUrl: hookUrl(lessonTask.id),
    vocabWebhookUrl: hookUrl(vocabTask.id),
    spriteWebhookUrl:
      spriteJobs.find((j) => j.stepType === "SPOON")?.webhookUrl ?? null,
    spriteSlug: sprite.slug,
    spriteName: sprite.name,
    persona: sprite.persona,
    nativeVoiceId: spriteProfile.nativeVoiceId,
    targetVoiceId: spriteProfile.targetVoiceId,
    spriteJobs,
  };
}