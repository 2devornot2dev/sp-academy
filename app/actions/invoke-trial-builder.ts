// app/actions/invoke-trial-builder.ts
"use server";

import { lambda, createCommand } from "@/lib/aws/lambda";
import { prisma } from "@/lib/prisma";
import { setupFirstLesson } from "@/lib/foundation/setup-first-lesson";
import { setupNextLesson } from "@/lib/foundation/setup-next-lesson";
import { ensureMilestoneVerbSheet } from "@/lib/foundation/ensure-milestone-sheet";
import { buildSpritePayload } from "@/lib/foundation/invoke-helper";
import { Gender, Languages, PaymentStatus, Prisma } from "@prisma/client";
import { setLiveTaskState } from "@/app/actions/system-task-actions";
import { notifyNewTrial } from "@/lib/telegram";
import type {
  InvokeEduBuilderPayload,
  InvokeEduBuilderResult,
} from "./invoke-edu-builder";

function normalizeGender(g?: string | null): "M" | "F" | "N" {
  if (!g) return "N";
  const upper = g.trim().toUpperCase();
  if (upper === "M" || upper === "MALE") return "M";
  if (upper === "F" || upper === "FEMALE") return "F";
  return "N";
}

const CODE_TO_ENUM: Record<string, string> = {
  en: "ENGLISH",
  fr: "FRENCH",
  es: "SPANISH",
  de: "GERMAN",
  it: "ITALIAN",
  pt: "PORTUGUESE",
};

function toLanguage(v?: string | null): Languages | undefined {
  if (!v) return undefined;
  const raw = v.trim();
  const candidate =
    CODE_TO_ENUM[raw.split("-")[0].toLowerCase()] ?? raw.toUpperCase();
  return (Object.values(Languages) as string[]).includes(candidate)
    ? (candidate as Languages)
    : undefined;
}

