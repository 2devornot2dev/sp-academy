// app/api/livekit/token/route.ts
import { NextResponse } from "next/server";
import {
  AccessToken,
  RoomAgentDispatch,
  RoomConfiguration,
} from "livekit-server-sdk";
import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

function normalizeLivekitLevel(
  raw?: string | null,
): "ZERO" | "EASY" | "MEDIUM" | "FLUENT" {
  const val = String(raw || "").trim().toUpperCase();
  if (val === "ZERO" || val === "A0" || val === "0" || val === "STARTER") {
    return "ZERO";
  }
  if (val === "EASY" || val === "BEGINNER" || val === "A1") {
    return "EASY";
  }
  if (
    val === "MEDIUM" ||
    val === "INTERMEDIATE" ||
    val === "A2" ||
    val === "B1" ||
    val === "B2"
  ) {
    return "MEDIUM";
  }
  if (
    val === "FLUENT" ||
    val === "ADVANCED" ||
    val === "NATIVE" ||
    val === "C1" ||
    val === "C2"
  ) {
    return "FLUENT";
  }
  return "EASY";
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();

    const {
      lessonId,
      nativeLanguage = "en-US",
      targetLanguage = "fr-FR",
      targetVoiceId,
      freestyleData = {},
    } = body;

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

    // Priority: explicit level -> bookContext levelBand (in BOOK mode) -> user's saved LanguageProfile.levelBand
    let rawLevel: string | null | undefined =
      freestyleData.level ||
      freestyleData.levelBand ||
      body.level ||
      freestyleData.bookContext?.levelBand;

    if (!rawLevel) {
      const langProfile = await prisma.languageProfile
        .findUnique({
          where: {
            userId_languageCode: {
              userId: user.id,
              languageCode: targetLanguage,
            },
          },
          select: { levelBand: true },
        })
        .catch(() => null);
      rawLevel = (langProfile as any)?.levelBand;
    }

    const normalizedLevel = normalizeLivekitLevel(rawLevel);
    const roomName = `freestyle-${user.id}-${lessonId || Date.now()}`;

    // Keep bookContext compact for the JWT metadata payload
    const rawBook = freestyleData.bookContext;
    const bookContext = rawBook
      ? {
          slug: rawBook.slug,
          title: rawBook.title,
          characterName: rawBook.characterName,
          levelBand: rawBook.levelBand,
          pages: Array.isArray(rawBook.pages)
            ? rawBook.pages.map((p: any) => ({
                pageNumber: p.pageNumber,
                textTarget: p.textTarget,
                vocabWord: p.vocabWord,
              }))
            : [],
        }
      : null;

    const metadata = JSON.stringify({
      userId: user.id,
      firstName: user.firstName || "Learner",
      nativeLanguage,
      targetLanguage,
      targetVoiceId: targetVoiceId || `${targetLanguage}-boy-01`,
      mode: freestyleData.mode || "SPECIFIC",
      level: normalizedLevel,
      topic: freestyleData.topic || "Casual conversation",
      persona:
        freestyleData.persona ||
        freestyleData.aiRole ||
        "A friendly native speaker",
      openingLine:
        freestyleData.openingLine ||
        freestyleData.objective ||
        "Practice speaking naturally",
      requiredChunks:
        freestyleData.requiredChunks || freestyleData.targetPhrases || [],
      aiOpeningTarget: freestyleData.aiOpeningTarget || "",
      npcLine: freestyleData.npcLine || "",
      nativeSentence: freestyleData.nativeSentence || "",
      bookContext,
    });

    const at = new AccessToken(apiKey, apiSecret, {
      identity: user.id,
      name: user.firstName || "Learner",
      ttl: "6m",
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
    });
  } catch (err) {
    console.error("[LIVEKIT_TOKEN_ERROR]", err);
    return NextResponse.json(
      { error: "Failed to generate LiveKit token" },
      { status: 500 },
    );
  }
}