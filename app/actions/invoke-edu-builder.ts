// app/actions/invoke-edu-builder.ts
"use server";

import { JsonValue } from "@prisma/client/runtime/library";
import { prisma } from "@/lib/prisma";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { setupFirstLesson } from "@/lib/foundation/setup-first-lesson";
import { setupNextLesson } from "@/lib/foundation/setup-next-lesson";
import { ensureMilestoneVerbSheet } from "@/lib/foundation/ensure-milestone-sheet";
import type { LessonDbContext } from "@/lib/foundation/lesson-tasks";
import {
  normalizeGender,
  claimSubscriptionForUser,
  resolveHistoricalContext,
  buildSpritePayload,
  dispatchEduAndSpriteLambdas,
} from "@/lib/foundation/invoke-helper";
import type { SpriteSlug } from "@/lib/sprites/voices";
import { invokeTrialBuilder } from "./invoke-trial-builder";
import { MAX_COURSE_SPOONS } from "@/lib/foundation/curriculum-limits";

export type { LessonDbContext };

export interface InvokeEduBuilderPayload {
  userId: string;
  firstName: string;
  gender: string;
  foundationCourseId?: string;
  spoon: number;
  nativeLanguage: string;
  targetLanguage: string;
  levelBand: string;
  goal: string;
  scriptComfort: string;
  type: string;
  isOnboarding: boolean;
  previous_lessons?: JsonValue[];
  sessionId?: string;

  // Sprite fields
  spriteSlug?: SpriteSlug;
  nativeVoiceId?: string;
  targetVoiceId?: string;

  yesterdayAttempted?: string[];
  yesterdayLanded?: string[];
}

export type InvokeEduBuilderResult =
  | { ok: true; lessonId: string; taskId: string }
  | { ok: false; error: string; requiresUpgrade?: boolean };

