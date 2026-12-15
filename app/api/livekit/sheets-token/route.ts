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

const MAX_SHEET_VOICE_SECONDS = 600; // 10 minutes per day per sheet

function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

const stripParens = (s = "") => s.replace(/\s*\([^)]*\)\s*$/, "").trim();

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const {
      sheetId,
      action = "TOKEN", // "TOKEN" | "LOG_USAGE" | "RECHARGE"
      elapsedSeconds = 0,
      nativeVoiceId,
      targetVoiceId,
      coachName = "Vox",
    } = body;

    if (!sheetId) {
      return NextResponse.json({ error: "Missing sheetId" }, { status: 400 });
    }

    const todayKey = getTodayDateKey();

    const existingResult = await prisma.sheetResult.findUnique({
      where: { userId_sheetId: { userId: user.id, sheetId } },
    });

    const prevJson =
      existingResult &&
      typeof existingResult.result === "object" &&
      existingResult.result !== null
        ? (existingResult.result as Record<string, any>)
        : {};

    // AUTO NEXT-DAY RESET: if last voice usage wasn't today, start fresh at 0 used!
    const isSameDay = prevJson.voiceBudgetDate === todayKey;
    const usedSeconds = isSameDay
      ? Math.max(0, Number(prevJson.voiceSecondsUsed || 0))
      : 0;

    // ----------------------------------------------------------------------
    // ACTION 1: RECHARGE (+10m using 1 Sprite Energy ⚡)
    // ----------------------------------------------------------------------
    if (action === "RECHARGE") {
      const spriteProfile = await prisma.spriteProfile.findUnique({
        where: { userId: user.id },
        select: { id: true, energy: true },
      });

      const currentEnergy = spriteProfile?.energy ?? 0;
      if (currentEnergy < 1) {
        return NextResponse.json(
          {
            error:
              "Out of Sprite Energy! Complete a quick 3-Min AI Chat to refill 3 ⚡.",
            energy: 0,
          },
          { status: 403 },
        );
      }

      const nextEnergy = Math.max(0, currentEnergy - 1);

      await prisma.$transaction([
        prisma.spriteProfile.update({
          where: { userId: user.id },
          data: { energy: { decrement: 1 } },
        }),
        prisma.sheetResult.upsert({
          where: { userId_sheetId: { userId: user.id, sheetId } },
          update: {
            result: {
              ...prevJson,
              voiceSecondsUsed: 0,
              voiceBudgetDate: todayKey,
              aiReviewFinished: false,
            },
          },
          create: {
            userId: user.id,
            sheetId,
            isCompleted: false,
            photoVerified: false,
            result: {
              voiceSecondsUsed: 0,
              voiceBudgetDate: todayKey,
              aiReviewFinished: false,
            },
          },
        }),
      ]);

      return NextResponse.json({
        ok: true,
        remainingSeconds: MAX_SHEET_VOICE_SECONDS,
        voiceSecondsUsed: 0,
        spriteEnergy: nextEnergy,
      });
    }

    // ----------------------------------------------------------------------
    // ACTION 2: LOG_USAGE (Record elapsed seconds on disconnect)
    // ----------------------------------------------------------------------
    if (action === "LOG_USAGE") {
      const addSec = Math.max(
        0,
        Math.min(600, Math.round(Number(elapsedSeconds) || 0)),
      );
      const nextUsed = Math.min(MAX_SHEET_VOICE_SECONDS, usedSeconds + addSec);

      await prisma.sheetResult.upsert({
        where: { userId_sheetId: { userId: user.id, sheetId } },
        update: {
          result: {
            ...prevJson,
            voiceSecondsUsed: nextUsed,
            voiceBudgetDate: todayKey,
          },
        },
        create: {
          userId: user.id,
          sheetId,
          isCompleted: false,
          photoVerified: false,
          result: {
            voiceSecondsUsed: nextUsed,
            voiceBudgetDate: todayKey,
          },
        },
      });

      return NextResponse.json({
        ok: true,
        voiceSecondsUsed: nextUsed,
        remainingSeconds: Math.max(0, MAX_SHEET_VOICE_SECONDS - nextUsed),
      });
    }

    // ----------------------------------------------------------------------
    // ACTION 3: TOKEN (Mint LiveKit JWT if Part 3 unlocked & remaining >= 10s)
    // ----------------------------------------------------------------------
    const remainingSeconds = Math.max(0, MAX_SHEET_VOICE_SECONDS - usedSeconds);
    if (remainingSeconds < 10) {
      return NextResponse.json(
        {
          error:
            "You've used today's 10-minute AI Coach session for this sheet. Use 1 ⚡ Sprite Energy to recharge +10m or come back tomorrow!",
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
        orderIndex: true,
        nativeLanguage: true,
        targetLanguage: true,
        targets: true,
        content: true,
      },
    });

    if (!sheet) {
      return NextResponse.json({ error: "Sheet not found" }, { status: 404 });
    }

    // Server guard: Verb sheets only unlock Live AI Voice on Part 3 (or when already completed)
    const isAlreadyCompleted = Boolean(
      existingResult?.isCompleted ||
        existingResult?.photoVerified ||
        prevJson.photoVerified ||
        prevJson.completedAt,
    );

    if (sheet.type === "VERBS" && !isAlreadyCompleted) {
      const milestoneIndex = Math.max(1, sheet.orderIndex || 1);
      const requiredSpoon3 = milestoneIndex * 3;
      const standardCourse = await prisma.foundationCourse.findFirst({
        where: { userId: user.id, isHardMode: false },
        orderBy: { createdAt: "desc" },
        select: {
          lessons: {
            where: { orderIndex: requiredSpoon3 },
            select: { completedAt: true },
            take: 1,
          },
          foundationBridges: {
            where: { bridgeIndex: requiredSpoon3 },
            select: { passed: true, completedAt: true },
            take: 1,
          },
        },
      });

      const spoon3Done = Boolean(standardCourse?.lessons?.[0]?.completedAt);
      const bridge3Done = Boolean(
        standardCourse?.foundationBridges?.[0]?.passed ||
          standardCourse?.foundationBridges?.[0]?.completedAt,
      );

      if (!spoon3Done || !bridge3Done) {
        return NextResponse.json(
          {
            error: `Live AI Coach unlocks on Part 3 after completing Spoon ${requiredSpoon3} & Bridge ${requiredSpoon3}!`,
          },
          { status: 403 },
        );
      }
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
    const rawTables = Array.isArray(contentObj.tables) ? contentObj.tables : [];
    const rawQuestions = Array.isArray(contentObj.questions)
      ? contentObj.questions
      : [];
    const agentContext = contentObj.agentContext || {};

    const primaryVerb = stripParens(
      sheet.targets?.[0] || rawTables[0]?.verb || sheet.title,
    );
    const secondVerb = stripParens(
      sheet.targets?.[1] || rawTables[1]?.verb || "",
    );
    const isSingleVerbSheet =
      sheet.type === "VERBS" &&
      (!secondVerb || secondVerb.toLowerCase() === primaryVerb.toLowerCase());

    const sheetContext = {
      sheetId: sheet.id,
      title: sheet.title,
      type: sheet.type,
      targets: sheet.targets,
      primaryVerb,
      isSingleVerbSheet,
      tables: rawTables.slice(0, 2).map((t: any) => ({
        id: t.id,
        verb: t.verb,
        meaning: t.meaning,
        tense: t.tense,
        rows: Array.isArray(t.rows)
          ? t.rows.slice(0, 8).map((r: any) => ({
              id: r.id,
              subject: r.subject,
              conjugation: r.conjugation,
              translation: r.translation,
              pronunciationTip: r.pronunciationTip || "",
            }))
          : [],
      })),
      openingGreeting: agentContext.openingGreeting || "",
      coachingNotes: Array.isArray(agentContext.coachingNotes)
        ? agentContext.coachingNotes.slice(0, 4)
        : [],
      questions: rawQuestions.slice(0, 16).map((q: any) => ({
        id: q.id,
        sectionTitle: q.sectionTitle || "",
        tableId: q.tableId || "",
        rowId: q.rowId || "",
        number: q.number,
        prompt: q.prompt || "",
        translation: q.translation || "",
        correctAnswer: q.correctAnswer || "",
        distractorOption: q.distractorOption || "",
        fullAnswerSentence: q.fullAnswerSentence || "",
        hint: q.hint || "",
      })),
      gradedItems: Array.isArray(prevJson.gradedItems)
        ? prevJson.gradedItems
        : [],
      digitalAnswers:
        prevJson.answers && typeof prevJson.answers === "object"
          ? prevJson.answers
          : {},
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