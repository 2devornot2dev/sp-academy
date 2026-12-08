// foundation/contracts.ts
import { z } from "zod";

// ── Shared primitives ────────────────────────────────────────────────────────

export const ClozeItemSchema = z.object({
  id: z.string(),
  hostSentence: z.string(),
  blankPosition: z.number().int().nonnegative(),
  acceptableAnswers: z.array(z.string()).min(1),
  wrongAnswerFeedback: z
    .array(
      z.object({
        wrong: z.string(),
        feedback: z.string(),
      }),
    )
    .max(2),
});
export type ClozeItem = z.infer<typeof ClozeItemSchema>;

// ── INTRO / OUTRO ────────────────────────────────────────────────────────────

export const IntroStepSchema = z.object({
  speechNative: z.string().min(1),
  speechTarget: z.string().min(1),
  audioNativeS3Key: z.string().optional().default(""),
  audioTargetS3Key: z.string().optional().default(""),
});

export const OutroStepSchema = z.object({
  speechNative: z.string().min(1),
  speechTarget: z.string().min(1),
  audioNativeS3Key: z.string().optional().default(""),
  audioTargetS3Key: z.string().optional().default(""),
});

// ── 1. GRAMMAR (Inspect + Complete) ──────────────────────────────────────────

export const WordGlossSchema = z.object({
  word: z.string(),
  gloss: z.string(),
  role: z.string(),
});

export const GrammarContentSchema = z.object({
  targetSentence: z.string(),
  nativeSentence: z.string(),
  romanizedSentence: z.string().nullish(),
  words: z.array(WordGlossSchema),
  highlightGroup: z.array(z.string()),
  clozeItems: z.array(ClozeItemSchema).min(1).max(3),
});
export type GrammarContent = z.infer<typeof GrammarContentSchema>;

// ── 2. PRONUNCIATION (Shadow & Compare) ─────────────────────────────────────

export const FocusSoundSchema = z.object({
  sound: z.string(),
  positions: z.array(z.number().int().nonnegative()),
});

export const PronunciationChunkSchema = z.object({
  text: z.string(),
  phonetic: z.string(),
  hint: z.string().nullish(),
});

export const PronunciationDataSchema = z.object({
  referenceText: z.string(),
  audioS3Key: z.string(),
  breakdown: z.array(PronunciationChunkSchema).min(1).optional().default([]),
  focusSounds: z.array(FocusSoundSchema).min(1),
});
export type PronunciationData = z.infer<typeof PronunciationDataSchema>;

// ── 3. LISTENING (Hear & Pick) ───────────────────────────────────────────────

export const WordTimestampSchema = z.object({
  word: z.string(),
  startMs: z.number().int(),
  endMs: z.number().int(),
});

export const ListeningContentSchema = z.object({
  id: z.string(),
  referenceText: z.string(),
  audioS3Key: z.string(),
  expectedOrder: z.array(z.string()).min(2).optional(),
  wordBank: z.array(z.string()).min(4).optional(),
  options: z.array(z.string()).min(3).max(4).optional(),
  correctIndex: z.number().int().nonnegative().optional(),
  contrast: z.string(),
  wordTimestamps: z.array(WordTimestampSchema).nullish().default([]),
});
export type ListeningContent = z.infer<typeof ListeningContentSchema>;

// ── 4. VISUAL (Respond scene) ────────────────────────────────────────────────

export const VisualContentSchema = z.object({
  imageS3Key: z.string(),
  npcAudioS3Key: z.string().optional().default(""),
  sceneDescription: z.string(),
  altText: z.string(),
  npcLine: z.string(),
  nativeNpcLine: z.string().optional().default(""),
  constraint: z.object({
    requiredChunk: z.string(),
    validReplies: z.array(z.string()).min(1),
  }),
});
export type VisualContent = z.infer<typeof VisualContentSchema>;

// ── 5. QUIZ (verbal_cloze + reorder + true_false) ───────────────────────────

