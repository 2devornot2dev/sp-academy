// lib/system-tasks/handlers/handle-sheet-generation.ts
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma, SystemTask } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SheetGenerationWebhookPayloadSchema } from "@/lib/schema/sheet-generation";

export async function handleSheetGeneration(
  task: SystemTask,
  rawPayload: unknown,
): Promise<NextResponse> {
  const fail = async (message: string, status: number, sheetId?: string) => {
    console.error(`❌ [handleSheetGeneration] Task ${task.id}: ${message}`);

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
        where: { id: task.id },
        data: { status: "FAILED", error: message },
      }),
    ]);

    return NextResponse.json({ ok: false, message }, { status });
  };

  try {
    const parsed = SheetGenerationWebhookPayloadSchema.safeParse(rawPayload);

    if (!parsed.success) {
      return await fail(
        `Invalid webhook payload: ${JSON.stringify(parsed.error.flatten())}`,
        400,
      );
    }

    const payload = parsed.data;

    if (!payload.sheetId && !payload.key) {
      return await fail("Payload needs a sheetId or key", 400);
    }

    const sheet = await prisma.spoonSheet.findFirst({
      where: payload.sheetId
        ? { id: payload.sheetId }
        : { key: payload.key },
      select: {
        id: true,
        key: true,
        title: true,
      },
    });

    if (!sheet) {
      return await fail(
        `SpoonSheet not found (id=${payload.sheetId}, key=${payload.key})`,
        404,
      );
    }

    if (payload.status === "FAILED" || payload.error) {
      return await fail(
        payload.error || "Sheet generation failed in Lambda",
        500,
        sheet.id,
      );
    }

    const contentObj = (payload.content ?? {}) as Record<string, unknown>;
    const hasStructuredJson =
      (Array.isArray(contentObj.questions) && contentObj.questions.length > 0) ||
      (Array.isArray(contentObj.tables) && contentObj.tables.length > 0);

    if (
      (!payload.pageKeys || payload.pageKeys.length === 0) &&
      !hasStructuredJson
    ) {
      return await fail(
        `Sheet '${sheet.id}' returned neither pageKeys nor structured JSON content`,
        400,
        sheet.id,
      );
    }

    const [updatedSheet] = await prisma.$transaction([
      prisma.spoonSheet.update({
        where: { id: sheet.id },
        data: {
          status: "READY",
          ...(payload.title ? { title: payload.title } : {}),
          ...(payload.targets && payload.targets.length > 0
            ? { targets: payload.targets }
            : {}),
          pageKeys: payload.pageKeys,
          content: (payload.content ?? {}) as Prisma.InputJsonValue,
        },
      }),
      prisma.systemTask.update({
        where: { id: task.id },
        data: { status: "COMPLETED" },
      }),
    ]);

    console.log(
      `✅ [handleSheetGeneration] Sheet READY id='${updatedSheet.id}' key='${updatedSheet.key}' jsonMode=${hasStructuredJson}`,
    );

    revalidatePath("/sheets");
    revalidatePath(`/sheets/${updatedSheet.id}`);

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