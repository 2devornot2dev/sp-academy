// lib/foundation/ensure-milestone-sheet.ts
"use server";

import { SheetType, SystemTaskType, VerbCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { lambda, createCommand } from "@/lib/aws/lambda";
import {
  SUPPORTED_SHEET_LANGUAGES,
  normalizeSheetLanguageName,
  resolveMilestoneVerbSpec,
} from "./milestone-verbs";

const SHEET_BUILDER_LAMBDA =
  process.env.SHEET_BUILDER_LAMBDA_NAME ?? "spoon-sheet-builder";
const APP_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL2 ?? "https://spoonacademy.com";

function slugify(str: string) {
  return str
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function extractTargetBlueprint(content: any) {
  return {
    targets: Array.isArray(content?.targets) ? content.targets : [],
    verbIntros: (Array.isArray(content?.verbIntros)
      ? content.verbIntros
      : []
    ).map((intro: any) => ({
      verb: intro.verb,
      exampleTarget: intro.exampleTarget,
      imageKey: intro.imageKey ?? null,
      imagePrompt: intro.imagePrompt ?? null,
      conceptSlug: intro.conceptSlug ?? null,
      sceneSlug: intro.sceneSlug ?? null,
    })),
    tables: (Array.isArray(content?.tables) ? content.tables : []).map(
      (t: any) => ({
        id: t.id,
        verb: t.verb,
        rows: (Array.isArray(t.rows) ? t.rows : []).map((r: any) => ({
          id: r.id,
          subject: r.subject,
          conjugation: r.conjugation,
        })),
      }),
    ),
    questions: (Array.isArray(content?.questions) ? content.questions : []).map(
      (q: any) => ({
        id: q.id,
        prompt: q.prompt,
        correctAnswer: q.correctAnswer,
        distractorOption: q.distractorOption ?? null,
        fullAnswerSentence: q.fullAnswerSentence ?? null,
      }),
    ),
  };
}

async function dispatchSheetLambda({
  nativeLanguage,
  targetLanguage,
  milestoneIndex,
  verb,
  tense,
  category,
  regularity,
  summary,
  targetBlueprint,
}: {
  nativeLanguage: string;
  targetLanguage: string;
  milestoneIndex: number;
  verb: string;
  tense: string;
  category: VerbCategory;
  regularity: string;
  summary: string;
  targetBlueprint: any | null;
}) {
  const targets = [verb];
  const sheetKey = `${SheetType.VERBS}:${slugify(nativeLanguage)}->${slugify(targetLanguage)}:${slugify(tense)}:${slugify(verb)}`;
  const title = `${targetLanguage} (${tense}): ${verb}`;

  const sheet = await prisma.spoonSheet.upsert({
    where: { key: sheetKey },
    update: {
      status: "PENDING",
      orderIndex: milestoneIndex,
      title,
      summary,
      targets,
      verbMeta: {
        upsert: {
          create: {
            category,
            tense,
            regularity,
            verbs: targets,
          },
          update: {
            category,
            tense,
            regularity,
            verbs: targets,
          },
        },
      },
    },
    create: {
      key: sheetKey,
      title,
      summary,
      type: SheetType.VERBS,
      orderIndex: milestoneIndex,
      nativeLanguage,
      targetLanguage,
      targets,
      status: "PENDING",
      content: {},
      pageKeys: [],
      coverImageKeys: [],
      verbMeta: {
        create: {
          category,
          tense,
          regularity,
          verbs: targets,
        },
      },
    },
  });

  const systemTask = await prisma.systemTask.create({
    data: {
      type: SystemTaskType.SHEET_GENERATION,
      status: "PENDING",
    },
  });

  const webhookUrl = `${APP_BASE_URL}/api/webhooks/system-tasks/${systemTask.id}`;

  const lambdaPayload = {
    taskId: systemTask.id,
    sheetId: sheet.id,
    key: sheetKey,
    sheetType: SheetType.VERBS,
    targets,
    targetLanguage,
    nativeLanguage,
    pageCount: 2,
    contextData: {
      tense,
      category,
      regularity,
      milestoneIndex,
    },
    forceRegenerate: true,
    forceRegenerateMedia: false,
    targetBlueprint,
    webhookUrl,
  };

  try {
    await lambda.send(
      createCommand({
        functionName: SHEET_BUILDER_LAMBDA,
        invocationType: "Event",
        payload: { body: JSON.stringify(lambdaPayload) },
      }),
    );

    console.log(
      `🤖 [AUTO-SHEET] Triggered M${milestoneIndex} '${sheetKey}' (reusedBlueprint=${Boolean(targetBlueprint)})`,
    );
    return { status: "TRIGGERED" as const, sheetId: sheet.id, taskId: systemTask.id };
  } catch (err: any) {
    console.error(`❌ [AUTO-SHEET] Failed invoking Lambda for '${sheetKey}':`, err);
    await prisma.$transaction([
      prisma.spoonSheet.update({
        where: { id: sheet.id },
        data: { status: "FAILED" },
      }),
      prisma.systemTask.update({
        where: { id: systemTask.id },
        data: { status: "FAILED", error: err?.message || "Lambda failed" },
      }),
    ]);
    return { status: "FAILED" as const, sheetId: sheet.id };
  }
}

/**
 * Called by `invokeEduBuilder` (Spoon 1 of Milestone) and `triggerMilestoneBossAndNextSpoon` (pre-baking M+1).
 * Triggers ONLY the requesting user's native language sheet.
 * When that finishes, `handle-sheet-generation.ts` automatically fans out the other native languages with $0.00 media!
 */
export async function ensureMilestoneVerbSheet({
  milestoneIndex,
  nativeLanguage: rawNative,
  targetLanguage: rawTarget,
}: {
  milestoneIndex: number;
  nativeLanguage: string;
  targetLanguage: string;
}) {
  if (milestoneIndex < 1) return { status: "SKIPPED" as const };

  const nativeLanguage = normalizeSheetLanguageName(rawNative, "English");
  const targetLanguage = normalizeSheetLanguageName(rawTarget, "French");

  if (nativeLanguage.toLowerCase() === targetLanguage.toLowerCase()) {
    return { status: "SKIPPED" as const };
  }

  // 1. Check if this exact (native, target, orderIndex) sheet is already READY or actively PENDING
  const existing = await prisma.spoonSheet.findFirst({
    where: {
      type: SheetType.VERBS,
      nativeLanguage: { equals: nativeLanguage, mode: "insensitive" },
      targetLanguage: { equals: targetLanguage, mode: "insensitive" },
      orderIndex: milestoneIndex,
    },
    select: { id: true, status: true, updatedAt: true },
  });

  if (existing?.status === "READY") {
    return { status: "READY" as const, sheetId: existing.id };
  }
  if (
    existing?.status === "PENDING" &&
    Date.now() - existing.updatedAt.getTime() < 4 * 60 * 1000
  ) {
    return { status: "PENDING" as const, sheetId: existing.id };
  }

  // 2. Check if a sibling native-language sheet ALREADY finished for (targetLanguage, orderIndex)
  const siblingReady = await prisma.spoonSheet.findFirst({
    where: {
      type: SheetType.VERBS,
      status: "READY",
      targetLanguage: { equals: targetLanguage, mode: "insensitive" },
      orderIndex: milestoneIndex,
    },
    include: { verbMeta: true },
  });

  if (siblingReady) {
    const verb = siblingReady.targets?.[0] || siblingReady.verbMeta?.verbs?.[0];
    if (verb) {
      return dispatchSheetLambda({
        nativeLanguage,
        targetLanguage,
        milestoneIndex,
        verb,
        tense: siblingReady.verbMeta?.tense || "Présent",
        category: siblingReady.verbMeta?.category || VerbCategory.ACTION,
        regularity: siblingReady.verbMeta?.regularity || "IRREGULAR",
        summary: siblingReady.summary || "",
        targetBlueprint: extractTargetBlueprint(siblingReady.content),
      });
    }
  }

  // 3. No sheet exists yet for this (targetLanguage, milestoneIndex) -> resolve verb from S3 curriculum!
  const existingTargetSheets = await prisma.spoonSheet.findMany({
    where: {
      type: SheetType.VERBS,
      targetLanguage: { equals: targetLanguage, mode: "insensitive" },
    },
    select: { targets: true },
  });
  const alreadyUsedVerbs = existingTargetSheets.flatMap((s) => s.targets || []);

  const spec = await resolveMilestoneVerbSpec({
    targetLanguage,
    milestoneIndex,
    alreadyUsedVerbs,
  });

  return dispatchSheetLambda({
    nativeLanguage,
    targetLanguage,
    milestoneIndex,
    verb: spec.verb,
    tense: spec.tense,
    category: spec.category,
    regularity: spec.regularity,
    summary: spec.summary,
    targetBlueprint: null,
  });
}

/**
 * Called by `handle-sheet-generation.ts` webhook right after a primary VERBS sheet turns READY.
 * Automatically fans out the remaining supported native languages using the locked targetBlueprint
 * ($0.00 Replicate cost, $0.00 Fish Audio cost, zero race conditions!).
 */
export async function triggerSiblingNativeLanguageSheets(
  primarySheetId: string,
) {
  const primary = await prisma.spoonSheet.findUnique({
    where: { id: primarySheetId },
    include: { verbMeta: true },
  });

  if (
    !primary ||
    primary.status !== "READY" ||
    primary.type !== SheetType.VERBS ||
    primary.orderIndex < 1
  ) {
    return;
  }

  const targetLang = normalizeSheetLanguageName(
    primary.targetLanguage,
    "French",
  );
  const primaryNative = normalizeSheetLanguageName(
    primary.nativeLanguage,
    "English",
  );
  const verb = primary.targets?.[0] || primary.verbMeta?.verbs?.[0];
  if (!verb) return;

  const siblingNativeLangs = SUPPORTED_SHEET_LANGUAGES.filter(
    (lang) =>
      lang.toLowerCase() !== targetLang.toLowerCase() &&
      lang.toLowerCase() !== primaryNative.toLowerCase(),
  );

  if (siblingNativeLangs.length === 0) return;

  const targetBlueprint = extractTargetBlueprint(primary.content);

  for (const siblingNative of siblingNativeLangs) {
    const existing = await prisma.spoonSheet.findFirst({
      where: {
        type: SheetType.VERBS,
        nativeLanguage: { equals: siblingNative, mode: "insensitive" },
        targetLanguage: { equals: targetLang, mode: "insensitive" },
        orderIndex: primary.orderIndex,
      },
      select: { id: true, status: true, updatedAt: true },
    });

    if (
      existing?.status === "READY" ||
      (existing?.status === "PENDING" &&
        Date.now() - existing.updatedAt.getTime() < 4 * 60 * 1000)
    ) {
      continue;
    }

    console.log(
      `🌍 [WEBHOOK FAN-OUT] Auto-building sibling sheet ${siblingNative}->${targetLang} for M${primary.orderIndex} (${verb}) using locked blueprint!`,
    );

    await dispatchSheetLambda({
      nativeLanguage: siblingNative,
      targetLanguage: targetLang,
      milestoneIndex: primary.orderIndex,
      verb,
      tense: primary.verbMeta?.tense || "Présent",
      category: primary.verbMeta?.category || VerbCategory.ACTION,
      regularity: primary.verbMeta?.regularity || "IRREGULAR",
      summary: primary.summary || "",
      targetBlueprint,
    });
  }
}