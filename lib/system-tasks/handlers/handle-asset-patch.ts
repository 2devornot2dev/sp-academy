// lib/system-tasks/handlers/handle-asset-patch.ts
import { prisma } from "@/lib/prisma";
import {
  BookAssetPatchWebhookPayloadSchema,
  type BookAssetPatchWebhookPayload,
} from "@/lib/schema/book-asset-patch";

export async function handleAssetPatch(
  task: { id: string; metadata?: any },
  rawPayload: unknown,
) {
  const payload: BookAssetPatchWebhookPayload =
    BookAssetPatchWebhookPayloadSchema.parse(rawPayload);

  const book = await prisma.spoonBook.findFirst({
    where: payload.bookId
      ? { id: payload.bookId }
      : { slug: payload.bookSlug },
    select: {
      id: true,
      slug: true,
      coverImageS3Key: true,
      introVideoS3Key: true,
      pageImageS3Keys: true,
    },
  });

  if (!book) {
    throw new Error(
      `[handleAssetPatch] SpoonBook not found (id=${payload.bookId}, slug=${payload.bookSlug})`,
    );
  }

  let previousS3Key: string | null = null;
  const updateData: {
    coverImageS3Key?: string;
    introVideoS3Key?: string | null;
    pageImageS3Keys?: string[];
  } = {};

  if (payload.target === "cover") {
    previousS3Key = book.coverImageS3Key;
    updateData.coverImageS3Key = payload.newS3Key;
    if (payload.newIntroVideoS3Key) {
      updateData.introVideoS3Key = payload.newIntroVideoS3Key;
    }
  } else if (payload.target === "intro_video") {
    previousS3Key = book.introVideoS3Key ?? null;
    updateData.introVideoS3Key = payload.newS3Key;
  } else if (payload.target === "page") {
    const pageIdx = (payload.pageNumber as number) - 1;
    const nextKeys = [...(book.pageImageS3Keys || [])];

    if (pageIdx < 0 || pageIdx >= nextKeys.length) {
      throw new Error(
        `[handleAssetPatch] Invalid pageNumber=${payload.pageNumber} for book '${book.slug}' (has ${nextKeys.length} pages)`,
      );
    }

    previousS3Key = nextKeys[pageIdx] ?? null;
    nextKeys[pageIdx] = payload.newS3Key;
    updateData.pageImageS3Keys = nextKeys;
  }

  await prisma.spoonBook.update({
    where: { id: book.id },
    data: updateData,
  });

  console.log(
    `✅ [handleAssetPatch] Updated '${book.slug}' target=${payload.target}${
      payload.pageNumber ? ` (page ${payload.pageNumber})` : ""
    }: ${previousS3Key} -> ${payload.newS3Key}`,
  );

  return {
    ok: true,
    taskId: task.id,
    bookId: book.id,
    bookSlug: book.slug,
    target: payload.target,
    pageNumber: payload.pageNumber ?? null,
    previousS3Key,
    newS3Key: payload.newS3Key,
    newIntroVideoS3Key: payload.newIntroVideoS3Key ?? null,
  };
}