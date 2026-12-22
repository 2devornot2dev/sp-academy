// lib/system-tasks/handlers/handle-sheet-generation.ts
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  LevelBand,
  Prisma,
  SheetType,
  SystemTask,
  VerbCategory,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SheetGenerationWebhookPayloadSchema } from "@/lib/schema/sheet-generation";
import { triggerSiblingNativeLanguageSheets } from "@/lib/foundation/ensure-milestone-sheet";
import { enqueueLevelBandSiblings } from "@/lib/qstash";

const VALID_VERB_CATEGORIES = new Set<string>(Object.values(VerbCategory));

const LEVEL_BAND_MAP: Record<string, LevelBand> = {
  ZERO: LevelBand.ZERO,
  BEGINNER: LevelBand.BEGINNER,
  INTERMEDIATE: LevelBand.INTERMEDIATE,
};

const VERB_CATEGORY_BY_VERB: Record<string, VerbCategory> = {
  avoir: VerbCategory.CORE,
  être: VerbCategory.CORE,
  etre: VerbCategory.CORE,
  ser: VerbCategory.CORE,
  estar: VerbCategory.CORE,
  haber: VerbCategory.CORE,
  tener: VerbCategory.CORE,
  aller: VerbCategory.MOTION,
  venir: VerbCategory.MOTION,
  partir: VerbCategory.MOTION,
  sortir: VerbCategory.MOTION,
  ir: VerbCategory.MOTION,
  pouvoir: VerbCategory.INTENT,
  vouloir: VerbCategory.INTENT,
  devoir: VerbCategory.INTENT,
  poder: VerbCategory.INTENT,
  querer: VerbCategory.INTENT,
  parler: VerbCategory.SOCIAL,
  dire: VerbCategory.SOCIAL,
  demander: VerbCategory.SOCIAL,
  aimer: VerbCategory.SOCIAL,
  donner: VerbCategory.SOCIAL,
  hablar: VerbCategory.SOCIAL,
  savoir: VerbCategory.MIND,
  connaître: VerbCategory.MIND,
  penser: VerbCategory.MIND,
  croire: VerbCategory.MIND,
  comprendre: VerbCategory.MIND,
  saber: VerbCategory.MIND,
  voir: VerbCategory.SENSES,
  regarder: VerbCategory.SENSES,
  écouter: VerbCategory.SENSES,
  entendre: VerbCategory.SENSES,
  ver: VerbCategory.SENSES,
};

function resolveVerbCategory(rawCat?: unknown, targets?: string[]): VerbCategory {
  const upper = String(rawCat || "").trim().toUpperCase();
  if (VALID_VERB_CATEGORIES.has(upper)) {
    return upper as VerbCategory;
  }
  for (const verb of targets || []) {
    const match = VERB_CATEGORY_BY_VERB[verb.toLowerCase()];
    if (match) return match;
  }
  return VerbCategory.ACTION;
}

function resolveLevelBand(raw?: unknown): LevelBand | undefined {
  const upper = String(raw || "").trim().toUpperCase();
  return LEVEL_BAND_MAP[upper];
}

function extractCoverImageKeys(contentObj: Record<string, any>): string[] {
  const keys: string[] = [];
  const verbIntros = Array.isArray(contentObj.verbIntros)
    ? contentObj.verbIntros
    : [];

  for (const intro of verbIntros) {
    if (typeof intro?.imageKey === "string" && intro.imageKey) {
      keys.push(intro.imageKey);
    }
  }

  if (
    keys.length === 0 &&
    contentObj.verbImages &&
    typeof contentObj.verbImages === "object"
  ) {
    for (const k of Object.values(contentObj.verbImages)) {
      if (typeof k === "string" && k) keys.push(k);
    }
  }

  return Array.from(new Set(keys));
}

async function failTask(
  taskId: string,
  message: string,
  status: number,
  sheetId?: string,
) {
  console.error(`❌ [handleSheetGeneration] Task ${taskId}: ${message}`);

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
      where: { id: taskId },
      data: { status: "FAILED", error: message },
    }),
  ]);

  return NextResponse.json({ ok: false, message }, { status });
}

