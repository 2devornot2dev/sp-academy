// components/sheets/sheet-ai-sidebar.tsx
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { LiveKitRoom } from "@livekit/components-react";
import { toast } from "sonner";
import { useSprite } from "@/context/sprite-context";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import { toLanguageCode } from "@/lib/languages";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { SidebarConnectedStage } from "./ai-sidebar/sidebar-connected-stage";
import { SidebarIdlePanel } from "./ai-sidebar/sidebar-idle-panel";

export function SheetAiSidebar() {
  const {
    sheet,
    activeTab,
    setActiveTab,
    isAnalyzingSheet,
    isAiUnlocked,
    isAiTimeExhausted,
    isAiReviewFinished,
    checkAnswersAndUnlockAi,
    finishAiSessionOnTimeUp,
    setIsAiSessionLive,
  } = useSheet();

  const { profile, spriteName, avatarSrc } = useSprite();
  const coachName = spriteName || "Vox";
  const coachAvatarUrl =
    avatarSrc || profile?.sprite?.avatarUrl || "/sprite-m.png";

  const [isConnecting, setIsConnecting] = useState(false);
  const [liveSession, setLiveSession] = useState<{
    token: string;
    wsUrl: string;
    remainingSeconds: number;
  } | null>(null);

  const autoStartedRef = useRef(false);
  const isDoneWithAiHelper = isAiTimeExhausted || isAiReviewFinished;

  const handleStart = useCallback(async () => {
    if (!isAiUnlocked) {
      await checkAnswersAndUnlockAi();
      return;
    }
    if (isConnecting || liveSession || isDoneWithAiHelper) return;
    setIsConnecting(true);

    try {
      const nativeCode = toLanguageCode(sheet.nativeLanguage || "English");
      const targetCode = toLanguageCode(sheet.targetLanguage || "French");
      const spriteSlug = profile?.sprite?.slug || coachName.toLowerCase();
      const locked = getLockedSpriteVoices(spriteSlug, nativeCode, targetCode);

      const res = await fetch("/api/livekit/sheets-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetId: sheet.id,
          action: "TOKEN",
          coachName,
          nativeVoiceId: profile?.nativeVoiceId || locked.nativeVoiceId,
          targetVoiceId: profile?.targetVoiceId || locked.targetVoiceId,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.token) {
        if (res.status === 403) {
          await finishAiSessionOnTimeUp(600);
          return;
        }
        throw new Error(data.error || "Could not connect to Sheet Tutor");
      }

      setLiveSession({
        token: data.token,
        wsUrl: data.wsUrl,
        remainingSeconds: data.remainingSeconds,
      });
      setIsAiSessionLive(true);
      setActiveTab("WHITEBOARD");
    } catch (err: any) {
      toast.error(err?.message || "Failed to start voice tutor");
    } finally {
      setIsConnecting(false);
    }
  }, [
    isAiUnlocked,
    isConnecting,
    liveSession,
    isDoneWithAiHelper,
    sheet.nativeLanguage,
    sheet.targetLanguage,
    sheet.id,
    profile?.sprite?.slug,
    profile?.nativeVoiceId,
    profile?.targetVoiceId,
    coachName,
    checkAnswersAndUnlockAi,
    finishAiSessionOnTimeUp,
    setIsAiSessionLive,
    setActiveTab,
  ]);

  // Auto-start Vox as soon as the user unlocks AI and lands on the Whiteboard!
  useEffect(() => {
    if (
      activeTab === "WHITEBOARD" &&
      isAiUnlocked &&
      !isAnalyzingSheet &&
      !isDoneWithAiHelper &&
      !liveSession &&
      !isConnecting &&
      !autoStartedRef.current
    ) {
      autoStartedRef.current = true;
      void handleStart();
    }
  }, [
    activeTab,
    isAiUnlocked,
    isAnalyzingSheet,
    isDoneWithAiHelper,
    liveSession,
    isConnecting,
    handleStart,
  ]);

  const handleDisconnect = useCallback(
    async (elapsedSec: number) => {
      setLiveSession(null);
      setIsAiSessionLive(false);
      await finishAiSessionOnTimeUp(elapsedSec);
    },
    [finishAiSessionOnTimeUp, setIsAiSessionLive],
  );

  return (
   <Reveal
      as="aside"
      x={14}
      y={0}
      duration={0.35}
      className="flex h-auto w-full shrink-0 flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-slate-50 shadow-sm md:h-full md:w-[360px] lg:w-[400px] print:hidden"
    >
      {liveSession ? (
        <LiveKitRoom
          serverUrl={liveSession.wsUrl}
          token={liveSession.token}
          connect={true}
          audio={true}
          video={false}
          className="flex h-full flex-col"
        >
          <SidebarConnectedStage
            coachName={coachName}
            coachAvatarUrl={coachAvatarUrl}
            remainingOnJoin={liveSession.remainingSeconds}
            onDisconnect={(elapsed) => void handleDisconnect(elapsed)}
          />
        </LiveKitRoom>
      ) : (
        <SidebarIdlePanel
          coachName={coachName}
          coachAvatarUrl={coachAvatarUrl}
          isConnecting={isConnecting}
          onStartSession={() => void handleStart()}
        />
      )}
    </Reveal>
  );
}