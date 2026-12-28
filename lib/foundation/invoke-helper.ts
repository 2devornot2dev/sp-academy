// lib/foundation/invoke-helper.ts
import Stripe from "stripe";
import {
  Billing,
  BillingInterval,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { lambda, createCommand } from "@/lib/aws/lambda";
import { prisma } from "@/lib/prisma";
import type { InvokeEduBuilderPayload } from "@/app/actions/invoke-edu-builder";
import type { LessonDbContext, PendingSpriteJob } from "./lesson-tasks";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-02-24.acacia",
});

export function normalizeGender(g?: string | null): "M" | "F" | "N" {
  if (!g) return "N";
  const upper = g.trim().toUpperCase();
  if (upper === "M" || upper === "MALE") return "M";
  if (upper === "F" || upper === "FEMALE") return "F";
  return "N";
}

// ---------------------------------------------------------------------------
// 1. Stripe Subscription Transfer / Claiming
// ---------------------------------------------------------------------------
export async function claimSubscriptionForUser(
  userId: string,
  sessionId?: string,
) {
  if (!sessionId) return;

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const customerId = session.customer as string;
    const subscriptionId = session.subscription as string;

    if (!customerId && !subscriptionId) return;

    const existingBilling = await prisma.billingInformation.findFirst({
      where: {
        OR: [
          ...(subscriptionId ? [{ stripeSubscriptionId: subscriptionId }] : []),
          ...(customerId ? [{ stripeCustomerId: customerId }] : []),
        ],
      },
    });

    if (existingBilling) {
      if (existingBilling.userId !== userId) {
        const oldUserId = existingBilling.userId;

        await prisma.billingInformation.update({
          where: { id: existingBilling.id },
          data: { userId },
        });

        const oldUser = await prisma.user.findUnique({
          where: { id: oldUserId },
          include: { accounts: true, sessions: true },
        });

        if (
          oldUser &&
          oldUser.accounts.length === 0 &&
          oldUser.sessions.length === 0
        ) {
          await prisma.user.delete({ where: { id: oldUserId } }).catch(() => {});
        }

        console.log(`✅ Subscription transferred from ${oldUserId} to ${userId}`);
      }
      return;
    }

    let interval: BillingInterval = BillingInterval.MONTHLY;
    let nextBillingDate: Date | null = null;
    let cancelAtPeriodEnd = false;
    let resolvedPlan: Billing = Billing.FOUNDER_MONTHLY;

    if (subscriptionId) {
      const sub = await stripe.subscriptions.retrieve(subscriptionId);
      const subItem = sub.items.data[0];
      const priceId = subItem?.price?.id;
      const isAnnual = subItem?.price?.recurring?.interval === "year";

      interval = isAnnual
        ? BillingInterval.ANNUALLY
        : BillingInterval.MONTHLY;

      const founderIds = [
        process.env.STRIPE_FOUNDER_PRICE_ID,
        process.env.STRIPE_FOUNDER_MONTHLY_PRICE_ID,
        process.env.STRIPE_FOUNDER_YEARLY_PRICE_ID,
      ].filter(Boolean);

      const unlimitedIds = [
        process.env.STRIPE_UNLIMITED_PRICE_ID,
        process.env.STRIPE_PRO_MONTHLY_PRICE_ID,
        process.env.STRIPE_UNLIMITED_YEARLY_PRICE_ID,
      ].filter(Boolean);

      const metaPlan = (
        sub.metadata?.planId ||
        session.metadata?.planId ||
        ""
      ).toLowerCase();

      if (
        (priceId && unlimitedIds.includes(priceId)) ||
        metaPlan === "unlimited" ||
        metaPlan === "pro"
      ) {
        resolvedPlan = isAnnual ? Billing.PRO_ANNUALLY : Billing.PRO_MONTHLY;
      } else if (
        (priceId && founderIds.includes(priceId)) ||
        metaPlan === "founder"
      ) {
        resolvedPlan = isAnnual
          ? Billing.FOUNDER_ANNUALLY
          : Billing.FOUNDER_MONTHLY;
      } else {
        resolvedPlan = isAnnual
          ? Billing.FOUNDER_ANNUALLY
          : Billing.FOUNDER_MONTHLY;
      }

      const periodEnd =
        (sub as any).current_period_end ??
        (subItem as any)?.current_period_end;

      if (periodEnd) nextBillingDate = new Date(periodEnd * 1000);
      cancelAtPeriodEnd = sub.cancel_at_period_end;
    }

    await prisma.billingInformation.upsert({
      where: { userId },
      create: {
        userId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        currentPlan: resolvedPlan,
        billingInterval: interval,
        isActive: true,
        cancelAtPeriodEnd,
        paymentStatus: PaymentStatus.PAID,
        nextBillingDate,
        lastPaymentDate: new Date(),
      },
      update: {
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        currentPlan: resolvedPlan,
        billingInterval: interval,
        isActive: true,
        cancelAtPeriodEnd,
        paymentStatus: PaymentStatus.PAID,
        nextBillingDate,
        lastPaymentDate: new Date(),
      },
    });

    console.log(`✅ Subscription created/upgraded on-the-fly for ${userId}`);
  } catch (error) {
    console.error("❌ Failed to claim subscription:", error);
  }
}