export async function invokeEduBuilder(
  payload: InvokeEduBuilderPayload,
): Promise<InvokeEduBuilderResult> {
  if (payload.sessionId) {
    await claimSubscriptionForUser(payload.userId, payload.sessionId);
  }

  const entitlements = await getUserEntitlements(payload.userId);

  if (entitlements.isTrial && Number(payload.spoon) > 3) {
    return {
      ok: false,
      requiresUpgrade: true,
      error:
        "Free trial includes Milestone 1 (Spoons 1–3). Upgrade to unlock Milestone 2!",
    };
  }

  if (entitlements.isTrial) {
    return invokeTrialBuilder(payload);
  }

  if (!entitlements.isTrial && entitlements.plan !== "ADMIN") {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const usedThisMonth = await prisma.foundationLesson.count({
      where: { userId: payload.userId, createdAt: { gte: thirtyDaysAgo } },
    });
    if (usedThisMonth >= entitlements.monthlySpoonLimit) {
      return {
        ok: false,
        requiresUpgrade: true,
        error: `You've reached your monthly limit of ${entitlements.monthlySpoonLimit} Spoons.`,
      };
    }
  }

  // Right after the `if (entitlements.isTrial)` checks:
  if (Number(payload.spoon) > MAX_COURSE_SPOONS) {
    return {
      ok: false,
      error: `Course complete — maximum of ${MAX_COURSE_SPOONS} Spoons reached.`,
    };
  }

  const normalizedPayload: InvokeEduBuilderPayload = {
    ...payload,
    gender: normalizeGender(payload.gender),
    levelBand: (payload.levelBand || "zero").toLowerCase(),
    goal: (payload.goal || "general").toLowerCase(),
  };

  if (normalizedPayload.isOnboarding && normalizedPayload.targetLanguage) {
    await Promise.all([
      prisma.accountSettings
        .upsert({
          where: { userId: normalizedPayload.userId },
          create: { userId: normalizedPayload.userId },
          update: {},
        })
        .catch((e) =>
          console.warn("AccountSettings default upsert skipped:", e),
        ),
      prisma.languageProfile
        .upsert({
          where: {
            userId_languageCode: {
              userId: normalizedPayload.userId,
              languageCode: normalizedPayload.targetLanguage,
            },
          },
          create: {
            userId: normalizedPayload.userId,
            languageCode: normalizedPayload.targetLanguage,
            levelBand: normalizedPayload.levelBand,
            goal: normalizedPayload.goal,
          } as any,
          update: {
            levelBand: normalizedPayload.levelBand,
            goal: normalizedPayload.goal,
          } as any,
        })
        .catch((e) =>
          console.warn("LanguageProfile levelBand upsert skipped:", e),
        ),
    ]);
  }

  let dbContext: LessonDbContext;
  try {
    dbContext = normalizedPayload.isOnboarding
      ? await setupFirstLesson(normalizedPayload)
      : await setupNextLesson(normalizedPayload);
  } catch (error) {
    console.error("❌ Lesson setup failed:", error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Setup failed",
    };
  }

  const courseMeta = await prisma.foundationCourse.findUnique({
    where: { id: dbContext.courseId },
    select: { isHardMode: true },
  });
  const isHardModeCourse = courseMeta?.isHardMode ?? false;

  const milestoneIndex = Math.ceil(normalizedPayload.spoon / 3);
  const milestoneSubStep = ((normalizedPayload.spoon - 1) % 3) + 1;

  const hist =
    !normalizedPayload.isOnboarding && dbContext.courseId
      ? await resolveHistoricalContext(
          dbContext.courseId,
          dbContext.lessonId,
          normalizedPayload,
          isHardModeCourse,
        )
      : {
          previous_lessons: [],
          yesterdayLanded: [],
          resolvedLevelBand: normalizedPayload.levelBand,
          resolvedGoal: normalizedPayload.goal,
          resolvedGender: normalizedPayload.gender,
          resolvedFirstName: normalizedPayload.firstName || "there",
        };

  const lambdaPayload = {
    ...normalizedPayload,
    type: "lang",
    day: normalizedPayload.spoon,
    milestoneIndex,
    subStep: milestoneSubStep,
    isHardMode: isHardModeCourse,
    foundationCourseId: dbContext.courseId,
    foundationLessonId: dbContext.lessonId,
    webhookUrl: dbContext.webhookUrl,
    vocabWebhookUrl: dbContext.vocabWebhookUrl,
    spriteWebhookUrl: dbContext.spriteWebhookUrl,
    spriteSlug: dbContext.spriteSlug || normalizedPayload.spriteSlug || "vox",
    spriteName: dbContext.spriteName || "Vox",
    persona: dbContext.persona || "",
    nativeVoiceId: dbContext.nativeVoiceId || normalizedPayload.nativeVoiceId,
    targetVoiceId: dbContext.targetVoiceId || normalizedPayload.targetVoiceId,
    levelBand: hist.resolvedLevelBand || "zero",
    goal: hist.resolvedGoal || "general",
    gender: hist.resolvedGender,
    firstName: hist.resolvedFirstName || "there",
    previous_lessons:
      hist.previous_lessons.length > 0
        ? hist.previous_lessons
        : normalizedPayload.previous_lessons,
    yesterdayAttempted:
      hist.yesterdayLanded.length > 0
        ? hist.yesterdayLanded
        : normalizedPayload.yesterdayAttempted,
    yesterdayLanded:
      hist.yesterdayLanded.length > 0
        ? hist.yesterdayLanded
        : normalizedPayload.yesterdayLanded,
  };

  const spriteDispatches = dbContext.spriteJobs.map((job) => ({
    taskId: job.taskId,
    payload: buildSpritePayload(job, {
      spoonNumber: normalizedPayload.spoon,
      milestoneIndex,
      milestoneSubStep,
      dbContext,
      normalizedPayload,
      resolvedLevelBand: hist.resolvedLevelBand,
      resolvedGoal: hist.resolvedGoal,
    }),
  }));

  try {
    if (!isHardModeCourse && milestoneSubStep === 1) {
      await ensureMilestoneVerbSheet({
        milestoneIndex,
        nativeLanguage: normalizedPayload.nativeLanguage,
        targetLanguage: normalizedPayload.targetLanguage,
      }).catch((e) => console.warn("[AUTO-SHEET] non-fatal:", e));
    }

    await dispatchEduAndSpriteLambdas({
      dbContext,
      lambdaPayload,
      spriteDispatches,
    });

    return { ok: true, lessonId: dbContext.lessonId, taskId: dbContext.taskId };
  } catch {
    return {
      ok: false,
      error: "Could not start the next lesson. Please try again.",
    };
  }
}