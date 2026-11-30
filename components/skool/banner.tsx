// components/skool/banner.tsx
"use client";

import React, { useState, useEffect } from "react";
import {
  Crown,
  Sparkles,
  ExternalLink,
  X,
  Loader2,
  Copy,
  Check,
  KeyRound,
} from "lucide-react";
import { toast } from "sonner";
import {
  claimSkoolHobbyPass,
  dismissSkoolVipBanner,
} from "@/app/actions/claim-skool-invite";

export function SkoolVipBanner({
  isPaid,
  userId = "default",
  defaultEmail = "",
  alreadyClaimedInDb = false,
  initialInvitedEmail = null,
}: {
  isPaid: boolean;
  userId?: string;
  defaultEmail?: string | null;
  alreadyClaimedInDb?: boolean;
  initialInvitedEmail?: string | null;
}) {
  const dismissKey = `spoon-skool-vip-hidden-${userId}`;
  const passKey = `spoon-skool-vip-code-${userId}`;

  const [isDismissed, setIsDismissed] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Extract existing VIP code if already stored in DB (`SPN-VIP-XXXXXX | email`)
  const parsedInitialCode = initialInvitedEmail?.startsWith("SPN-VIP-")
    ? initialInvitedEmail.split("|")[0].trim()
    : null;

  const [vipCode, setVipCode] = useState<string | null>(parsedInitialCode);
  const [userEmail, setUserEmail] = useState<string>(defaultEmail || "");
  const [skoolUrl, setSkoolUrl] = useState(
    process.env.NEXT_PUBLIC_SKOOL_GROUP_URL ||
      "https://www.skool.com/spoon-academy-7773",
  );

  useEffect(() => {
    if (defaultEmail && !userEmail) {
      setUserEmail(defaultEmail);
    }
  }, [defaultEmail, userEmail]);

  useEffect(() => {
    if (alreadyClaimedInDb) {
      setIsDismissed(true);
      return;
    }
    try {
      const dismissed = localStorage.getItem(dismissKey) === "1";
      const savedCode = parsedInitialCode || localStorage.getItem(passKey);
      if (savedCode) setVipCode(savedCode);
      setIsDismissed(dismissed);
    } catch {
      setIsDismissed(false);
    }
  }, [alreadyClaimedInDb, parsedInitialCode, dismissKey, passKey]);

  if (!isPaid || isDismissed) return null;

  const permanentlyHideBanner = () => {
    setIsDismissed(true);
    try {
      localStorage.setItem(dismissKey, "1");
    } catch {
      // Ignore storage error
    }
    void dismissSkoolVipBanner();
  };

  const copyPayloadToClipboard = async (code: string, email: string) => {
    const payload = email ? `${code} (${email})` : code;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      toast.success(
        `Copied "${payload}"! Paste it when requesting to join Spoon Skool HQ.`,
      );
      setTimeout(() => setCopied(false), 3500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleRevealPasscode = async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      const res = await claimSkoolHobbyPass();
      if (!res.ok) {
        toast.error(res.error || "Could not generate VIP passcode.");
        return;
      }

      setVipCode(res.vipCode);
      if (res.email) setUserEmail(res.email);
      if (res.skoolGroupUrl) setSkoolUrl(res.skoolGroupUrl);

      try {
        localStorage.setItem(passKey, res.vipCode);
      } catch {
        // Ignore storage error
      }

      await copyPayloadToClipboard(res.vipCode, res.email);
    } catch {
      toast.error("Something went wrong generating your VIP pass.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-b-4 border-indigo-300/90 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-4 py-3.5 text-white shadow-lg sm:px-6 sm:py-4">
      <div className="pointer-events-none absolute -top-12 right-10 h-32 w-48 rounded-full bg-amber-400/15 blur-2xl" />

      <div className="relative z-10 flex flex-col justify-between gap-3.5 lg:flex-row lg:items-center">
        {/* Left: VIP Badge & Instructions */}
        <div className="flex items-start gap-3 pr-6 sm:items-center lg:pr-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-b-2 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 shadow-md">
            <Crown className="h-5 w-5 fill-current" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-amber-300 uppercase ring-1 ring-amber-400/30">
                Founder VIP Community
              </span>
              <h3 className="text-xs font-black tracking-tight text-white sm:text-sm">
                Join the Private Spoon Skool HQ
              </h3>
            </div>
            <p className="mt-0.5 text-[11px] leading-snug font-medium text-indigo-200/90 sm:text-xs">
              {vipCode
                ? "1. Copy your VIP Passcode → 2. Click 'Open Skool HQ' and paste it into the join box!"
                : "Unlock your personal VIP Passcode to join our private community for Q&A, updates, and challenges."}
            </p>
          </div>
        </div>

        {/* Right: Unlock Button OR Passcode + Open Skool HQ */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:pr-6">
          {!vipCode ? (
            <button
              type="button"
              onClick={handleRevealPasscode}
              disabled={isLoading}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border-b-[3px] border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 px-4 py-2 text-xs font-black text-slate-950 shadow-md transition hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Generating VIP Pass...</span>
                </>
              ) : (
                <>
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Get My VIP Skool Passcode</span>
                </>
              )}
            </button>
          ) : (
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              {/* Clickable Passcode Pill */}
              <button
                type="button"
                onClick={() => copyPayloadToClipboard(vipCode, userEmail)}
                title="Click to copy your VIP Passcode & Email"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-black text-amber-300 transition hover:bg-amber-400/25"
              >
                <span className="font-mono tracking-wider">{vipCode}</span>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-amber-200/80" />
                )}
              </button>

              {/* Copies code automatically & opens Skool */}
              <a
                href={skoolUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void copyPayloadToClipboard(vipCode, userEmail);
                }}
                className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border-b-[3px] border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-1.5 text-xs font-black text-white shadow-md transition hover:brightness-105"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Copy &amp; Open Skool HQ</span>
                <ExternalLink className="h-3 w-3" />
              </a>

              <button
                type="button"
                onClick={permanentlyHideBanner}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white/85 hover:bg-white/20"
                title="Hide this banner permanently"
              >
                <Check className="h-3 w-3 text-emerald-400" />
                <span>I&apos;m In</span>
              </button>
            </div>
          )}
        </div>

        {/* Dismiss X button */}
        <button
          type="button"
          onClick={permanentlyHideBanner}
          aria-label="Dismiss banner"
          className="absolute top-0 right-0 rounded-lg p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}