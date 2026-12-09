// lib/schema/sheet-generation.ts
import { z } from "zod";

export const SheetGenerationWebhookPayloadSchema = z.object({
  status: z.enum(["READY", "COMPLETED", "FAILED"]).default("READY"),
  sheetId: z.string().optional(),
  key: z.string().optional(),
  lessonId: z.string().optional(),
  title: z.string().optional(),
  type: z.enum(["VERBS", "REFERENCE"]).optional(),
  targetLanguage: z.string().optional(),
  targets: z.array(z.string()).optional(),
  pageKeys: z.array(z.string()).default([]),
  content: z.record(z.string(), z.unknown()).default({}),
  error: z.string().optional(),
});

export type SheetGenerationWebhookPayload = z.infer<
  typeof SheetGenerationWebhookPayloadSchema
>;