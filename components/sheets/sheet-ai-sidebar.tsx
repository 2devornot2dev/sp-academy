// components/sheets/sheet-ai-sidebar.tsx
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LiveKitRoom } from "@livekit/components-react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronUp,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useSprite } from "@/context/sprite-context";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import { toLanguageCode } from "@/lib/languages";
import {
  useSheet,
  useSheetHeardRows,
  type ActiveSlideTab,
} from "@/context/sheet-context";
import { SidebarConnectedStage } from "./ai-sidebar/sidebar-connected-stage";
import { SidebarIdlePanel } from "./ai-sidebar/sidebar-idle-panel";

export function SheetAiSidebar() {
  const {
    sheet,
    tables,
    rowScores,
    activeTab,
    setActiveTab,
    voiceGender,
    setVoiceGender,
    isFromHub,
    questions,
    answeredCount,
    isTouch1Only,
    isTouch2Only,
    isAiSessionLive,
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

  const wasAlreadyUnlockedOnMountRef = useRef(isAiUnlocked);
  const autoStartedRef = useRef(false);
  const isPartialTouch = isTouch1Only || isTouch2Only;
  const isDoneWithAiHelper = isAiTimeExhausted || isAiReviewFinished;
  const backHref = isFromHub ? "/learning-hub" : "/sheets";

  // Synced Page 1 "heard all words" state
  const heardRows = useSheetHeardRows(sheet.id);
  const scopedPage1Tables = isTouch1Only
    ? [tables[0]].filter(Boolean)
    : isTouch2Only
      ? [tables[Math.min(1, Math.max(0, tables.length - 1))]].filter(Boolean)
      : tables;
  const scopedPage1Rows = scopedPage1Tables.flatMap((t) => t.rows || []);
  const allPage1Heard =
    scopedPage1Rows.length > 0 &&
    scopedPage1Rows.every((r) =>
      Boolean(heardRows[r.id] || typeof rowScores[r.id] === "number"),
    );
  const showNextDrillsCta = activeTab === "PAGE_1" && allPage1Heard;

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

  const handleMobileTab = useCallback(
    (next: ActiveSlideTab) => {
      setActiveTab(next);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [setActiveTab],
  );

  const s1Total =
    questions.filter((q) => (q.tableId || "t1") === "t1").length || 6;
  const s2Total = questions.filter((q) => q.tableId === "t2").length || 6;
  const touchProgress = isTouch1Only
    ? `${singularsAnsweredCount}/${s1Total}`
    : `${pluralsAnsweredCount}/${s2Total}`;
  const isOnDrills = activeTab === "PAGE_2";

  const mobileBarSubtext = liveSession
    ? "Live voice • Tap for controls"
    : isOnDrills && activeChoiceHint
      ? `Hint ready (#${activeChoiceHint.number})`
      : activeTab === "PAGE_1"
        ? "Coach & audio help"
        : isOnDrills
          ? `Drills • ${answeredCount}/${questions.length}`
          : isDoneWithAiHelper
            ? "AI Review Complete • Replay"
            : isAiUnlocked
              ? "Tap for 1-on-1 AI Review"
              : "Coach & progress";

  return (
    <>
      {/* UNIFIED MOBILE STICKY BOTTOM DOCK (Hidden on md+ or while drawer is open) */}
      {!mobileOpen && (
        <nav
          aria-label="Sheet navigation and coach"
          className="fixed inset-x-2.5 bottom-2.5 z-40 md:hidden print:hidden"
        >
          <div className="rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white/95 p-1.5 shadow-xl backdrop-blur-md">
            {isPartialTouch ? (
              /* PART 1 & PART 2: Single row */
              <div className="flex items-center gap-1.5">
                <Link
                  href={backHref}
                  aria-label={
                    isFromHub
                      ? "Back to Learning Hub"
                      : "Back to All Spoon Sheets"
                  }
                  className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Link>

                {/* Tables / Drills switch — lights up as Drills → when all words heard */}
                <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleMobileTab("PAGE_1")}
                    className={`h-9 rounded-[10px] px-1.5 text-center text-[11px] font-black whitespace-nowrap transition ${
                      activeTab === "PAGE_1"
                        ? showNextDrillsCta
                          ? "bg-white text-blue-600 shadow-2xs"
                          : "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                        : "text-slate-600 hover:bg-white/70"
                    }`}
                  >
                    <span className="hidden min-[380px]:inline">1. </span>Tables
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMobileTab("PAGE_2")}
                    className={`inline-flex h-9 items-center justify-center gap-1 rounded-[10px] px-1.5 text-center text-[11px] font-black whitespace-nowrap transition ${
                      activeTab === "PAGE_2"
                        ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                        : showNextDrillsCta
                          ? "border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 text-white shadow-sm animate-pulse"
                          : "text-slate-600 hover:bg-white/70"
                    }`}
                  >
                    {showNextDrillsCta ? (
                      <>
                        <span>Drills</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      </>
                    ) : (
                      <>
                        <span className="hidden min-[380px]:inline">2. </span>
                        <span>Drills</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Single-tap Male/Female voice toggle */}
                <button
                  type="button"
                  onClick={() =>
                    setVoiceGender(voiceGender === "male" ? "female" : "male")
                  }
                  aria-label={`Switch audio voice (currently ${voiceGender})`}
                  title={`Voice: ${voiceGender === "male" ? "Male" : "Female"}`}
                  className={`inline-flex h-10 w-8 shrink-0 items-center justify-center rounded-xl border text-sm font-black transition active:scale-95 ${
                    voiceGender === "male"
                      ? "border-blue-200 bg-blue-50 text-blue-600"
                      : "border-pink-200 bg-pink-50 text-pink-600"
                  }`}
                >
                  {voiceGender === "male" ? "♂" : "♀"}
                </button>

                {/* Compact VOX coach pill (only shows 0/6 progress once on Drills) */}
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label={`Open ${coachName} coach`}
                  className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-1.5 transition hover:bg-slate-100 active:scale-95"
                >
                  <div className="relative h-7 w-7 shrink-0">
                    <img
                      src={coachAvatarUrl}
                      alt={coachName}
                      className="h-full w-full rounded-lg border border-sky-400 object-cover object-top"
                    />
                    {isOnDrills && activeChoiceHint && (
                      <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-white bg-amber-400 animate-pulse" />
                    )}
                  </div>
                  {isOnDrills ? (
                    <div className="flex flex-col items-start leading-none">
                      <span className="text-[9px] font-black tracking-wider text-blue-600 uppercase">
                        {coachName}
                      </span>
                      <span className="mt-0.5 text-[10px] font-extrabold text-slate-600">
                        {activeChoiceHint ? "Hint" : touchProgress}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[10px] font-black tracking-wider text-blue-600 uppercase">
                      {coachName}
                    </span>
                  )}
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              </div>
            ) : (
              /* FULL SHEET (Part 3 / Complete): Compact 4-tab strip + utility/VOX strip */
              <div className="flex flex-col gap-1.5">
                <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleMobileTab("PAGE_1")}
                    className={`rounded-[10px] py-1.5 text-center text-[11px] font-black whitespace-nowrap transition ${
                      activeTab === "PAGE_1"
                        ? showNextDrillsCta
                          ? "bg-white text-blue-600 shadow-2xs"
                          : "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    Tables
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMobileTab("PAGE_2")}
                    className={`inline-flex items-center justify-center gap-0.5 rounded-[10px] py-1.5 text-center text-[11px] font-black whitespace-nowrap transition ${
                      activeTab === "PAGE_2"
                        ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                        : showNextDrillsCta
                          ? "border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 text-white animate-pulse"
                          : "text-slate-600"
                    }`}
                  >
                    <span>Drills</span>
                    {showNextDrillsCta && (
                      <ArrowRight className="h-3 w-3 shrink-0" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMobileTab("WHITEBOARD")}
                    className={`inline-flex items-center justify-center gap-1 rounded-[10px] py-1.5 text-[11px] font-black whitespace-nowrap transition ${
                      activeTab === "WHITEBOARD"
                        ? "border-b-2 border-indigo-900 bg-gradient-to-b from-indigo-500 to-purple-600 text-white"
                        : "text-indigo-700"
                    }`}
                  >
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span>AI</span>
                    {isAiSessionLive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMobileTab("SUBMIT")}
                    className={`inline-flex items-center justify-center gap-1 rounded-[10px] py-1.5 text-[11px] font-black whitespace-nowrap transition ${
                      activeTab === "SUBMIT"
                        ? "border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950"
                        : "text-emerald-700"
                    }`}
                  >
                    <Camera className="h-3 w-3 shrink-0" />
                    <span>Photo</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Link
                    href={backHref}
                    aria-label={
                      isFromHub
                        ? "Back to Learning Hub"
                        : "Back to All Spoon Sheets"
                    }
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Link>

                  <button
                    type="button"
                    onClick={() =>
                      setVoiceGender(voiceGender === "male" ? "female" : "male")
                    }
                    aria-label={`Switch audio voice (currently ${voiceGender})`}
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-black transition active:scale-95 ${
                      voiceGender === "male"
                        ? "border-blue-200 bg-blue-50 text-blue-600"
                        : "border-pink-200 bg-pink-50 text-pink-600"
                    }`}
                  >
                    {voiceGender === "male" ? "♂" : "♀"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2 text-left transition hover:bg-slate-100 active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="relative h-6 w-6 shrink-0">
                        <img
                          src={coachAvatarUrl}
                          alt={coachName}
                          className="h-full w-full rounded-md border border-sky-400 object-cover object-top"
                        />
                        {liveSession && (
                          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-white bg-emerald-500 animate-pulse" />
                        )}
                      </div>
                      <p className="truncate text-[11px] font-bold text-slate-700">
                        <span className="mr-1 font-black text-blue-600 uppercase">
                          {liveSession ? `${coachName} Live` : coachName}
                        </span>
                        · {mobileBarSubtext}
                      </p>
                    </div>
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </nav>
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