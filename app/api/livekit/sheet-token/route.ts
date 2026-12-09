// app/api/livekit/sheets-token/route.ts
import { NextResponse } from "next/server";
import {
  AccessToken,
  RoomAgentDispatch,
  RoomConfiguration,
} from "livekit-server-sdk";
import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { toLanguageCode } from "@/lib/languages";

const MAX_SHEET_VOICE_SECONDS = 600; // 10 minutes per sheet

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const {
      sheetId,
      action = "TOKEN", // "TOKEN" | "LOG_USAGE"
      elapsedSeconds = 0,
      nativeVoiceId,
      targetVoiceId,
      coachName = "Vox",
    } = body;

    if (!sheetId) {
      return NextResponse.json(
        { error: "Missing sheetId" },
        { status: 400 },
      );
    }

    // 1. Check / record used voice seconds in SheetResult.result.voiceSecondsUsed
    const existingResult = await prisma.sheetResult.findUnique({
      where: { userId_sheetId: { userId: user.id, sheetId } },
    });

    const prevJson =
      existingResult &&
      typeof existingResult.result === "object" &&
      existingResult.result !== null
        ? (existingResult.result as Record<string, any>)
        : {};

    const usedSeconds = Math.max(0, Number(prevJson.voiceSecondsUsed || 0));

    // Action: Log elapsed seconds when user leaves/ends the voice session
    if (action === "LOG_USAGE") {
      const addSec = Math.max(0, Math.min(600, Math.round(Number(elapsedSeconds) || 0)));
      const nextUsed = Math.min(MAX_SHEET_VOICE_SECONDS, usedSeconds + addSec);

      await prisma.sheetResult.upsert({
        where: { userId_sheetId: { userId: user.id, sheetId } },
        update: {
          result: { ...prevJson, voiceSecondsUsed: nextUsed },
        },
        create: {
          userId: user.id,
          sheetId,
          result: { voiceSecondsUsed: nextUsed },
        },
      });

      return NextResponse.json({
        ok: true,
        voiceSecondsUsed: nextUsed,
        remainingSeconds: Math.max(0, MAX_SHEET_VOICE_SECONDS - nextUsed),
      });
    }

    // Action: Mint LiveKit token if remaining time > 10s
    const remainingSeconds = Math.max(0, MAX_SHEET_VOICE_SECONDS - usedSeconds);
    if (remainingSeconds < 10) {
      return NextResponse.json(
        {
          error: "You have used your 10-minute live tutor budget for this sheet.",
          remainingSeconds: 0,
        },
        { status: 403 },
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
        targets: true,
        content: true,
      },
    });

    if (!sheet) {
      return NextResponse.json({ error: "Sheet not found" }, { status: 404 });
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const wsUrl =
      process.env.NEXT_PUBLIC_LIVEKIT_URL || process.env.LIVEKIT_URL;

    if (!apiKey || !apiSecret || !wsUrl) {
      return NextResponse.json(
        { error: "LiveKit environment variables missing" },
        { status: 500 },
      );
    }

    const nativeLangCode = toLanguageCode(sheet.nativeLanguage || "English");
    const targetLangCode = toLanguageCode(sheet.targetLanguage || "French");

    const contentObj = (sheet.content ?? {}) as Record<string, any>;
    const pages = Array.isArray(contentObj.pages) ? contentObj.pages : [];
    const page1Body =
      pages.find((p: any) => p.pageNumber === 1)?.klingBody ||
      pages[0]?.klingBody ||
      "";
    const rawQuestions = Array.isArray(contentObj.questions)
      ? contentObj.questions
      : [];
    const agentContext = contentObj.agentContext || {};

    // Compact sheetContext so JWT stays lean and fast
    const sheetContext = {
      sheetId: sheet.id,
      title: sheet.title,
      type: sheet.type,
      targets: sheet.targets,
      referenceBody: String(page1Body).slice(0, 1800),
      openingGreeting: agentContext.openingGreeting || "",
      coachingNotes: Array.isArray(agentContext.coachingNotes)
        ? agentContext.coachingNotes.slice(0, 4)
        : [],
      questions: rawQuestions.slice(0, 16).map((q: any) => ({
        sectionTitle: q.sectionTitle || "",
        number: q.number,
        prompt: q.prompt || "",
        translation: q.translation || "",
        correctAnswer: q.correctAnswer || "",
        fullAnswerSentence: q.fullAnswerSentence || "",
        hint: q.hint || "",
      })),
    };

    const roomName = `sheet-${user.id}-${sheet.id}-${Date.now()}`;

    const metadata = JSON.stringify({
      userId: user.id,
      firstName: user.firstName || "Learner",
      coachName,
      mode: "SPOON_SHEET",
      nativeLanguage: nativeLangCode,
      targetLanguage: targetLangCode,
      nativeVoiceId: nativeVoiceId || `${nativeLangCode}-boy-01`,
      targetVoiceId: targetVoiceId || `${targetLangCode}-boy-01`,
      maxDurationSeconds: remainingSeconds,
      sheetContext,
    });

    const at = new AccessToken(apiKey, apiSecret, {
      identity: user.id,
      name: user.firstName || "Learner",
      ttl: "12m",
      metadata,
    });

    at.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canPublishData: true,
      canSubscribe: true,
    });

    at.roomConfig = new RoomConfiguration({
      agents: [
        new RoomAgentDispatch({
          agentName: "my-agent",
        }),
      ],
    });

    const token = await at.toJwt();

    return NextResponse.json({
      token,
      wsUrl,
      roomName,
      remainingSeconds,
      voiceSecondsUsed: usedSeconds,
    });
  } catch (err) {
    console.error("[LIVEKIT_SHEETS_TOKEN_ERROR]", err);
    return NextResponse.json(
      { error: "Failed to start sheet voice tutor" },
      { status: 500 },
    );
  }
}