// ---------------------------------------------------------------------------
// 2. Historical Context & Fallbacks (Standard + Hard Mode)
// ---------------------------------------------------------------------------
export async function resolveHistoricalContext(
  courseId: string,
  currentLessonId: string,
  payload: InvokeEduBuilderPayload,
  isHardModeCourse: boolean,
) {
  let resolvedLevelBand = payload.levelBand;
  let resolvedGoal = payload.goal;
  let resolvedGender = normalizeGender(payload.gender);
  let resolvedFirstName = payload.firstName;

  const standardCourse = isHardModeCourse
    ? await prisma.foundationCourse.findFirst({
        where: { userId: payload.userId, isHardMode: false },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      })
    : null;

  const unitStartOrder = (Math.ceil(payload.spoon / 3) - 1) * 3 + 1;
  const unitEndOrder = Math.ceil(payload.spoon / 3) * 3;

  const standardUnitLessonsPromise =
    isHardModeCourse && standardCourse
      ? prisma.foundationLesson.findMany({
          where: {
            foundationCourseId: standardCourse.id,
            orderIndex: { gte: unitStartOrder, lte: unitEndOrder },
            NOT: { lessonHandoff: { equals: Prisma.DbNull } },
          },
          orderBy: { orderIndex: "asc" },
          select: { orderIndex: true, title: true, lessonHandoff: true },
        })
      : Promise.resolve([]);

  const [pastLessonsInThisCourse, standardUnitLessons, firstTask, langProfile] =
    await Promise.all([
      prisma.foundationLesson.findMany({
        where: {
          foundationCourseId: courseId,
          id: { not: currentLessonId },
          orderIndex: { lt: payload.spoon },
          NOT: { lessonHandoff: { equals: Prisma.DbNull } },
        },
        orderBy: { orderIndex: "asc" },
        select: { orderIndex: true, title: true, lessonHandoff: true },
      }),
      standardUnitLessonsPromise,
      prisma.systemTask.findFirst({
        where: {
          type: "SPOON_GENERATION",
          metadata: {
            path: ["foundationCourseId"],
            equals: standardCourse?.id || courseId,
          },
        },
        orderBy: { createdAt: "asc" },
        select: { payload: true },
      }),
      prisma.languageProfile
        .findUnique({
          where: {
            userId_languageCode: {
              userId: payload.userId,
              languageCode: payload.targetLanguage,
            },
          },
        })
        .catch(() => null),
    ]);

  const combinedTaggedLessons = [
    ...standardUnitLessons.map((l) => ({ lesson: l, isHardMode: false })),
    ...pastLessonsInThisCourse.map((l) => ({
      lesson: l,
      isHardMode: isHardModeCourse,
    })),
  ];

  const previous_lessons = combinedTaggedLessons.map(
    ({ lesson: l, isHardMode }) => {
      const {
        wordAudio,
        wordLexicon,
        introNativeAudio,
        introTargetAudio,
        outroNativeAudio,
        outroTargetAudio,
        npcAudio,
        introNative,
        introTarget,
        outroNative,
        outroTarget,
        ...cleanHandoff
      } = (l.lessonHandoff as Record<string, any>) || {};
      return {
        day: l.orderIndex,
        isHardMode,
        historyKey: `${isHardMode ? "hard" : "std"}-${l.orderIndex}`,
        theme: l.title || cleanHandoff.theme || "",
        ...cleanHandoff,
      };
    },
  );

  let yesterdayLanded: string[] = [];
  if (combinedTaggedLessons.length > 0) {
    const lastHandoff = combinedTaggedLessons[combinedTaggedLessons.length - 1]
      .lesson.lessonHandoff as any;
    if (lastHandoff) {
      yesterdayLanded =
        lastHandoff.taughtChunks ||
        lastHandoff.targetPhrases ||
        lastHandoff.words ||
        [];
    }
  }

  let initialData: Record<string, any> | null = null;
  if (firstTask?.payload) {
    try {
      initialData =
        typeof firstTask.payload === "string"
          ? JSON.parse(firstTask.payload)
          : (firstTask.payload as Record<string, any>);
    } catch (e) {
      console.warn("Could not parse initial task payload:", e);
    }
  }

  const dbLevel = (langProfile as any)?.levelBand || initialData?.levelBand;
  if (
    dbLevel &&
    (!resolvedLevelBand ||
      resolvedLevelBand === "unspecified" ||
      resolvedLevelBand === "beginner")
  ) {
    resolvedLevelBand = dbLevel;
  }

  const dbGoal = (langProfile as any)?.goal || initialData?.goal;
  if (
    dbGoal &&
    (!resolvedGoal ||
      resolvedGoal === "unspecified" ||
      resolvedGoal === "general")
  ) {
    resolvedGoal = dbGoal;
  }

  if (resolvedGender === "N" && initialData?.gender) {
    resolvedGender = normalizeGender(initialData.gender);
  }
  if (!resolvedFirstName || resolvedFirstName === "Learner") {
    resolvedFirstName = initialData?.firstName || resolvedFirstName;
  }

  return {
    previous_lessons,
    yesterdayLanded,
    resolvedLevelBand: (resolvedLevelBand || "zero").toLowerCase(),
    resolvedGoal: (resolvedGoal || "general").toLowerCase(),
    resolvedGender,
    resolvedFirstName: resolvedFirstName || "there",
  };
}

