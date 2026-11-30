// app/actions/claim-skool-invite.ts
"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth-guard";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { prisma } from "@/lib/prisma";

const DEFAULT_SKOOL_URL = "https://www.skool.com/spoon-academy-7773";

/**
 * Generates an unforgeable 6-char HMAC VIP code for a paid userId (e.g. "SPN-VIP-9A4C2E")
 */
function buildVipCode(userId: string): string {
  const secret = process.env.WEBHOOK_SECRET || "spoon-hobby-skool-vip-secret";
  const hash = crypto
    .createHmac("sha256", secret)
    .update(userId)
    .digest("hex")
    .slice(0, 6)
    .toUpperCase();
  return `SPN-VIP-${hash}`;
}

export async function claimSkoolHobbyPass(): Promise<{
  ok: boolean;
  vipCode: string;
  email: string;
  skoolGroupUrl: string;
  error?: string;
}> {
  const sessionUser = await requireUser();
  const entitlements = await getUserEntitlements(sessionUser.id);

  if (!entitlements.isPaid) {
    return {
      ok: false,
      vipCode: "",
      email: "",
      skoolGroupUrl: "",
      error: "The Spoon Skool HQ is exclusive to paid Founder & Unlimited+ members.",
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { email: true },
  });

  const email = (dbUser?.email || sessionUser.email || "").trim().toLowerCase();
  const vipCode = buildVipCode(sessionUser.id);
  const skoolGroupUrl =
    process.env.NEXT_PUBLIC_SKOOL_GROUP_URL || DEFAULT_SKOOL_URL;

  // Store their generated VIP code + email in `skoolInvitedEmail` in Prisma
  // so you can always see/search `SPN-VIP-XXXXXX` in Prisma Studio or your DB!
  await prisma.user
    .update({
      where: { id: sessionUser.id },
      data: {
        skoolInvitedEmail: `${vipCode} | ${email}`,
      },
    })
    .catch(() => {});

  return {
    ok: true,
    vipCode,
    email,
    skoolGroupUrl,
  };
}

/**
 * Marks `hasClaimedSkool = true` in Prisma when they click "Done" or "X"
 * so the banner permanently disappears across all their devices.
 */
export async function dismissSkoolVipBanner(): Promise<void> {
  const sessionUser = await requireUser();
  await prisma.user
    .update({
      where: { id: sessionUser.id },
      data: { hasClaimedSkool: true },
    })
    .catch(() => {});
  revalidatePath("/learning-hub");
  revalidatePath("/account");
}