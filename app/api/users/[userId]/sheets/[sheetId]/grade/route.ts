// app/api/users/[userId]/sheets/[sheetId]/grade/route.ts
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";

const GATEWAY_URL =
  process.env.QA_LLM_GATEWAY_URL ||
  "https://llm-gateway.assemblyai.com/v1/chat/completions";
const VISION_MODEL =
  process.env.SHEET_VISION_MODEL || "qwen3.5-4b-32k-fast";
const GATEWAY_API_KEY = process.env.ASSEMBLYAI_API_KEY || "";

function extractJson(raw: string) {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```(?:json)?\s*|\s*```$/gim, "")
    .trim();
  const s = cleaned.indexOf("{");
  const e = cleaned.lastIndexOf("}");
  if (s === -1 || e <= s) throw new Error("No JSON found in vision response");
  return JSON.parse(cleaned.slice(s, e + 1));
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ userId: string; sheetId: string }> },
) {
  try {
    const sessionUser = await requireUser();
    const { userId, sheetId } = await params;

    if (sessionUser.id !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!GATEWAY_API_KEY) {
      return NextResponse.json(
        { error: "ASSEMBLYAI_API_KEY not configured" },
        { status: 500 },
      );
    }

    const formData = await req.formData();
    const files = formData.getAll("files") as File[];
    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: "Please attach a photo of your handwritten sheet." },
        { status: 400 },
      );
    }

    const sheet = await prisma.spoonSheet.findUnique({
      where: { id: sheetId },
      select: {
        id: true,
        title: true,
        type: true,
        nativeLanguage: true,
        targetLanguage: true,
        content: true,
      },
    });

    if (!sheet) {
      return NextResponse.json({ error: "Sheet not found" }, { status: 404 });
    }

    const contentObj = (sheet.content ?? {}) as Record<string, any>;
    const questions = Array.isArray(contentObj.questions)
      ? contentObj.questions
      : [];

    // Convert uploaded images to base64 data URIs (max 2 pages)
    const imageParts = await Promise.all(
      files.slice(0, 2).map(async (file) => {
        const buf = Buffer.from(await file.arrayBuffer());
        const mime = file.type || "image/jpeg";
        return {
          type: "image_url",
          image_url: {
            url: `data:${mime};base64,${buf.toString("base64")}`,
          },
        };
      }),
    );

    const answerKeyText = questions
      .map(
        (q: any, i: number) =>
          `${i + 1}. [${q.sectionTitle || "Ex"}] #${q.number}: "${q.prompt}" -> CORRECT: "${q.correctAnswer}" (full: "${q.fullAnswerSentence || ""}")`,
      )
      .join("\n");

    const systemPrompt = `You are a fast, fair language worksheet vision grader for Spoon Academy (${sheet.targetLanguage} for ${sheet.nativeLanguage} speakers).
Inspect the uploaded photo(s). The learner either wrote on a printed worksheet OR wrote numbered answers by hand on plain/lined notebook paper.

RULES:
1. Set "isValidHandwrittenSheet": true ONLY if the image actually shows handwritten answers or filled-in worksheet work related to this exercise (even if messy or partially incomplete). Set false ONLY if it is a blank page, unrelated photo, screenshot of the blank digital sheet, or random object.
2. Grade each numbered question from the Answer Key against what the learner wrote. Ignore minor capitalization or accent neatness unless it changes the word/conjugation.
3. Return ONLY valid JSON:
{
  "isValidHandwrittenSheet": boolean,
  "rejectionReason": string,
  "summary": "1-2 encouraging sentences in ${sheet.nativeLanguage}",
  "score": number,
  "total": number,
  "gradedItems": [
    {
      "questionId": "s1_q1",
      "sectionTitle": "SECTION 1",
      "number": 1,
      "written": "what they wrote or 'blank'",
      "expected": "correctAnswer",
      "isCorrect": boolean,
      "note": "short 1-line tip if wrong, or empty string if right"
    }
  ]
}`;

    const userContent = [
      {
        type: "text",
        text: `Worksheet: ${sheet.title}\n\nANSWER KEY (${questions.length} items):\n${answerKeyText}\n\nGrade the handwritten answers in the image(s) below and return ONLY JSON.`,
      },
      ...imageParts,
    ];

    const llmRes = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: GATEWAY_API_KEY,
      },
      body: JSON.stringify({
        model: VISION_MODEL,
        max_completion_tokens: 1800,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
      }),
    });

    if (!llmRes.ok) {
      const errTxt = await llmRes.text();
      console.error("[SHEET VISION GRADE] Gateway error:", llmRes.status, errTxt);
      return NextResponse.json(
        { error: "Vision grading failed. Please try a clearer photo." },
        { status: 502 },
      );
    }

    const llmData = await llmRes.json();
    const rawContent = llmData?.choices?.[0]?.message?.content || "";
    const graded = extractJson(rawContent);

    if (!graded.isValidHandwrittenSheet) {
      return NextResponse.json(
        {
          ok: false,
          verified: false,
          error:
            graded.rejectionReason ||
            "We couldn't see handwritten worksheet answers in this photo. Please snap a clear photo of your written page!",
        },
        { status: 400 },
      );
    }

    const gradedItems = Array.isArray(graded.gradedItems)
      ? graded.gradedItems
      : [];
    const total = Number(graded.total) || questions.length || gradedItems.length;
    const score =
      typeof graded.score === "number"
        ? graded.score
        : gradedItems.filter((g: any) => g.isCorrect).length;

    // Merge into existing SheetResult so voiceSecondsUsed & digitalAnswers stay intact
    const existing = await prisma.sheetResult.findUnique({
      where: { userId_sheetId: { userId, sheetId } },
      select: { result: true },
    });

    const prevJson =
      existing?.result && typeof existing.result === "object"
        ? (existing.result as Record<string, any>)
        : {};

    const nextResult = {
      ...prevJson,
      photoVerified: true,
      completedAt: new Date().toISOString(),
      uploadedFileNames: files.map((f) => f.name),
      photoScore: score,
      photoTotal: total,
      photoSummary: graded.summary || "Great job writing out your answers!",
      gradedItems,
      aiShared: true,
    };

    await prisma.sheetResult.upsert({
      where: { userId_sheetId: { userId, sheetId } },
      update: {
        isCompleted: true,
        photoVerified: true,
        result: nextResult,
      },
      create: {
        userId,
        sheetId,
        isCompleted: true,
        photoVerified: true,
        result: nextResult,
      },
    });

    revalidatePath("/sheets");
    revalidatePath(`/sheets/${sheetId}`);

    return NextResponse.json({
      ok: true,
      verified: true,
      score,
      total,
      summary: nextResult.photoSummary,
      gradedItems,
    });
  } catch (err: any) {
    console.error("[SHEET VISION GRADE ERROR]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to grade worksheet photo" },
      { status: 500 },
    );
  }
}