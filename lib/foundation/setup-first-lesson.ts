// lib/foundation/setup-first-lesson.ts
"use server";

import { Gender, Languages } from "@prisma/client";
import type { InvokeEduBuilderPayload } from "@/app/actions/invoke-edu-builder";
import { prisma } from "@/lib/prisma";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import {
  createLessonBuildTasks,
  type LessonDbContext,
} from "./lesson-tasks";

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

function toGender(g?: string | null): Gender {
  const upper = String(g || "").trim().toUpperCase();
  if (upper === "F" || upper === "FEMALE") return Gender.F;
  if (upper === "M" || upper === "MALE") return Gender.M;
  return Gender.N;
}

export async function setupFirstLesson(
  payload: InvokeEduBuilderPayload,
): Promise<LessonDbContext> {
  return prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: payload.userId },
      data: {
        nativeLanguage: toLanguage(payload.nativeLanguage),
        targetLanguage: toLanguage(payload.targetLanguage),
        gender: toGender(payload.gender),
      },
    });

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

    const spriteProfile = await tx.spriteProfile.upsert({
      where: { userId: payload.userId },
      update: {
        spriteId: sprite.id,
        nativeLanguage: payload.nativeLanguage,
        targetLanguage: payload.targetLanguage,
        nativeVoiceId,
        targetVoiceId,
        energy: 3,
        maxEnergy: 3,
      },
      create: {
        userId: payload.userId,
        spriteId: sprite.id,
        nativeLanguage: payload.nativeLanguage,
        targetLanguage: payload.targetLanguage,
        nativeVoiceId,
        targetVoiceId,
        energy: 3,
        maxEnergy: 3,
      },
    });

    const cacheKey = `${payload.userId}-${payload.nativeLanguage}-${payload.targetLanguage}-${payload.levelBand}-${payload.goal}`;

    const course = await tx.foundationCourse.upsert({
      where: { userId_cacheKey: { userId: payload.userId, cacheKey } },
      update: {
        targetLanguage: payload.targetLanguage,
        nativeLanguage: payload.nativeLanguage,
      },
      create: {
        user: { connect: { id: payload.userId } },
        targetLanguage: payload.targetLanguage,
        nativeLanguage: payload.nativeLanguage,
        cacheKey,
        isHardMode: false,
      },
    });

    const lesson = await tx.foundationLesson.upsert({
      where: {
        foundationCourseId_orderIndex: {
          foundationCourseId: course.id,
          orderIndex: payload.spoon,
        },
      },
      update: {},
      create: {
        user: { connect: { id: payload.userId } },
        course: { connect: { id: course.id } },
        orderIndex: payload.spoon,
      },
    });

    return createLessonBuildTasks(tx, {
      payload,
      courseId: course.id,
      isHardMode: false,
      lessonId: lesson.id,
      spriteProfile,
      sprite,
    });
  });
}