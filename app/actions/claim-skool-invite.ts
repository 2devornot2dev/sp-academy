// app/actions/claim-skool-invite.ts
"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth-guard";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { prisma } from "@/lib/prisma";
import { notifySkoolVipCode } from "@/lib/telegram";

const DEFAULT_SKOOL_URL = "https://www.skool.com/spoon-academy-7773";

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
      error:
        "The Spoon Skool HQ is exclusive to paid Founder & Unlimited+ members.",
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      email: true,
      firstName: true,
      lastName: true,
      skoolInvitedEmail: true,
    },
  });

  const email = (dbUser?.email || sessionUser.email || "").trim().toLowerCase();
  const fullName =
    [dbUser?.firstName, dbUser?.lastName].filter(Boolean).join(" ") ||
    "Spoon Member";
  const vipCode = buildVipCode(sessionUser.id);
  const skoolGroupUrl =
    process.env.NEXT_PUBLIC_SKOOL_GROUP_URL || DEFAULT_SKOOL_URL;

  const alreadyLogged = dbUser?.skoolInvitedEmail?.startsWith(vipCode);

  await prisma.user
    .update({
      where: { id: sessionUser.id },
      data: {
        skoolInvitedEmail: `${vipCode} | ${email}`,
      },
    })
    .catch(() => {});

  if (!alreadyLogged) {
    await notifySkoolVipCode({
      name: fullName,
      email,
      plan: entitlements.plan,
      vipCode,
    });
  }

  return {
    ok: true,
    vipCode,
    email,
    skoolGroupUrl,
  };
}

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