export const QuizVerbalClozeItemSchema = z.object({
  type: z.literal("verbal_cloze"),
  prompt: z.string(),
  hint: z.string(),
  acceptableAnswers: z.array(z.string()).min(1),
  feedback: z.string(),
});

export const QuizReorderItemSchema = z.object({
  type: z.literal("reorder"),
  prompt: z.string(),
  expectedWords: z.array(z.string()).min(2),
  scrambledBank: z.array(z.string()).min(3),
});

export const QuizTrueFalseItemSchema = z.object({
  type: z.literal("true_false"),
  statement: z.string(),
  isTrue: z.boolean(),
  explanation: z.string(),
});

export const QuizItemSchema = z.discriminatedUnion("type", [
  QuizVerbalClozeItemSchema,
  QuizReorderItemSchema,
  QuizTrueFalseItemSchema,
]);

export const QuizContentSchema = z.object({
  items: z.array(QuizItemSchema).min(3),
  passThreshold: z.number().min(0).max(1).default(0.7),
});
export type QuizContent = z.infer<typeof QuizContentSchema>;

// ── 6. FREESTYLE CONFIG (Milestone Scene NPC + Locked Voice) ────────────────

export const FreestyleModeSchema = z.enum([
  "INTRODUCTION",
  "SPECIFIC",
  "RANDOM",
  "ARGUMENTATIVE",
]);

export const FreestyleLevelSchema = z.enum([
  "ZERO",
  "EASY",
  "MEDIUM",
  "FLUENT",
]);

export const MilestoneAvatarsSchema = z.object({
  default: z.string().default(""),
  happy: z.string().default(""),
  sad: z.string().default(""),
  angry: z.string().default(""),
});
export type MilestoneAvatars = z.infer<typeof MilestoneAvatarsSchema>;

export const FreestyleConfigSchema = z.object({
  mode: FreestyleModeSchema,
  level: FreestyleLevelSchema,
  topic: z.string(),
  persona: z.string(),
  requiredChunks: z.array(z.string()).min(1),
  openingLine: z.string(),
  aiOpeningTarget: z.string().optional().default(""),
  starterHintTarget: z.string().optional().default(""),
  partnerId: z.string().optional().default(""),
  partnerName: z.string().optional().default(""),
  partnerGender: z.enum(["M", "F"]).optional().default("M"),
  targetVoiceId: z.string().optional().default(""),
  partnerAvatars: MilestoneAvatarsSchema.nullish(),
});
export type FreestyleConfig = z.infer<typeof FreestyleConfigSchema>;

// ── TOP-LEVEL PAYLOAD ───────────────────────────────────────────────────────

export const FoundationLessonPayloadSchema = z.object({
  day: z.number().int().positive(),
  theme: z.string(),
  targetChunks: z.array(z.string()).min(1),
  audioWords: z.array(z.string()).optional().default([]),
  intro: IntroStepSchema.optional(),
  outro: OutroStepSchema.optional(),
  grammar: GrammarContentSchema,
  pronunciation: PronunciationDataSchema,
  listening: ListeningContentSchema,
  visual: VisualContentSchema,
  quiz: QuizContentSchema,
  freestyle: FreestyleConfigSchema,
});
export type FoundationLessonPayload = z.infer<
  typeof FoundationLessonPayloadSchema
>;

export const FoundationLessonHandoffSchema = z.object({
  day: z.number().int().positive(),
  theme: z.string(),
  targetChunks: z.array(z.string()).min(1),
  grammar: GrammarContentSchema,
  pronunciation: PronunciationDataSchema,
  listening: ListeningContentSchema,
  visual: VisualContentSchema,
  quiz: QuizContentSchema,
  freestyle: FreestyleConfigSchema,
  previous_lessons: z
    .array(
      z.object({
        day: z.number().int().positive(),
        theme: z.string(),
        targetSentence: z.string(),
        chunks: z.array(z.string()).min(1),
        npcLine: z.string(),
        freestyleTopic: z.string(),
      }),
    )
    .nullish()
    .default([]),
});
export type FoundationLessonHandoff = z.infer<
  typeof FoundationLessonHandoffSchema
>;