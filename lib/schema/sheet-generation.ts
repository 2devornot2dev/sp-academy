// lib/schema/sheet-generation.ts
import { z } from "zod";

export const SheetGenerationWebhookPayloadSchema = z.object({
  status: z.enum(["READY", "COMPLETED", "FAILED"]).default("READY"),
  sheetId: z.string().nullish(),
  key: z.string().nullish(),
  lessonId: z.string().nullish(),
  bookId: z.string().nullish(),
  title: z.string().nullish(),
  type: z.enum(["VERBS", "REFERENCE", "BOOK", "VOCAB", "GRAMMAR"]).nullish(),
  nativeLanguage: z.string().nullish(),
  targetLanguage: z.string().nullish(),
  targets: z.array(z.string()).nullish(),
  pageKeys: z.array(z.string()).default([]),
  content: z.record(z.string(), z.unknown()).default({}),
  error: z.string().nullish(),
});

export type SheetGenerationWebhookPayload = z.infer<
  typeof SheetGenerationWebhookPayloadSchema
>;