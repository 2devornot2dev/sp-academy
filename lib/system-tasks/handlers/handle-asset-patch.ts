// lib/system-tasks/handlers/handle-asset-patch.ts
import { NextResponse } from "next/server";
import { SystemTask } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { BookAssetPatchWebhookPayloadSchema } from "@/lib/schema/book-asset-patch";

export async function handleAssetPatch(
  task: SystemTask,
  rawPayload: unknown,
): Promise<NextResponse> {
  // Marks the task FAILED and returns the error response
  const fail = async (message: string, status: number) => {
    console.error(`❌ [handleAssetPatch] Task ${task.id}: ${message}`);

    await prisma.systemTask.update({
      where: { id: task.id },
      data: { status: "FAILED", error: message },
    });

    return NextResponse.json({ ok: false, message }, { status });
  };

  try {
    const parsed = BookAssetPatchWebhookPayloadSchema.safeParse(rawPayload);

    if (!parsed.success) {
      return await fail(
        `Invalid webhook payload: ${JSON.stringify(parsed.error.flatten())}`,
        400,
      );
    }

    const payload = parsed.data;

    // Guard: an empty filter would match the first book in the table
    if (!payload.bookId && !payload.bookSlug) {
      return await fail("Payload needs a bookId or bookSlug", 400);
    }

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
      return await fail(
        `SpoonBook not found (id=${payload.bookId}, slug=${payload.bookSlug})`,
        404,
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

      // Number.isInteger also catches a missing pageNumber (NaN)
      if (!Number.isInteger(pageIdx) || pageIdx < 0 || pageIdx >= nextKeys.length) {
        return await fail(
          `Invalid pageNumber=${payload.pageNumber} for book '${book.slug}' (has ${nextKeys.length} pages)`,
          400,
        );
      }

      previousS3Key = nextKeys[pageIdx] ?? null;
      nextKeys[pageIdx] = payload.newS3Key;
      updateData.pageImageS3Keys = nextKeys;
    }

    // Update the book and the task together
    await prisma.$transaction([
      prisma.spoonBook.update({
        where: { id: book.id },
        data: updateData,
      }),
      prisma.systemTask.update({
        where: { id: task.id },
        data: { status: "COMPLETED" },
      }),
    ]);

    console.log(
      `✅ [handleAssetPatch] Updated '${book.slug}' target=${payload.target}${
        payload.pageNumber ? ` (page ${payload.pageNumber})` : ""
      }: ${previousS3Key} -> ${payload.newS3Key}`,
    );

    return NextResponse.json({
      ok: true,
      taskId: task.id,
      bookId: book.id,
      bookSlug: book.slug,
      target: payload.target,
      pageNumber: payload.pageNumber ?? null,
      previousS3Key,
      newS3Key: payload.newS3Key,
      newIntroVideoS3Key: payload.newIntroVideoS3Key ?? null,
    });
  } catch (error: any) {
    console.error(`❌ Error in handleAssetPatch (${task.id}):`, error);
    return NextResponse.json(
      { message: error.message || "Failed to process asset patch webhook" },
      { status: 500 },
    );
  }
}