export async function handleSheetGeneration(
  task: SystemTask,
  rawPayload: unknown,
): Promise<NextResponse> {
  try {
    const parsed = SheetGenerationWebhookPayloadSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return failTask(
        task.id,
        `Invalid webhook payload: ${JSON.stringify(parsed.error.flatten())}`,
        400,
      );
    }

    const payload = parsed.data;
    if (!payload.sheetId && !payload.key) {
      return failTask(task.id, "Payload needs a sheetId or key", 400);
    }

    const sheet = await prisma.spoonSheet.findFirst({
      where: payload.sheetId ? { id: payload.sheetId } : { key: payload.key },
      select: {
        id: true,
        key: true,
        title: true,
        summary: true,
        type: true,
        targets: true,
        lessonId: true,
        bookId: true,
        nativeLanguage: true,
        targetLanguage: true,
        orderIndex: true,
        levelBand: true,
      },
    });

    if (!sheet) {
      return failTask(
        task.id,
        `SpoonSheet not found (id=${payload.sheetId}, key=${payload.key})`,
        404,
      );
    }

    if (payload.status === "FAILED" || payload.error) {
      return failTask(
        task.id,
        payload.error || "Sheet generation failed in Lambda",
        500,
        sheet.id,
      );
    }

    const contentObj = (payload.content ?? {}) as Record<string, any>;
    const hasStructuredJson =
      (Array.isArray(contentObj.questions) && contentObj.questions.length > 0) ||
      (Array.isArray(contentObj.tables) && contentObj.tables.length > 0);

    if (!payload.pageKeys?.length && !hasStructuredJson) {
      return failTask(
        task.id,
        `Sheet '${sheet.id}' returned neither pageKeys nor structured JSON content`,
        400,
        sheet.id,
      );
    }

    const verbIntros = Array.isArray(contentObj.verbIntros)
      ? contentObj.verbIntros
      : [];
    const coverImageKeys = extractCoverImageKeys(contentObj);
    const finalTargets = payload.targets?.length ? payload.targets : sheet.targets;
    const sheetType = payload.type || sheet.type;
    const isVerbs = sheetType === SheetType.VERBS;
    const isBook = sheetType === SheetType.BOOK;

    const verbCategory = resolveVerbCategory(
      contentObj.meta?.category || contentObj.category,
      finalTargets,
    );
    const levelBand = resolveLevelBand(
      payload.levelBand || contentObj.meta?.levelBand || sheet.levelBand,
    );

    const summary =
      typeof contentObj.summary === "string" && contentObj.summary.trim()
        ? contentObj.summary.trim()
        : sheet.summary || verbIntros[0]?.whenToUse || null;

    const tense = String(
      contentObj.meta?.tense || contentObj.tables?.[0]?.tense || "Présent",
    );

    const meanings = verbIntros
      .map((i: any) => (typeof i?.meaning === "string" ? i.meaning.trim() : ""))
      .filter(Boolean);

    const verbMetaData = {
      category: verbCategory,
      tense,
      regularity: verbIntros.some((i: any) => i?.isIrregular)
        ? "IRREGULAR"
        : "REGULAR",
      verbs: finalTargets,
      meanings,
      lessonId: sheet.lessonId,
    };

    const bookMetaData = {
      bookId: sheet.bookId,
      category: String(contentObj.meta?.category || "Story"),
      levelBand: String(contentObj.meta?.levelBand || "EASY"),
    };

    const [updatedSheet] = await prisma.$transaction([
      prisma.spoonSheet.update({
        where: { id: sheet.id },
        data: {
          status: "READY",
          targets: finalTargets,
          pageKeys: payload.pageKeys,
          content: (payload.content ?? {}) as Prisma.InputJsonValue,
          ...(payload.title ? { title: payload.title } : {}),
          ...(summary ? { summary } : {}),
          ...(levelBand ? { levelBand } : {}),
          ...(coverImageKeys.length > 0 ? { coverImageKeys } : {}),
          ...(isVerbs
            ? { verbMeta: { upsert: { create: verbMetaData, update: verbMetaData } } }
            : {}),
          ...(isBook
            ? { bookMeta: { upsert: { create: bookMetaData, update: bookMetaData } } }
            : {}),
        },
      }),
      prisma.systemTask.update({
        where: { id: task.id },
        data: { status: "COMPLETED" },
      }),
    ]);

    console.log(
      `✅ [handleSheetGeneration] Sheet READY id='${updatedSheet.id}' key='${updatedSheet.key}' level=${levelBand ?? "NONE"} category=${verbCategory} coverImages=${coverImageKeys.length}`,
    );

    if (isVerbs) {
      await triggerSiblingNativeLanguageSheets(updatedSheet.id).catch((err) =>
        console.warn("[handleSheetGeneration] Sibling fan-out warning:", err),
      );

      if (
        levelBand &&
        sheet.nativeLanguage?.toLowerCase() === "english" &&
        coverImageKeys.length > 0
      ) {
        await enqueueLevelBandSiblings({
          orderIndex: sheet.orderIndex ?? 1,
          targets: finalTargets,
          targetLanguage: sheet.targetLanguage || "French",
          tense,
          summary,
          regularity: verbMetaData.regularity,
          verbCategory,
          completedLevelBand: levelBand,
          lessonId: sheet.lessonId,
        }).catch((err) =>
          console.warn("[handleSheetGeneration] Level-band QStash warning:", err),
        );
      }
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