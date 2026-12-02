// app/api/books/sfx/regenerate/route.ts
import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { requireUser } from "@/lib/auth-guard";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";

const s3Client = new S3Client({
  region:
    process.env.AWS_REGION ||
    process.env.NEXT_PUBLIC_AWS_REGION ||
    "us-east-1",
  credentials:
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        }
      : undefined,
});

const S3_BUCKET =
  process.env.AWS_BUCKET_NAME ||
  process.env.AWS_S3_BUCKET_NAME ||
  process.env.S3_BUCKET_NAME ||
  "";

export async function POST(req: Request) {
  try {
    await requireUser();
    const {
      category = "cartoon",
      slug = "pop_bubble",
      prompt,
      audioS3Key,
      durationSeconds = 1.8,
    } = await req.json();

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "ELEVENLABS_API_KEY is missing in environment variables" },
        { status: 500 },
      );
    }

    if (!prompt || !String(prompt).trim()) {
      return NextResponse.json(
        { error: "Sound prompt is required" },
        { status: 400 },
      );
    }

    const cleanCat = String(category)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_");
    const cleanSlug = String(slug)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_");
    const targetS3Key =
      audioS3Key || `sfx/library/${cleanCat}/${cleanSlug}.mp3`;

    const safePrompt = `${String(prompt).trim()}. Clean isolated sound effect, no talking, no speech, no music.`;

    const elRes = await fetch("https://api.elevenlabs.io/v1/sound-generation", {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: safePrompt,
        duration_seconds: Math.max(0.5, Math.min(4.0, Number(durationSeconds))),
        prompt_influence: 0.5,
      }),
    });

    if (!elRes.ok) {
      const errText = await elRes.text().catch(() => "");
      throw new Error(`ElevenLabs error (${elRes.status}): ${errText}`);
    }

    const arrayBuffer = await elRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: targetS3Key,
        Body: buffer,
        ContentType: "audio/mpeg",
      }),
    );

    const presignedUrl = await getPresignedImageUrl(targetS3Key);

    return NextResponse.json({
      ok: true,
      s3Key: targetS3Key,
      presignedUrl,
      prompt: String(prompt).trim(),
    });
  } catch (err: any) {
    console.error("[POST /api/books/sfx/regenerate] Error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to regenerate sound effect" },
      { status: 500 },
    );
  }
}