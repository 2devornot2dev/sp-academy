// components/sheets/sheet-ai-sidebar.tsx
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { LiveKitRoom } from "@livekit/components-react";
import { ChevronUp, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useSprite } from "@/context/sprite-context";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import { toLanguageCode } from "@/lib/languages";
import { useSheet } from "@/context/sheet-context";
import { SidebarConnectedStage } from "./ai-sidebar/sidebar-connected-stage";
import { SidebarIdlePanel } from "./ai-sidebar/sidebar-idle-panel";

export function SheetAiSidebar() {
  const {
    sheet,
    activeTab,
    setActiveTab,
    questions,
    isTouch1Only,
    isTouch2Only,
    singularsAnsweredCount,
    pluralsAnsweredCount,
    activeChoiceHint,
    isAnalyzingSheet,
    isAiUnlocked,
    isAiTimeExhausted,
    isAiReviewFinished,
    checkAnswersAndUnlockAi,
    finishAiSessionOnTimeUp,
    rechargeWithEnergy,
    resetForFreeReplay,
    setIsAiSessionLive,
  } = useSheet();

  const { profile, spriteName, avatarSrc } = useSprite();
  const coachName = spriteName || "Vox";
  const coachAvatarUrl =
    avatarSrc || profile?.sprite?.avatarUrl || "/sprite-m.png";

  const [isConnecting, setIsConnecting] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [liveSession, setLiveSession] = useState<{
    token: string;
    wsUrl: string;
    remainingSeconds: number;
  } | null>(null);

  // Only auto-start LiveKit when freshly unlocked during THIS visit (never on refresh/revisit)
  const wasAlreadyUnlockedOnMountRef = useRef(isAiUnlocked);
  const autoStartedRef = useRef(false);
  const isPartialTouch = isTouch1Only || isTouch2Only;
  const isDoneWithAiHelper = isAiTimeExhausted || isAiReviewFinished;

  // Auto-open mobile drawer when user taps "Hint" on Page 2 or starts analyzing
  useEffect(() => {
    if (activeChoiceHint?.questionId) {
      setMobileOpen(true);
    }
  }, [activeChoiceHint?.questionId]);

  useEffect(() => {
    if (isAnalyzingSheet) {
      setMobileOpen(true);
    }
  }, [isAnalyzingSheet]);

  const handleStart = useCallback(
    async (forceStart = false) => {
      if (isPartialTouch) return;
      if (!isAiUnlocked) {
        await checkAnswersAndUnlockAi();
        return;
      }
      if (isConnecting || liveSession) return;
      if (!forceStart && isDoneWithAiHelper) return;
      setIsConnecting(true);

      try {
        const nativeCode = toLanguageCode(sheet.nativeLanguage || "English");
        const targetCode = toLanguageCode(sheet.targetLanguage || "French");
        const spriteSlug = profile?.sprite?.slug || coachName.toLowerCase();
        const locked = getLockedSpriteVoices(
          spriteSlug,
          nativeCode,
          targetCode,
        );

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
            if (
              typeof data.remainingSeconds === "number" &&
              data.remainingSeconds === 0
            ) {
              await finishAiSessionOnTimeUp(600);
              return;
            }
            throw new Error(data.error || "Live AI Coach unlocks on Part 3!");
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
        setMobileOpen(true);
      } catch (err: any) {
        toast.error(err?.message || "Failed to start voice tutor");
      } finally {
        setIsConnecting(false);
      }
    },
    [
      isPartialTouch,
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
    ],
  );

  const handlePracticeAgain = useCallback(async () => {
    resetForFreeReplay();
    await handleStart(true);
  }, [resetForFreeReplay, handleStart]);

  const handleRechargeAndStart = useCallback(async () => {
    const ok = await rechargeWithEnergy();
    if (ok) {
      await handleStart(true);
    }
  }, [rechargeWithEnergy, handleStart]);

  // Auto-start Vox ONLY when freshly unlocked from Page 2 Drills in this session
  useEffect(() => {
    if (
      !wasAlreadyUnlockedOnMountRef.current &&
      !isPartialTouch &&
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
    isPartialTouch,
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

  // Compact status text for the mobile bottom bar
  const s1Total =
    questions.filter((q) => (q.tableId || "t1") === "t1").length || 6;
  const s2Total = questions.filter((q) => q.tableId === "t2").length || 6;

  const mobileBarSubtext = liveSession
    ? "Live voice session • Tap for mic & controls"
    : activeChoiceHint
      ? `2-Choice Hint ready (#${activeChoiceHint.number})`
      : isTouch1Only
        ? `Part 1 · Singulars (${singularsAnsweredCount}/${s1Total} correct)`
        : isTouch2Only
          ? `Part 2 · Plurals (${pluralsAnsweredCount}/${s2Total} correct)`
          : isDoneWithAiHelper
            ? "AI Review Complete • Tap for Hub or Replay"
            : isAiUnlocked
              ? "Tap to start 1-on-1 AI Review"
              : "Coach, hints & progress";

  return (
    <>
      {/* MOBILE STICKY BOTTOM BAR (Hidden on md+ or while drawer is open) */}
      {!mobileOpen && (
        <div className="fixed inset-x-3 bottom-3 z-40 md:hidden print:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white/95 px-3.5 py-2.5 text-left shadow-xl backdrop-blur-md transition active:translate-y-0.5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative h-10 w-10 shrink-0">
                <img
                  src={coachAvatarUrl}
                  alt={coachName}
                  className="h-full w-full rounded-xl border-2 border-sky-400 object-cover object-top"
                />
                {liveSession && (
                  <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 animate-pulse" />
                )}
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-blue-600 uppercase">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>{liveSession ? `${coachName} is Live` : coachName}</span>
                </span>
                <p className="truncate text-xs font-bold text-slate-700">
                  {mobileBarSubtext}
                </p>
              </div>
            </div>

            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <ChevronUp className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* MOBILE BACKDROP WHEN DRAWER IS OPEN */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[2px] md:hidden print:hidden"
        />
      )}

      {/* SINGLE MOUNTED SIDEBAR / MOBILE SLIDE-UP DRAWER */}
      <aside
        className={`fixed inset-x-2.5 bottom-2.5 z-50 flex max-h-[82dvh] flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-slate-50 shadow-2xl transition-all duration-300 ease-out md:static md:inset-auto md:z-auto md:h-full md:max-h-none md:w-[360px] md:shrink-0 md:translate-y-0 md:opacity-100 md:pointer-events-auto md:shadow-sm lg:w-[400px] print:hidden ${
          mobileOpen
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "translate-y-[120%] opacity-0 pointer-events-none"
        }`}
      >
        {/* Mobile Drawer Drag Bar & Close Button */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-2 md:hidden">
          <span className="text-[11px] font-black tracking-wider text-slate-500 uppercase">
            {liveSession ? `${coachName} • Live Session` : `${coachName} • Coach`}
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
            aria-label="Minimize coach drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content on Mobile, Flex-1 Full Height on Desktop */}
        <div className="min-h-0 flex-1 overflow-y-auto md:overflow-hidden">
          {liveSession ? (
            <LiveKitRoom
              serverUrl={liveSession.wsUrl}
              token={liveSession.token}
              connect={true}
              audio={false}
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
              onPracticeAgain={() => void handlePracticeAgain()}
              onRechargeAndStart={() => void handleRechargeAndStart()}
            />
          )}
        </div>
      </aside>
    </>
  );
}