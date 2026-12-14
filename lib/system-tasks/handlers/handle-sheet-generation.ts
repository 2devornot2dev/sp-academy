// lib/system-tasks/handlers/handle-sheet-generation.ts
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma, SheetType, SystemTask, VerbCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SheetGenerationWebhookPayloadSchema } from "@/lib/schema/sheet-generation";
import { triggerSiblingNativeLanguageSheets } from "@/lib/foundation/ensure-milestone-sheet";

const VALID_VERB_CATEGORIES = new Set<string>([
  "CORE",
  "MOTION",
  "ACTION",
  "INTENT",
  "SOCIAL",
  "MIND",
  "SENSES",
]);

function resolveVerbCategory(
  rawCat?: unknown,
  targets?: string[],
): VerbCategory {
  const upper = String(rawCat || "")
    .trim()
    .toUpperCase();
  if (VALID_VERB_CATEGORIES.has(upper)) {
    return upper as VerbCategory;
  }
  const t = (targets || []).map((v) => v.toLowerCase());
  if (
    t.some((v) =>
      ["avoir", "être", "etre", "ser", "estar", "haber", "tener"].includes(v),
    )
  ) {
    return VerbCategory.CORE;
  }
  if (t.some((v) => ["aller", "venir", "partir", "sortir", "ir"].includes(v))) {
    return VerbCategory.MOTION;
  }
  if (
    t.some((v) =>
      ["pouvoir", "vouloir", "devoir", "poder", "querer"].includes(v),
    )
  ) {
    return VerbCategory.INTENT;
  }
  if (
    t.some((v) =>
      ["parler", "dire", "demander", "aimer", "donner", "hablar"].includes(v),
    )
  ) {
    return VerbCategory.SOCIAL;
  }
  if (
    t.some((v) =>
      ["savoir", "connaître", "penser", "croire", "comprendre", "saber"].includes(
        v,
      ),
    )
  ) {
    return VerbCategory.MIND;
  }
  if (
    t.some((v) => ["voir", "regarder", "écouter", "entendre", "ver"].includes(v))
  ) {
    return VerbCategory.SENSES;
  }
  return VerbCategory.ACTION;
}

