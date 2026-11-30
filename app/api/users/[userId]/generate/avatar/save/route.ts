// app/api/users/[userId]/generate/avatar/save/route.ts
import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";

interface Params {
  params: Promise<{
    userId: string;
  }>;
}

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
  process.env.AWS_S3_BUCKET_NAME ||
  process.env.AWS_BUCKET_NAME ||
  process.env.S3_BUCKET_NAME ||
  process.env.NEXT_PUBLIC_S3_BUCKET_NAME ||
  "";

export async function POST(req: Request, { params }: Params) {
  try {
    const { userId } = await params;
    const user = await requireUser();

    if (user.id !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const aiImageUrl = String(body?.aiImageUrl || "").trim();

    if (!aiImageUrl || !aiImageUrl.startsWith("http")) {
      return NextResponse.json(
        { error: "Valid aiImageUrl is required" },
        { status: 400 },
      );
    }

    // 1. Download the generated PNG from Replicate
    const imgRes = await fetch(aiImageUrl);
    if (!imgRes.ok) {
      throw new Error(
        `Failed to fetch generated image from Replicate (${imgRes.status})`,
      );
    }

    const contentType = imgRes.headers.get("content-type") || "image/png";
    const ext = contentType.includes("webp")
      ? "webp"
      : contentType.includes("jpeg") || contentType.includes("jpg")
        ? "jpg"
        : "png";
    const arrayBuffer = await imgRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let savedKeyOrUrl = aiImageUrl;
    let presignedUrl = aiImageUrl;

    // 2. Upload permanently to S3 if bucket is configured
    if (S3_BUCKET) {
      const s3Key = `users/${userId}/avatars/ai-avatar-${Date.now()}.${ext}`;

      await s3Client.send(
        new PutObjectCommand({
          Bucket: S3_BUCKET,
          Key: s3Key,
          Body: buffer,
          ContentType: contentType,
        }),
      );

      savedKeyOrUrl = s3Key;
      presignedUrl = (await getPresignedImageUrl(s3Key)) || aiImageUrl;
    }

    // 3. Persist directly to Prisma User record so it's saved immediately
    await prisma.user.update({
      where: { id: userId },
      data: {
        avatarUrl: savedKeyOrUrl,
        image: savedKeyOrUrl,
      },
    });

    return NextResponse.json({
      ok: true,
      s3Key: savedKeyOrUrl,
      url: presignedUrl,
      presignedUrl,
    });
  } catch (error) {
    console.error("[POST /generate/avatar/save] Error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to save AI avatar";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}