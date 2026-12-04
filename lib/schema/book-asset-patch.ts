// lib/schemas/book-asset-patch.ts
import { z } from "zod";

export const BookAssetPatchTargetSchema = z.enum([
  "cover",
  "page",
  "intro_video",
]);

export const BookAssetPatchModeSchema = z.enum(["edit", "fresh"]);
export const BookAssetPatchQualitySchema = z.enum(["low", "medium", "high"]);

/** Input schema for triggering a PATCH_ASSET task (from CLI or future Admin UI). */
export const BookAssetPatchRequestSchema = z
  .object({
    bookId: z.string().min(1).optional(),
    bookSlug: z.string().min(1).optional(),
    target: BookAssetPatchTargetSchema,
    pageNumber: z.number().int().min(1).max(30).optional(),
    mode: BookAssetPatchModeSchema.default("edit"),
    quality: BookAssetPatchQualitySchema.default("medium"),
    issue: z.string().min(3, "Describe what needs to be fixed or improved"),
    alsoRegenerateVideo: z.boolean().default(false),
  })
  .refine((data) => Boolean(data.bookId || data.bookSlug), {
    message: "Provide either bookId or bookSlug",
  })
  .refine(
    (data) => data.target !== "page" || typeof data.pageNumber === "number",
    {
      message: "pageNumber is required when target is 'page'",
      path: ["pageNumber"],
    },
  );

export type BookAssetPatchRequest = z.infer<typeof BookAssetPatchRequestSchema>;

/** Webhook payload schema POSTed back by `spoon-book-builder` Lambda upon completion. */
export const BookAssetPatchWebhookPayloadSchema = z
  .object({
    bookId: z.string().min(1),
    bookSlug: z.string().min(1),
    target: BookAssetPatchTargetSchema,
    pageNumber: z.number().int().min(1).max(30).nullable().optional(),
    newS3Key: z.string().min(1),
    newIntroVideoS3Key: z.string().min(1).nullable().optional(),
    quality: z.string().nullable().optional(),
    mode: z.string().nullable().optional(),
    issue: z.string().nullable().optional(),
    visionPassed: z.boolean().nullable().optional(),
    visionOddities: z.array(z.string()).nullable().optional(),
  })
  .refine(
    (data) => data.target !== "page" || typeof data.pageNumber === "number",
    {
      message: "pageNumber is required when target is 'page'",
      path: ["pageNumber"],
    },
  );

export type BookAssetPatchWebhookPayload = z.infer<
  typeof BookAssetPatchWebhookPayloadSchema
>;