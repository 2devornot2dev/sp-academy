// lib/foundation/setup-next-lesson.ts
"use server";

import type { InvokeEduBuilderPayload } from "@/app/actions/invoke-edu-builder";
import { prisma } from "@/lib/prisma";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import {
  createLessonBuildTasks,
  type LessonDbContext,
} from "./lesson-tasks";

export async function setupNextLesson(
  payload: InvokeEduBuilderPayload,
): Promise<LessonDbContext> {
  const { foundationCourseId, userId, spoon } = payload;
  if (!foundationCourseId) {
    throw new Error("Missing foundationCourseId for returning user.");
  }

  const existing = await prisma.foundationLesson.findUnique({
    where: {
      foundationCourseId_orderIndex: { foundationCourseId, orderIndex: spoon },
    },
    select: { id: true, title: true, visualContent: true },
  });

  if (existing && (existing.title || existing.visualContent)) {
    throw new Error(`Lesson ${spoon} already exists and is ready.`);
  }

  return prisma.$transaction(async (tx) => {
    const course = await tx.foundationCourse.findUnique({
      where: { id: foundationCourseId },
      select: { isHardMode: true },
    });

    let spriteProfile = await tx.spriteProfile.findUnique({
      where: { userId },
      include: { sprite: true },
    });

    if (!spriteProfile) {
      const {
        spriteSlug: chosenSlug,
        nativeVoiceId,
        targetVoiceId,
      } = getLockedSpriteVoices(
        payload.spriteSlug,
        payload.nativeLanguage,
        payload.targetLanguage,
      );

      const sprite = await tx.sprite.findUnique({
        where: { slug: chosenSlug },
      });

      if (!sprite) {
        throw new Error(
          `Sprite "${chosenSlug}" not found. Run seed-sprites first.`,
        );
      }

      spriteProfile = await tx.spriteProfile.create({
        data: {
          userId,
          spriteId: sprite.id,
          nativeLanguage: payload.nativeLanguage,
          targetLanguage: payload.targetLanguage,
          nativeVoiceId,
          targetVoiceId,
          energy: 3,
          maxEnergy: 3,
        },
        include: { sprite: true },
      });
    }

    const lesson = await tx.foundationLesson.upsert({
      where: {
        foundationCourseId_orderIndex: {
          foundationCourseId,
          orderIndex: spoon,
        },
      },
      create: {
        user: { connect: { id: userId } },
        course: { connect: { id: foundationCourseId } },
        orderIndex: spoon,
      },
      update: {},
    });

    return createLessonBuildTasks(tx, {
      payload,
      courseId: foundationCourseId,
      isHardMode: Boolean(course?.isHardMode),
      lessonId: lesson.id,
      spriteProfile,
      sprite: spriteProfile.sprite,
    });
  });
}