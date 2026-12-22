// lib/seed/sheet-seeder.ts
import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";
import { LevelBand, SheetType, SystemTaskType, VerbCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { APP_BASE_URL } from "@/lib/qstash";

const AWS_REGION = process.env.AWS_REGION || "us-east-1";
const lambda = new LambdaClient({ region: AWS_REGION });
const SHEET_BUILDER_LAMBDA = "spoon-sheet-builder";

export const SUPPORTED_LANGUAGES = ["English", "French", "Spanish"] as const;

export function slugify(str: string) {
  return str
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type MediaLock = {
  verbIntros: Array<{
    verb: string;
    imageKey?: string | null;
    videoKey?: string | null;
    conceptSlug?: string | null;
    sceneSlug?: string | null;
    sceneDescription?: string | null;
  }>;
};

export type TargetBlueprint = {
  targets: string[];
  verbIntros: Array<{
    verb: string;
    exampleTarget: string;
    imageKey?: string | null;
    videoKey?: string | null;
    imagePrompt?: string | null;
    conceptSlug?: string | null;
    sceneSlug?: string | null;
  }>;
  tables: Array<{
    id: string;
    verb: string;
    rows: Array<{ id: string; subject: string; conjugation: string }>;
  }>;
  questions: Array<{
    id: string;
    prompt: string;
    correctAnswer: string;
    distractorOption?: string | null;
    fullAnswerSentence?: string | null;
  }>;
};

export type SeedSheetInput = {
  sheetType?: SheetType;
  levelBand?: LevelBand;
  targets: string[];
  targetLanguage?: string;
  nativeLanguage?: string;
  lessonId?: string;
  bookId?: string;
  title?: string;
  summary?: string;
  orderIndex?: number;
  verbCategory?: VerbCategory;
  bookCategory?: string;
  pageCount?: number;
  contextData?: Record<string, unknown>;
  templateUrls?: string[];
  forceRegenerate?: boolean;
  forceRegenerateMedia?: boolean;
  skipPending?: boolean;
  targetBlueprint?: TargetBlueprint | null;
  mediaLock?: MediaLock | null;
};

export function buildSheetKey({
  sheetType = SheetType.VERBS,
  nativeLanguage = "English",
  targetLanguage = "French",
  targets,
  lessonId,
  bookId,
  contextData,
  levelBand,
}: SeedSheetInput) {
  const pair = `${slugify(nativeLanguage)}->${slugify(targetLanguage)}`;
  const scope = slugify(
    (contextData?.tense as string) || bookId || lessonId || "general",
  );
  const normTargets = [...targets].map(slugify).sort().join("-");
  const levelSegment =
    sheetType === SheetType.VERBS && levelBand
      ? `:${levelBand.toLowerCase()}`
      : "";
  return `${sheetType}:${pair}:${scope}${levelSegment}:${normTargets}`;
}

export function extractMediaLock(content: any): MediaLock | null {
  const intros = Array.isArray(content?.verbIntros) ? content.verbIntros : [];
  if (intros.length === 0) return null;
  const mapped = intros.map((intro: any) => ({
    verb: intro.verb,
    imageKey: intro.imageKey ?? null,
    videoKey: intro.videoKey ?? null,
    conceptSlug: intro.conceptSlug ?? null,
    sceneSlug: intro.sceneSlug ?? null,
    sceneDescription:
      intro.imagePrompt || intro.exampleNative || intro.exampleTarget || null,
  }));
  return mapped.some((m: any) => Boolean(m.imageKey))
    ? { verbIntros: mapped }
    : null;
}

export async function findExistingMediaLockForVerb(
  targetLanguage: string,
  targets: string[],
): Promise<MediaLock | null> {
  const existing = await prisma.spoonSheet.findFirst({
    where: {
      type: SheetType.VERBS,
      targetLanguage,
      status: "READY",
      targets: { equals: targets },
    },
    orderBy: { updatedAt: "desc" },
    select: { content: true, key: true },
  });

  const lock = existing ? extractMediaLock(existing.content) : null;
  if (lock) {
    console.log(
      `🔒 [sheet-seeder] Reusing PNG+MP4 mediaLock from "${existing?.key}" ($0 Replicate)`,
    );
  }
  return lock;
}

export async function seedSheet(input: SeedSheetInput) {
  const {
    sheetType = SheetType.VERBS,
    levelBand = LevelBand.BEGINNER,
    targets,
    targetLanguage = "French",
    nativeLanguage = "English",
    lessonId,
    bookId,
    title,
    summary,
    orderIndex = 1,
    verbCategory = VerbCategory.CORE,
    bookCategory = "Story",
    pageCount = 2,
    contextData = {},
    templateUrls,
    forceRegenerate = false,
    forceRegenerateMedia = false,
    skipPending = true,
    targetBlueprint = null,
    mediaLock = null,
  } = input;

  const sheetKey = buildSheetKey({ ...input, levelBand });
  const tense = (contextData?.tense as string) || "Présent";
  const levelTag = sheetType === SheetType.VERBS ? ` · ${levelBand}` : "";
  const defaultTitle =
    title || `${targetLanguage} (${tense}${levelTag}): ${targets.join(" & ")}`;

  const existing = await prisma.spoonSheet.findUnique({
    where: { key: sheetKey },
    select: { id: true, status: true },
  });

  if (existing && !forceRegenerate) {
    if (existing.status === "READY") {
      console.log(`⏭️ [seedSheet] SKIPPED '${sheetKey}' (already READY)`);
      return { ok: true, skipped: true, reason: "READY", sheetId: existing.id, key: sheetKey, taskId: null };
    }
    if (skipPending && existing.status === "PENDING") {
      console.log(`⏭️ [seedSheet] SKIPPED '${sheetKey}' (already PENDING)`);
      return { ok: true, skipped: true, reason: "PENDING", sheetId: existing.id, key: sheetKey, taskId: null };
    }
  }

  const sheet = await prisma.spoonSheet.upsert({
    where: { key: sheetKey },
    update: {
      status: "PENDING",
      type: sheetType,
      levelBand: sheetType === SheetType.VERBS ? levelBand : null,
      orderIndex,
      ...(summary ? { summary } : {}),
      targets,
      nativeLanguage,
      targetLanguage,
      lessonId: lessonId ?? null,
      bookId: bookId ?? null,
      title: defaultTitle,
      ...(sheetType === SheetType.VERBS
        ? {
            verbMeta: {
              upsert: {
                create: {
                  category: verbCategory,
                  tense,
                  regularity: (contextData?.regularity as string) ?? null,
                  verbs: targets,
                  lessonId: lessonId ?? null,
                },
                update: {
                  category: verbCategory,
                  tense,
                  regularity: (contextData?.regularity as string) ?? null,
                  verbs: targets,
                  lessonId: lessonId ?? null,
                },
              },
            },
          }
        : {}),
    },
    create: {
      key: sheetKey,
      lessonId: lessonId ?? null,
      bookId: bookId ?? null,
      title: defaultTitle,
      summary: summary ?? null,
      type: sheetType,
      levelBand: sheetType === SheetType.VERBS ? levelBand : null,
      orderIndex,
      nativeLanguage,
      targetLanguage,
      targets,
      status: "PENDING",
      content: {},
      pageKeys: [],
      coverImageKeys: [],
      ...(sheetType === SheetType.VERBS
        ? {
            verbMeta: {
              create: {
                category: verbCategory,
                tense,
                regularity: (contextData?.regularity as string) ?? null,
                verbs: targets,
                lessonId: lessonId ?? null,
              },
            },
          }
        : {}),
    },
  });

  const systemTask = await prisma.systemTask.create({
    data: { type: SystemTaskType.SHEET_GENERATION, status: "PENDING" },
  });

  const webhookUrl = `${APP_BASE_URL}/api/webhooks/system-tasks/${systemTask.id}`;

  await lambda.send(
    new InvokeCommand({
      FunctionName: SHEET_BUILDER_LAMBDA,
      InvocationType: "Event",
      Payload: Buffer.from(
        JSON.stringify({
          taskId: systemTask.id,
          sheetId: sheet.id,
          key: sheetKey,
          lessonId: lessonId ?? null,
          bookId: bookId ?? null,
          sheetType,
          levelBand,
          targets,
          targetLanguage,
          nativeLanguage,
          pageCount,
          contextData: {
            ...contextData,
            levelBand,
            category: sheetType === SheetType.VERBS ? verbCategory : bookCategory,
          },
          templateUrls: templateUrls ?? null,
          forceRegenerate,
          forceRegenerateMedia,
          targetBlueprint,
          mediaLock,
          webhookUrl,
        }),
      ),
    }),
  );

  console.log(
    `🚀 [seedSheet] Dispatched ${sheetKey} (mediaLock=${Boolean(mediaLock)}, blueprint=${Boolean(targetBlueprint)})`,
  );

  return {
    ok: true,
    skipped: false,
    reason: null,
    sheetId: sheet.id,
    key: sheetKey,
    taskId: systemTask.id,
  };
}