export async function handleSheetGeneration(
  task: SystemTask,
  rawPayload: unknown,
): Promise<NextResponse> {
  const fail = async (message: string, status: number, sheetId?: string) => {
    console.error(`❌ [handleSheetGeneration] Task ${task.id}: ${message}`);

    await prisma.$transaction([
      ...(sheetId
        ? [
            prisma.spoonSheet.update({
              where: { id: sheetId },
              data: { status: "FAILED" },
            }),
          ]
        : []),
      prisma.systemTask.update({
        where: { id: task.id },
        data: { status: "FAILED", error: message },
      }),
    ]);

    return NextResponse.json({ ok: false, message }, { status });
  };

  try {
    const parsed = SheetGenerationWebhookPayloadSchema.safeParse(rawPayload);

    if (!parsed.success) {
      return await fail(
        `Invalid webhook payload: ${JSON.stringify(parsed.error.flatten())}`,
        400,
      );
    }

    const payload = parsed.data;

    if (!payload.sheetId && !payload.key) {
      return await fail("Payload needs a sheetId or key", 400);
    }

    const sheet = await prisma.spoonSheet.findFirst({
      where: payload.sheetId
        ? { id: payload.sheetId }
        : { key: payload.key },
      select: {
        id: true,
        key: true,
        title: true,
        summary: true,
        type: true,
        targets: true,
        lessonId: true,
        bookId: true,
      },
    });

    if (!sheet) {
      return await fail(
        `SpoonSheet not found (id=${payload.sheetId}, key=${payload.key})`,
        404,
      );
    }

    if (payload.status === "FAILED" || payload.error) {
      return await fail(
        payload.error || "Sheet generation failed in Lambda",
        500,
        sheet.id,
      );
    }

    const contentObj = (payload.content ?? {}) as Record<string, any>;
    const hasStructuredJson =
      (Array.isArray(contentObj.questions) && contentObj.questions.length > 0) ||
      (Array.isArray(contentObj.tables) && contentObj.tables.length > 0);

    if (
      (!payload.pageKeys || payload.pageKeys.length === 0) &&
      !hasStructuredJson
    ) {
      return await fail(
        `Sheet '${sheet.id}' returned neither pageKeys nor structured JSON content`,
        400,
        sheet.id,
      );
    }

    const coverImageKeys: string[] = [];
    const verbIntros = Array.isArray(contentObj.verbIntros)
      ? contentObj.verbIntros
      : [];
    for (const intro of verbIntros) {
      if (intro?.imageKey && typeof intro.imageKey === "string") {
        coverImageKeys.push(intro.imageKey);
      }
    }
    if (
      coverImageKeys.length === 0 &&
      contentObj.verbImages &&
      typeof contentObj.verbImages === "object"
    ) {
      Object.values(contentObj.verbImages).forEach((k) => {
        if (typeof k === "string" && k) coverImageKeys.push(k);
      });
    }

    const finalTargets =
      payload.targets && payload.targets.length > 0
        ? payload.targets
        : sheet.targets;

    const meanings = verbIntros
      .map((i: any) => (typeof i?.meaning === "string" ? i.meaning.trim() : ""))
      .filter(Boolean);

    const summary =
      typeof contentObj.summary === "string" && contentObj.summary.trim()
        ? contentObj.summary.trim()
        : sheet.summary || verbIntros[0]?.whenToUse || null;

    const tense =
      contentObj.meta?.tense ||
      contentObj.tables?.[0]?.tense ||
      "Présent";

    const isVerbs = (payload.type || sheet.type) === SheetType.VERBS;
    const isBook = (payload.type || sheet.type) === SheetType.BOOK;

    const verbCategory = resolveVerbCategory(
      contentObj.meta?.category || contentObj.category,
      finalTargets,
    );

    const [updatedSheet] = await prisma.$transaction([
      prisma.spoonSheet.update({
        where: { id: sheet.id },
        data: {
          status: "READY",
          ...(payload.title ? { title: payload.title } : {}),
          ...(summary ? { summary } : {}),
          targets: finalTargets,
          pageKeys: payload.pageKeys,
          ...(coverImageKeys.length > 0
            ? { coverImageKeys: Array.from(new Set(coverImageKeys)) }
            : {}),
          content: (payload.content ?? {}) as Prisma.InputJsonValue,
          ...(isVerbs
            ? {
                verbMeta: {
                  upsert: {
                    create: {
                      category: verbCategory,
                      tense: String(tense),
                      regularity: verbIntros.some((i: any) => i?.isIrregular)
                        ? "IRREGULAR"
                        : "REGULAR",
                      verbs: finalTargets,
                      meanings,
                      lessonId: sheet.lessonId,
                    },
                    update: {
                      category: verbCategory,
                      tense: String(tense),
                      regularity: verbIntros.some((i: any) => i?.isIrregular)
                        ? "IRREGULAR"
                        : "REGULAR",
                      verbs: finalTargets,
                      meanings,
                      lessonId: sheet.lessonId,
                    },
                  },
                },
              }
            : isBook
              ? {
                  bookMeta: {
                    upsert: {
                      create: {
                        bookId: sheet.bookId,
                        category: String(
                          contentObj.meta?.category || "Story",
                        ),
                        levelBand: String(
                          contentObj.meta?.levelBand || "EASY",
                        ),
                      },
                      update: {
                        bookId: sheet.bookId,
                        category: String(
                          contentObj.meta?.category || "Story",
                        ),
                        levelBand: String(
                          contentObj.meta?.levelBand || "EASY",
                        ),
                      },
                    },
                  },
                }
              : {}),
        },
      }),
      prisma.systemTask.update({
        where: { id: task.id },
        data: { status: "COMPLETED" },
      }),
    ]);

    console.log(
      `✅ [handleSheetGeneration] Sheet READY id='${updatedSheet.id}' key='${updatedSheet.key}' category=${verbCategory} coverImages=${coverImageKeys.length}`,
    );

    // Autonomous Fan-Out: Build missing sibling native languages (e.g. Spanish->French) using locked blueprint ($0.00 media)
    if (isVerbs) {
      await triggerSiblingNativeLanguageSheets(updatedSheet.id).catch((err) =>
        console.warn("[handleSheetGeneration] Sibling fan-out warning:", err),
      );
    }

    revalidatePath("/sheets");
    revalidatePath(`/sheets/${updatedSheet.id}`);
    revalidatePath("/learning-hub");

    return NextResponse.json({
      ok: true,
      taskId: task.id,
      sheetId: updatedSheet.id,
      key: updatedSheet.key,
      title: updatedSheet.title,
      pageKeys: updatedSheet.pageKeys,
    });
  } catch (error: any) {
    console.error(`❌ Error in handleSheetGeneration (${task.id}):`, error);
    return NextResponse.json(
      { message: error.message || "Failed to process sheet generation webhook" },
      { status: 500 },
    );
  }
}