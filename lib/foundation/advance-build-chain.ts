// lib/foundation/advance-build-chain.ts
"use server";

import { prisma } from "@/lib/prisma";
import { toLanguageCode } from "@/lib/languages";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { invokeEduBuilder } from "@/app/actions/invoke-edu-builder";
import { invokeTrialBuilder } from "@/app/actions/invoke-trial-builder";
import { triggerMilestoneBossAndNextSpoon } from "@/lib/foundation/trigger-milestone-boss";


import {
  MAX_COURSE_MILESTONES,
  MAX_COURSE_SPOONS,
} from "@/lib/foundation/curriculum-limits";



export async function advanceMilestoneBuildChain({
  courseId,
  completedSpoonNumber,
}: {
  courseId: string;
  completedSpoonNumber: number;
}) {
  try {
    const milestoneIndex = Math.ceil(completedSpoonNumber / 3);
    const subStep = ((completedSpoonNumber - 1) % 3) + 1;

    const course = await prisma.foundationCourse.findUnique({
      where: { id: courseId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            gender: true,
          },
        },
      },
    });

    if (!course) return;

    const entitlements = await getUserEntitlements(course.userId);

    // Free Trial covers Milestone 1 only (Spoons 1-3, Bridges 1-3, manger sheet, Boss 1 & Graduation)
    if (entitlements.isTrial && milestoneIndex > 1) {
      return;
    }

    if (subStep === 1 || subStep === 2) {
      const currentLesson = await prisma.foundationLesson.findUnique({
        where: {
          foundationCourseId_orderIndex: {
            foundationCourseId: courseId,
            orderIndex: completedSpoonNumber,
          },
        },
        select: { id: true, lessonHandoff: true },
      });

      if (!currentLesson?.lessonHandoff) return;

      // Inside advanceMilestoneBuildChain (before checking existingNextLesson):
      const nextSpoonNumber = completedSpoonNumber + 1;
      if (nextSpoonNumber > MAX_COURSE_SPOONS) return;

      const existingNextLesson = await prisma.foundationLesson.findUnique({
        where: {
          foundationCourseId_orderIndex: {
            foundationCourseId: courseId,
            orderIndex: nextSpoonNumber,
          },
        },
        select: { id: true },
      });

      if (existingNextLesson) return;

      const builderPayload = {
        userId: course.userId,
        firstName: course.user?.firstName || "Learner",
        gender: course.user?.gender || "N",
        foundationCourseId: courseId,
        spoon: nextSpoonNumber,
        nativeLanguage: toLanguageCode(course.nativeLanguage),
        targetLanguage: toLanguageCode(course.targetLanguage),
        levelBand: "unspecified",
        goal: "unspecified",
        scriptComfort: "unspecified",
        type: "lang",
        isOnboarding: false,
      };

      if (entitlements.isTrial) {
        await invokeTrialBuilder(builderPayload);
      } else {
        await invokeEduBuilder(builderPayload);
      }
      return;
    }

    if (subStep === 3) {
      const startIndex = (milestoneIndex - 1) * 3 + 1;
      const endIndex = milestoneIndex * 3;

      const [lessons, bridges] = await Promise.all([
        prisma.foundationLesson.findMany({
          where: {
            foundationCourseId: courseId,
            orderIndex: { gte: startIndex, lte: endIndex },
          },
          select: { id: true, lessonHandoff: true, grammarContent: true },
        }),
        prisma.foundationBridge.findMany({
          where: {
            foundationCourseId: courseId,
            bridgeIndex: { gte: startIndex, lte: endIndex },
          },
          select: { id: true, vocabMoment: true },
        }),
      ]);

      const allLessonsReady =
        lessons.length === 3 &&
        lessons.every((l) => Boolean(l.lessonHandoff && l.grammarContent));
      const allBridgesReady =
        bridges.length === 3 && bridges.every((b) => Boolean(b.vocabMoment));

      if (!allLessonsReady || !allBridgesReady) return;

      // Builds Boss Stage + Milestone Graduation (never pre-bakes Milestone 2 for Trial!)
      await triggerMilestoneBossAndNextSpoon({
        userId: course.userId,
        courseId,
        milestoneIndex,
        prebakeNextSpoon: false,
      });
    }
  } catch (err) {
    console.error("❌ [DaisyChain] advanceMilestoneBuildChain failed:", err);
  }
}