// ---------------------------------------------------------------------------
// 3. Standardized Sprite Lambda Payload (SPOON | BRIDGE | SHEET)
// ---------------------------------------------------------------------------
export function buildSpritePayload(
  job: PendingSpriteJob,
  meta: {
    spoonNumber: number;
    milestoneIndex: number;
    milestoneSubStep: number;
    dbContext: LessonDbContext;
    normalizedPayload: InvokeEduBuilderPayload;
    resolvedLevelBand: string;
    resolvedGoal: string;
  },
) {
  const {
    spoonNumber,
    milestoneIndex,
    milestoneSubStep,
    dbContext,
    normalizedPayload,
    resolvedLevelBand,
    resolvedGoal,
  } = meta;

  return {
    spriteProfileId: dbContext.spriteProfileId,
    spriteSlug: dbContext.spriteSlug || normalizedPayload.spriteSlug || "vox",
    spriteName: dbContext.spriteName || "Vox",
    persona: dbContext.persona || "",
    nativeLanguage: normalizedPayload.nativeLanguage,
    targetLanguage: normalizedPayload.targetLanguage,
    nativeVoiceId: dbContext.nativeVoiceId || normalizedPayload.nativeVoiceId,
    targetVoiceId: dbContext.targetVoiceId || normalizedPayload.targetVoiceId,
    spoon: spoonNumber,
    milestoneIndex,
    subStep: milestoneSubStep,
    ...(job.touch ? { touch: job.touch } : {}),
    orderIndex: job.orderIndex,
    stepType: job.stepType,
    levelBand: resolvedLevelBand,
    goal: resolvedGoal,
    nodeId: job.nodeId,
    webhookUrl: job.webhookUrl,
  };
}

// ---------------------------------------------------------------------------
// 4. AWS Lambda Dispatcher & Atomic Error Rollback
// ---------------------------------------------------------------------------
export async function dispatchEduAndSpriteLambdas(input: {
  dbContext: LessonDbContext;
  lambdaPayload: Record<string, any>;
  spriteDispatches: Array<{ taskId: string; payload: Record<string, any> }>;
}) {
  const { dbContext, lambdaPayload, spriteDispatches } = input;

  await Promise.all([
    prisma.systemTask
      .update({
        where: { id: dbContext.taskId },
        data: { payload: lambdaPayload as Prisma.InputJsonValue },
      })
      .catch((e) =>
        console.warn("Could not save lambdaPayload to SystemTask:", e),
      ),
    ...spriteDispatches.map((job) =>
      prisma.systemTask
        .update({
          where: { id: job.taskId },
          data: { payload: job.payload as Prisma.InputJsonValue },
        })
        .catch(() => {}),
    ),
  ]);

  const invocations: Promise<any>[] = [
    lambda.send(
      createCommand({
        functionName: "spoon-edu-builder",
        payload: { body: JSON.stringify(lambdaPayload) },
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
  ];

  try {
    const [eduResponse] = await Promise.all(invocations);
    if (eduResponse.StatusCode !== 202) {
      throw new Error(`Unexpected lambda status: ${eduResponse.StatusCode}`);
    }
  } catch (error) {
    console.error("❌ Error invoking Lambda:", error);

    await prisma.systemTask
      .updateMany({
        where: {
          id: {
            in: [
              dbContext.taskId,
              dbContext.vocabTaskId,
              ...dbContext.spriteJobs.map((j) => j.taskId),
            ],
          },
        },
        data: { status: "FAILED" },
      })
      .catch((e) => console.error("Could not mark tasks failed", e));

    await prisma.foundationLesson
      .delete({ where: { id: dbContext.lessonId } })
      .catch((e) => console.error("Could not delete empty lesson", e));

    throw error;
  }
}