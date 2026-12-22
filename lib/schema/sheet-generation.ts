// lib/schema/sheet-generation.ts
import { z } from "zod";

export const SheetTypeEnumSchema = z.enum([
  "VERBS",
  "REFERENCE",
  "BOOK",
  "VOCAB",
  "SPEAKING",
  "MILESTONE",
]);

export const LevelBandEnumSchema = z.enum(["ZERO", "BEGINNER", "INTERMEDIATE"]);
export type LevelBandSchemaType = z.infer<typeof LevelBandEnumSchema>;

export const VerbIntroItemSchema = z.object({
  verb: z.string(),
  meaning: z.string(),
  whenToUse: z.string(),
  exampleTarget: z.string(),
  exampleNative: z.string(),
  proTip: z.string(),
  imageKey: z.string().nullish(),
  videoKey: z.string().nullish(),
  conceptSlug: z.string().nullish(),
  sceneSlug: z.string().nullish(),
  existingImageKey: z.string().nullish(),
  imagePrompt: z.string().nullish(),
  isIrregular: z.boolean().nullish(),
  patternBadge: z.string().nullish(),
  endingFormula: z.string().nullish(),
  endingRules: z.array(z.string()).nullish(),
  earTrick: z.string().nullish(),
});
export type VerbIntroItem = z.infer<typeof VerbIntroItemSchema>;

export const MilestonePhraseCardSchema = z.object({
  id: z.string(),
  spoonNumber: z.number().int().optional(),
  label: z.string(),
  targetPhrase: z.string(),
  nativeTranslation: z.string(),
  memoryTip: z.string().nullish(),
  pronunciationTip: z.string().nullish(),
  audioKeys: z.record(z.string(), z.string()).optional().default({}),
});
export type MilestonePhraseCard = z.infer<typeof MilestonePhraseCardSchema>;

export const VerbRowSchema = z.object({
  id: z.string(),
  subject: z.string(),
  conjugation: z.string(),
  translation: z.string(),
  pronunciationTip: z.string().nullish(),
  audioKeys: z.record(z.string(), z.string()).optional().default({}),
});
export type VerbRow = z.infer<typeof VerbRowSchema>;

export const VerbTableSchema = z.object({
  id: z.string(),
  verb: z.string(),
  meaning: z.string(),
  tense: z.string().default("Présent"),
  rows: z.array(VerbRowSchema).min(1),
});
export type VerbTable = z.infer<typeof VerbTableSchema>;

export const SheetQuestionV2Schema = z.object({
  id: z.string(),
  pageNumber: z.number().int().default(2),
  sectionTitle: z.string(),
  tableId: z.string().nullish(),
  rowId: z.string().nullish(),
  number: z.number().int(),
  questionType: z
    .enum(["FILL_IN_BLANK", "MULTIPLE_CHOICE", "SHORT_ANSWER"])
    .default("FILL_IN_BLANK"),
  prompt: z.string(),
  translation: z.string().nullish(),
  correctAnswer: z.string(),
  distractorOption: z.string().nullish(),
  options: z.array(z.string()).nullish(),
  fullAnswerSentence: z.string().nullish(),
  hint: z.string().nullish(),
});
export type SheetQuestionV2 = z.infer<typeof SheetQuestionV2Schema>;

export const SpoonSheetContentV2Schema = z.object({
  schemaVersion: z.string().default("v2_json"),
  title: z.string(),
  summary: z.string().nullish(),
  sheetType: SheetTypeEnumSchema.default("VERBS"),
  category: z.string().nullish(),
  nativeLanguage: z.string(),
  targetLanguage: z.string(),
  targets: z.array(z.string()),
  meta: z.record(z.string(), z.unknown()).default({}),
  focusSummary: z.string().nullish(),
  verbIntros: z.array(VerbIntroItemSchema).default([]),
  verbImages: z.record(z.string(), z.string()).optional(),
  verbVideos: z.record(z.string(), z.string()).optional(),
  tables: z.array(VerbTableSchema).default([]),
  phraseCards: z.array(MilestonePhraseCardSchema).default([]),
  questions: z.array(SheetQuestionV2Schema).default([]),
  levelBand: LevelBandEnumSchema.nullish(),
  agentContext: z
    .object({
      openingGreeting: z.string(),
      coachingNotes: z.array(z.string()).default([]),
    })
    .nullish(),
});
export type SpoonSheetContentV2 = z.infer<typeof SpoonSheetContentV2Schema>;

export const SheetGenerationWebhookPayloadSchema = z.object({
  status: z.enum(["READY", "COMPLETED", "FAILED"]).default("READY"),
  sheetId: z.string().nullish(),
  key: z.string().nullish(),
  lessonId: z.string().nullish(),
  bookId: z.string().nullish(),
  title: z.string().nullish(),
  type: SheetTypeEnumSchema.nullish(),
  nativeLanguage: z.string().nullish(),
  targetLanguage: z.string().nullish(),
  targets: z.array(z.string()).nullish(),
  pageKeys: z.array(z.string()).default([]),
  coverImageKeys: z.array(z.string()).optional().default([]),
  content: z.record(z.string(), z.unknown()).default({}),
  levelBand: LevelBandEnumSchema.nullish(),
  error: z.string().nullish(),
});

export type SheetGenerationWebhookPayload = z.infer<
  typeof SheetGenerationWebhookPayloadSchema
>;