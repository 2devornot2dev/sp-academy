// lib/system-tasks/handlers/handler-freestyle-review.ts
import { prisma } from "@/lib/prisma";
import {
  SystemTask,
  LambdaStatus,
  SessionStatus,
  Prisma,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { FreestyleReviewWebhookSchema } from "@/lib/schema/freestyle-review-schema";
import { pusherServer } from "@/lib/pusher-server";
import { invalidateDossierCache } from "@/lib/sprites/get-cached-dossier";

export async function handleFreestyleReview(task: SystemTask, body: unknown) {
  try {
    const parsedResult = FreestyleReviewWebhookSchema.safeParse(body);

    if (!parsedResult.success) {
      console.error(
        "❌ [FREESTYLE REVIEW] Invalid Webhook Payload:",
        parsedResult.error.flatten
          ? parsedResult.error.flatten()
          : parsedResult.error,
      );
      return NextResponse.json(
        {
          message: "Invalid payload",
          errors: parsedResult.error.flatten
            ? parsedResult.error.flatten()
            : parsedResult.error,
        },
        { status: 400 },
      );
    }

    const { sessionId, status, review, error } = parsedResult.data;

    if (status === "FAILED") {
      console.error(
        `❌ [FREESTYLE REVIEW] Lambda failed for session ${sessionId}:`,
        error,
      );

      await prisma.freestyleReview.upsert({
        where: { freestyleSessionId: sessionId },
        update: { lambdaStatus: LambdaStatus.FAILED },
        create: {
          freestyleSessionId: sessionId,
          lambdaStatus: LambdaStatus.FAILED,
        },
      });

      await prisma.systemTask.update({
        where: { id: task.id },
        data: { status: "FAILED" },
      });

      await pusherServer.trigger(`session-${sessionId}`, "review:completed", {
        sessionId,
        status: "FAILED",
      });

      return NextResponse.json({ message: "Handled failure" }, { status: 200 });
    }

    if (!review) {
      throw new Error("SUCCESS status but no review data");
    }

    const {
      mistakes,
      overallFeedback,
      metrics,
      grammarAnalysis,
      vocabUpgrades,
      spriteOutro,
    } = review;

    const meta = (task.metadata as Record<string, any>) || {};
    const feedbackWithOutro = {
      ...overallFeedback,
      ...(spriteOutro ? { spriteOutro } : {}),
      tutorName: meta.tutorName || "Sophie",
      voiceGender: meta.voiceGender || "female",
    };

    const jsonOrNull = (v: unknown) =>
      v ? (v as Prisma.InputJsonValue) : Prisma.JsonNull;

    const updatedSession = await prisma.$transaction(async (tx) => {
      const data = {
        lambdaStatus: LambdaStatus.SUCCESS,
        mistakes: mistakes as Prisma.InputJsonValue[],
        overallFeedback: jsonOrNull(feedbackWithOutro),
        metrics: jsonOrNull(metrics),
        grammarAnalysis: jsonOrNull(grammarAnalysis),
        vocabUpgrades: jsonOrNull(vocabUpgrades),
      };

      await tx.freestyleReview.upsert({
        where: { freestyleSessionId: sessionId },
        update: data,
        create: { freestyleSessionId: sessionId, ...data },
      });

      const sess = await tx.freestyleSession.update({
        where: { id: sessionId },
        data: { status: SessionStatus.REVIEWED },
        select: { userId: true, targetLanguage: true },
      });

      await tx.systemTask.update({
        where: { id: task.id },
        data: { status: "COMPLETED" },
      });

      return sess;
    });

    // 5. UPDATE EXISTING TAUGHT WORDS ONLY (Never insert ad-hoc chat phrases or overwrite translations with coaching paragraphs!)
    try {
      const userId = updatedSession?.userId || meta.userId;
      const rawLang =
        updatedSession?.targetLanguage || meta.targetLanguage || "fr-FR";
      const targetLang =
        rawLang === "fr" ? "fr-FR" : rawLang === "es" ? "es-ES" : rawLang;

      if (userId) {
        const profile = await prisma.languageProfile.findUnique({
          where: {
            userId_languageCode: { userId, languageCode: targetLang },
          },
        });

        if (profile && Array.isArray(mistakes) && mistakes.length > 0) {
          for (const m of mistakes) {
            const cleanCorrection = (m.correction || "")
              .trim()
              .toLowerCase()
              .replace(/[.,!?;:"]+$/g, "")
              .trim();
            if (!cleanCorrection) continue;

            // Only increment tappedWrong if this word/phrase ALREADY exists as a taught lesson item in WordStat.
            // Never overwrite `translation` with `m.explanation` and never create new ad-hoc chat rows!
            await prisma.wordStat.updateMany({
              where: {
                languageProfileId: profile.id,
                word: cleanCorrection,
              },
              data: {
                tappedWrong: { increment: 1 },
              },
            });
          }
        }

        await invalidateDossierCache(userId);
      }
    } catch (matrixErr) {
      console.error(
        "[handleFreestyleReview] WordStat/Dossier update error:",
        matrixErr,
      );
    }

    // 6. Notify UI
    await pusherServer.trigger(`session-${sessionId}`, "review:completed", {
      sessionId,
      status: "SUCCESS",
    });

    return NextResponse.json(
      { message: "Review saved successfully" },
      { status: 200 },
    );
  } catch (err: any) {
    console.error("Error saving review:", err);

    await prisma.systemTask
      .update({
        where: { id: task.id },
        data: { status: "FAILED" },
      })
      .catch(console.error);

    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 },
    );
  }
}