export async function startNextMilestoneDaisyChain({
  courseId,
  currentMilestoneIndex,
}: {
  courseId: string;
  currentMilestoneIndex: number;
}) {
  try {
    const course = await prisma.foundationCourse.findUnique({
      where: { id: courseId },
      include: {
        user: {
          select: {
            firstName: true,
            gender: true,
          },
        },
      },
    });
    if (!course) return;

    const entitlements = await getUserEntitlements(course.userId);
    if (entitlements.isTrial) {
      return;
    }

   // Inside startNextMilestoneDaisyChain:
    if (currentMilestoneIndex >= MAX_COURSE_MILESTONES) {
      console.log(
        `🏁 [DaisyChain] Course ${courseId} (hard=${course.isHardMode}) reached final Milestone ${currentMilestoneIndex}.`,
      );
      return;
    }
    
    const nextSpoonNumber = currentMilestoneIndex * 3 + 1;

    if (course.isHardMode) {
      const standardCourse = await prisma.foundationCourse.findFirst({
        where: { userId: course.userId, isHardMode: false },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });
      if (standardCourse) {
        const standardMirrorLesson = await prisma.foundationLesson.findUnique({
          where: {
            foundationCourseId_orderIndex: {
              foundationCourseId: standardCourse.id,
              orderIndex: nextSpoonNumber,
            },
          },
          select: { id: true, completedAt: true },
        });
        if (!standardMirrorLesson?.completedAt) {
          console.log(
            `⏸️ [HardMode] Waiting to build Hard Spoon ${nextSpoonNumber} until Standard Spoon ${nextSpoonNumber} is completed.`,
          );
          return;
        }
      }
    }

    const existingNextSpoon = await prisma.foundationLesson.findUnique({
      where: {
        foundationCourseId_orderIndex: {
          foundationCourseId: courseId,
          orderIndex: nextSpoonNumber,
        },
      },
      select: { id: true },
    });

    if (existingNextSpoon) return;

    await invokeEduBuilder({
      userId: course.userId,
      firstName: course.user?.firstName || "Learner",
      gender: course.user?.gender || "N",
      foundationCourseId: courseId,
      spoon: nextSpoonNumber,
      nativeLanguage: toLanguageCode(course.nativeLanguage),
      targetLanguage: toLanguageCode(course.targetLanguage),
      levelBand: "unspecified",
      goal: "unspecified",
      scriptComfort: "unspecified",
      type: "lang",
      isOnboarding: false,
    });
  } catch (err) {
    console.error("❌ [DaisyChain] startNextMilestoneDaisyChain failed:", err);
  }
}

export async function activateHardModeTrack(
  standardCourseId: string,
): Promise<{ ok: boolean; alreadyActive?: boolean; error?: string }> {
  try {
    const standardCourse = await prisma.foundationCourse.findUnique({
      where: { id: standardCourseId },
      include: { user: { select: { firstName: true, gender: true } } },
    });

    if (!standardCourse) return { ok: false, error: "Course not found" };
    const userId = standardCourse.userId;

    let hardCourse = await prisma.foundationCourse.findFirst({
      where: {
        userId,
        isHardMode: true,
      },
      orderBy: { createdAt: "desc" },
      include: { lessons: { select: { id: true, orderIndex: true } } },
    });

    if (hardCourse && hardCourse.lessons.some((l) => l.orderIndex === 1)) {
      return { ok: true, alreadyActive: true };
    }

    if (!hardCourse) {
      hardCourse = await prisma.foundationCourse.create({
        data: {
          userId,
          nativeLanguage: standardCourse.nativeLanguage,
          targetLanguage: standardCourse.targetLanguage,
          isHardMode: true,
          cacheKey: `${standardCourse.cacheKey}:hard`,
        },
        include: { lessons: { select: { id: true, orderIndex: true } } },
      });
    }

    const res = await invokeEduBuilder({
      userId,
      firstName: standardCourse.user?.firstName || "Learner",
      gender: standardCourse.user?.gender || "N",
      foundationCourseId: hardCourse.id,
      spoon: 1,
      nativeLanguage: toLanguageCode(standardCourse.nativeLanguage),
      targetLanguage: toLanguageCode(standardCourse.targetLanguage),
      levelBand: "unspecified",
      goal: "unspecified",
      scriptComfort: "unspecified",
      type: "lang",
      isOnboarding: false,
    });

    if (!res.ok) return { ok: false, error: res.error };
    return { ok: true };
  } catch (err) {
    console.error("❌ [HardMode] activateHardModeTrack failed:", err);
    return { ok: false, error: "Failed to activate Hard Mode" };
  }
}