// app/api/users/[userId]/generate/avatar-image/route.ts
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-guard";
import { createUserAvatar } from "@/lib/replicate/services/create-user-avatar"; // <-- adjust import path to where createUserAvatar lives

interface Params {
  params: Promise<{
    userId: string;
  }>;
}

export async function POST(req: Request, { params }: Params) {
  try {
    const { userId } = await params;
    const user = await requireUser();

    if (user.id !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const description = String(body?.description || "").trim();
    const type = String(body?.type || "digital_illustration");
    const style = String(body?.style || "default");

    if (!description) {
      return NextResponse.json(
        { error: "Please provide a description for your avatar." },
        { status: 400 },
      );
    }

    const imageUrl = await createUserAvatar({
      description,
      type,
      style,
    });

    return NextResponse.json({
      ok: true,
      imageUrl,
    });
  } catch (error) {
    console.error("[POST /generate/avatar-image] Error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to generate avatar";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}