// app/api/foundation/freestyle/review/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sessionId, messages, duration } = body;

    if (!sessionId || !messages) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const fullTranscript = messages
      .map((m: any) => `[${(m.role || "user").toUpperCase()}]: ${m.text}`)
      .join("\n");

    // Foundation roleplay does NOT get a standalone review report — just mark COMPLETED
    await prisma.freestyleSession.update({
      where: { id: sessionId },
      data: {
        status: "COMPLETED",
        duration,
        fullTranscript,
        messages,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Foundation roleplay session completed.",
    });
  } catch (error) {
    console.error("Foundation Freestyle Complete Error:", error);
    return NextResponse.json(
      { error: "Failed to complete foundation roleplay" },
      { status: 500 },
    );
  }
}