export async function invokeTrialBuilder(
  payload: InvokeEduBuilderPayload,
): Promise<InvokeEduBuilderResult> {
  const day = Math.max(1, Number(payload.spoon) || 1);
  if (day > 3) {
    return {
      ok: false,
      requiresUpgrade: true,
      error:
        "Free trial includes Milestone 1 (Spoons 1–3). Upgrade to unlock Milestone 2!",
    };
  }

  const cleanGender = normalizeGender(payload.gender);
  const normalizedPayload: InvokeEduBuilderPayload = {
    ...payload,
    spoon: day,
    gender: cleanGender,
    levelBand: (payload.levelBand || "zero").toLowerCase(),
    goal: (payload.goal || "general").toLowerCase(),
  };

  // 1. On onboarding (Day 1), persist user profile + create TRIAL billing row (never overwriting PAID!)
  if (day === 1 || normalizedPayload.isOnboarding) {
    await Promise.all([
      prisma.user
        .update({
          where: { id: normalizedPayload.userId },
          data: {
            nativeLanguage: toLanguage(normalizedPayload.nativeLanguage),
            targetLanguage: toLanguage(normalizedPayload.targetLanguage),
            gender: cleanGender as Gender,
          },
        })
        .catch((e) => console.warn("User language update skipped:", e)),

      prisma.billingInformation.upsert({
        where: { userId: normalizedPayload.userId },
        create: {
          userId: normalizedPayload.userId,
          paymentStatus: PaymentStatus.TRIAL,
          isActive: false, // Prevents accidental PAID entitlement if currentPlan defaults to FOUNDER
        },
        update: {}, // Never downgrade an existing PAID user back to TRIAL!
      }),

      normalizedPayload.targetLanguage
        ? prisma.languageProfile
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
            )
        : Promise.resolve(),
    ]);
  }

  // 2. Set up Lesson, Course, SystemTasks & SpriteProfile (Day 1 vs Days 2-3)
  let dbContext;
  try {
    dbContext =
      normalizedPayload.isOnboarding || !normalizedPayload.foundationCourseId
        ? await setupFirstLesson(normalizedPayload)
        : await setupNextLesson(normalizedPayload);
  } catch (error) {
    console.error("❌ Trial lesson setup failed:", error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Trial setup failed",
    };
  }

  // 3. Assemble payload for spoon-trial-builder
  const trialLambdaPayload = {
    ...normalizedPayload,
    type: "lang",
    day,
    milestoneIndex: 1,
    subStep: day,
    levelBand: normalizedPayload.levelBand,
    goal: normalizedPayload.goal,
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
  };

  const spriteDispatches = (dbContext.spriteJobs || []).map((job) => ({
    taskId: job.taskId,
    payload: buildSpritePayload(job, {
      spoonNumber: day,
      milestoneIndex: 1,
      milestoneSubStep: day,
      dbContext,
      normalizedPayload,
      resolvedLevelBand: normalizedPayload.levelBand,
      resolvedGoal: normalizedPayload.goal,
    }),
  }));

  // 4. Save payloads to SystemTasks + ensure Milestone 1 Verb Sheet on Day 1
  await Promise.all([
    prisma.systemTask
      .update({
        where: { id: dbContext.taskId },
        data: {
          payload: trialLambdaPayload as unknown as Prisma.InputJsonValue,
        },
      })
      .catch((e) => console.warn("Could not save payload to SystemTask:", e)),
    ...spriteDispatches.map((job) =>
      prisma.systemTask
        .update({
          where: { id: job.taskId },
          data: { payload: job.payload as Prisma.InputJsonValue },
        })
        .catch(() => {}),
    ),
    day === 1
      ? ensureMilestoneVerbSheet({
          milestoneIndex: 1,
          nativeLanguage: normalizedPayload.nativeLanguage,
          targetLanguage: normalizedPayload.targetLanguage,
        }).catch((e) => console.warn("[TRIAL AUTO-SHEET] non-fatal:", e))
      : Promise.resolve(),
  ]);

  // 5. Tell Redis we are building Trial Spoon
  await setLiveTaskState(normalizedPayload.userId, {
    taskId: dbContext.taskId,
    taskType: "SPOON_GENERATION",
    status: "BUILDING",
    label: `Spoon ${day} Trial Lesson`,
    courseId: dbContext.courseId,
    spoon: day,
    updatedAt: new Date().toISOString(),
  });

  // 6. Invoke spoon-trial-builder (+ sprite notifications)
  try {
    const [response] = await Promise.all([
      lambda.send(
        createCommand({
          functionName: "spoon-trial-builder",
          payload: { body: JSON.stringify(trialLambdaPayload) },
          invocationType: "Event",
        }),
      ),
      ...spriteDispatches.map((job) =>
        lambda.send(
          createCommand({
            functionName: "spoon-sprite-builder",
            payload: { body: JSON.stringify(job.payload) },
            invocationType: "Event",
          }),
        ),
      ),
    ]);

    if (response.StatusCode !== 202) {
      throw new Error(
        `Trial lambda failed with status: ${response.StatusCode}`,
      );
    }

    if (day === 1) {
      void notifyNewTrial(normalizedPayload.targetLanguage);
    }

    return { ok: true, lessonId: dbContext.lessonId, taskId: dbContext.taskId };
  } catch (err) {
    console.error("❌ Error invoking spoon-trial-builder:", err);

    await prisma.systemTask
      .updateMany({
        where: {
          id: {
            in: [
              dbContext.taskId,
              dbContext.vocabTaskId,
              ...(dbContext.spriteJobs || []).map((j) => j.taskId),
            ],
          },
        },
        data: { status: "FAILED" },
      })
      .catch(() => {});

    await prisma.foundationLesson
      .delete({ where: { id: dbContext.lessonId } })
      .catch(() => {});

    return { ok: false, error: "Could not start free trial." };
  }
}