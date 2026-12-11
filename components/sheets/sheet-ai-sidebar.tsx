// components/sheets/sheet-ai-sidebar.tsx
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  TrackToggle,
  useDataChannel,
  useLocalParticipant,
  useVoiceAssistant,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import {
  Headphones,
  Loader2,
  PhoneOff,
  Timer,
  Sparkles,
  Volume2,
  CheckCircle2,
  Zap,
  Lock,
  Check,
  ArrowRight,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { useSprite } from "@/context/sprite-context";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import { toLanguageCode } from "@/lib/languages";
import { playSfx } from "@/lib/sfx";
import { useSheet } from "@/context/sheet-context";

const MAX_SECONDS = 600;

function ConnectedOneOnOneStage({
  coachName,
  coachAvatarUrl,
  remainingOnJoin,
  onDisconnect,
}: {
  coachName: string;
  coachAvatarUrl: string;
  remainingOnJoin: number;
  onDisconnect: (elapsedSec: number) => void;
}) {
  const {
    pendingCommand,
    reviewSteps,
    currentReviewStepIdx,
    activeReviewStep,
    acknowledgeAndAdvanceStep,
    focusQuestionFromAgent,
    speakText,
    isCompleted,
  } = useSheet();

  const { state: agentState } = useVoiceAssistant();
  const { localParticipant } = useLocalParticipant();

  const [secondsLeft, setSecondsLeft] = useState(remainingOnJoin);
  const [practicePicked, setPracticePicked] = useState<string | null>(null);

  const startedAtRef = useRef(Date.now());
  const endedRef = useRef(false);
  const lastSentCmdIdRef = useRef<number | null>(null);
  const announcedStepIdRef = useRef<string | null>(null);

  const sendToAgent = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!localParticipant) return;
      try {
        const bytes = new TextEncoder().encode(JSON.stringify(payload));
        await localParticipant.publishData(bytes, {
          reliable: true,
          topic: "spoon-sheet-cmd",
        });
      } catch (e) {
        console.warn("[sheet-ai-sidebar] publishData error:", e);
      }
    },
    [localParticipant],
  );

  // Auto-focus current step on the left worksheet & have Vox speak the step's cue
  useEffect(() => {
    setPracticePicked(null);
    if (!activeReviewStep) return;
    focusQuestionFromAgent(activeReviewStep.questionId);

    if (
      localParticipant &&
      announcedStepIdRef.current !== activeReviewStep.id
    ) {
      announcedStepIdRef.current = activeReviewStep.id;
      const t = setTimeout(() => {
        void sendToAgent({
          action: "SPEAK_STEP",
          questionId: activeReviewStep.questionId,
          coachSpeech: activeReviewStep.coachSpeech,
        });
      }, 450);
      return () => clearTimeout(t);
    }
  }, [
    activeReviewStep,
    localParticipant,
    focusQuestionFromAgent,
    sendToAgent,
  ]);

  useEffect(() => {
    if (!pendingCommand || pendingCommand.id === lastSentCmdIdRef.current) {
      return;
    }
    lastSentCmdIdRef.current = pendingCommand.id;
    void sendToAgent(pendingCommand.payload);
  }, [pendingCommand, sendToAgent]);

  const finishCall = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );
    onDisconnect(elapsed);
  }, [onDisconnect]);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          finishCall();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [finishCall]);

  // Also allow voice match to auto-acknowledge the active step if the user chooses to speak!
  useDataChannel("spoon-meta", (msg) => {
    try {
      const payload = JSON.parse(new TextDecoder().decode(msg.payload));
      if (
        (payload.type === "USER_TRANSCRIPT_STREAM" ||
          payload.type === "TURN_META") &&
        activeReviewStep
      ) {
        const spoken = String(
          payload.text || payload.originalText || "",
        ).toLowerCase();
        const targetAns = activeReviewStep.correctAnswer.toLowerCase();
        if (spoken && targetAns && spoken.includes(targetAns)) {
          void acknowledgeAndAdvanceStep();
        }
      } else if (payload.type === "SHEET_TIME_UP") {
        finishCall();
      }
    } catch {}
  });

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const totalSteps = Math.max(1, reviewSteps.length);
  const stepNum = Math.min(totalSteps, currentReviewStepIdx + 1);

  return (
    <div className="flex h-full flex-col justify-between p-4">
      <RoomAudioRenderer />

      {/* 1. TOP STEP PROGRESS + TIMER BAR */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-black tracking-wider text-indigo-800 uppercase">
          <Sparkles className="h-3 w-3 text-indigo-600" />
          {activeReviewStep
            ? `Step ${stepNum} of ${totalSteps}`
            : "Review Complete"}
        </span>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-black text-slate-700 shadow-2xs">
          <Timer className="h-3.5 w-3.5 text-blue-600" />
          <span>
            {mins}:{secs}
          </span>
        </div>
      </div>

      {/* 2. CENTER 1-ON-1 SPRITE COACH STAGE (Vox Portrait + Concise Ending Card) */}
      <div className="my-auto flex flex-col items-center py-3 text-center">
        {/* Animated Sprite Coach Portrait */}
        <div className="relative mb-3">
          <div
            className={`h-20 w-20 overflow-hidden rounded-[1.5rem] border-2 border-b-[5px] bg-white shadow-lg transition-all ${
              agentState === "speaking"
                ? "scale-105 border-blue-500 ring-4 ring-sky-400/25"
                : "border-sky-400 border-b-blue-700"
            }`}
          >
            <img
              src={coachAvatarUrl}
              alt={coachName}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-b-2 border-blue-900 bg-sky-400 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-slate-950 uppercase shadow-xs">
            {agentState === "speaking" ? `${coachName} Speaking` : coachName}
          </span>
        </div>

        {activeReviewStep ? (
          /* Active Coaching Card from Vox */
          <div className="mt-2 w-full rounded-2xl border-2 border-b-4 border-slate-200 bg-white p-4 text-left shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${
                  activeReviewStep.stepType === "MISTAKE_ENDING"
                    ? "bg-amber-100 text-amber-900"
                    : "bg-sky-100 text-blue-800"
                }`}
              >
                {activeReviewStep.stepType === "MISTAKE_ENDING" ? (
                  <>
                    <Wrench className="h-3 w-3" />
                    Fix #{activeReviewStep.number} Ending
                  </>
                ) : (
                  <>
                    <Zap className="h-3 w-3" />
                    {activeReviewStep.verbLabel}
                  </>
                )}
              </span>

              <button
                type="button"
                onClick={() => speakText(activeReviewStep.fullSentence)}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-[10px] font-black text-blue-600 hover:bg-sky-100"
              >
                <Volume2 className="h-3 w-3" />
                <span>Hear French</span>
              </button>
            </div>

            {activeReviewStep.stepType === "MISTAKE_ENDING" && (
              <p className="mt-2 text-xs font-bold text-rose-600">
                You typed:{" "}
                <span className="line-through">
                  &ldquo;{activeReviewStep.userTyped}&rdquo;
                </span>
              </p>
            )}

            <p className="mt-1.5 text-base font-black text-slate-900">
              &ldquo;{activeReviewStep.fullSentence}&rdquo;
            </p>
            <p className="text-xs font-medium italic text-slate-400">
              {activeReviewStep.translation}
            </p>

            {/* Concise Ending Memory Rule */}
            <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-2.5 text-xs font-bold leading-snug text-indigo-950">
              💡 {activeReviewStep.endingTip}
            </div>
          </div>
        ) : (
          /* All Steps Finished Card */
          <div className="mt-2 w-full rounded-2xl border-2 border-b-4 border-emerald-300 bg-emerald-50/80 p-5 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h4 className="mt-2 text-base font-black text-emerald-950">
              Sheet Review Complete! 🎉
            </h4>
            <p className="mt-1 text-xs font-semibold text-emerald-800">
              Every verb ending on your sheet is locked in and marked{" "}
              <strong>Completed</strong>!
            </p>
          </div>
        )}
      </div>

      {/* 3. BOTTOM USER INTERACTION DOCK (Tap-to-Acknowledge or Tap-Option — Works even in noisy rooms!) */}
      <div className="space-y-2.5 border-t border-slate-200 pt-3">
        {activeReviewStep ? (
          activeReviewStep.stepType === "MISTAKE_ENDING" ? (
            <button
              type="button"
              onClick={() => void acknowledgeAndAdvanceStep()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-3.5 text-xs sm:text-sm font-black text-white shadow-md transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
            >
              <Check className="h-4 w-4 stroke-[3]" />
              <span>
                Got It — Fix #{activeReviewStep.number} to &ldquo;
                {activeReviewStep.correctAnswer}&rdquo;
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            /* Practice Verb Step: 2-Option Tap OR Speak */
            <div className="space-y-1.5">
              <p className="text-center text-[11px] font-extrabold text-slate-500 uppercase">
                Tap the right form (or say it out loud):
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  activeReviewStep.correctAnswer,
                  activeReviewStep.distractorOption,
                ].map((opt, idx) => {
                  const isCorrect =
                    opt.toLowerCase() ===
                    activeReviewStep.correctAnswer.toLowerCase();
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setPracticePicked(opt);
                        if (isCorrect) {
                          speakText(activeReviewStep.fullSentence);
                          void acknowledgeAndAdvanceStep();
                        } else {
                          playSfx("wrong");
                          toast.info(
                            `Try "${activeReviewStep.correctAnswer}" for this subject!`,
                          );
                        }
                      }}
                      className={`rounded-xl border-2 border-b-4 py-2.5 text-xs sm:text-sm font-black transition active:translate-y-0.5 active:border-b-2 ${
                        practicePicked === opt && !isCorrect
                          ? "border-rose-300 bg-rose-50 text-rose-700"
                          : idx === 0
                            ? "border-sky-400 border-b-blue-700 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                            : "border-indigo-400 border-b-indigo-800 bg-gradient-to-b from-indigo-500 to-purple-600 text-white"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )
        ) : null}

        {/* Optional Mic Toggle + End Call Row */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <TrackToggle
            source={Track.Source.Microphone}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-600 transition hover:bg-slate-100"
          >
            <span>Optional Mic</span>
          </TrackToggle>

          <button
            type="button"
            onClick={finishCall}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-black text-rose-700 transition hover:bg-rose-100"
          >
            <PhoneOff size={13} />
            <span>{isCompleted ? "Done" : "Close"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function SheetAiSidebar() {
  const {
    sheet,
    initialVoiceSecondsUsed,
    isAnalyzingSheet,
    analysisFeedLines,
    reviewSteps,
    isAiUnlocked,
    isCompleted,
    checkAnswersAndUnlockAi,
    activeChoiceHint,
    setActiveChoiceHint,
    speakText,
  } = useSheet();

  const { profile, spriteName, avatarSrc } = useSprite();
  const coachName = spriteName || "Vox";
  const coachAvatarUrl =
    avatarSrc || profile?.sprite?.avatarUrl || "/sprite-m.png";

  const [usedSeconds, setUsedSeconds] = useState(initialVoiceSecondsUsed);
  const [isConnecting, setIsConnecting] = useState(false);
  const [liveSession, setLiveSession] = useState<{
    token: string;
    wsUrl: string;
    remainingSeconds: number;
  } | null>(null);

  const remainingTotal = Math.max(0, MAX_SECONDS - usedSeconds);
  const remainingMins = Math.ceil(remainingTotal / 60);

  const mistakesCount = reviewSteps.filter(
    (s) => s.stepType === "MISTAKE_ENDING",
  ).length;

  const handleStart = async () => {
    if (!isAiUnlocked) {
      await checkAnswersAndUnlockAi();
      return;
    }
    if (isConnecting || remainingTotal < 10) return;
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
        throw new Error(data.error || "Could not connect to Sheet Tutor");
      }

      setLiveSession({
        token: data.token,
        wsUrl: data.wsUrl,
        remainingSeconds: data.remainingSeconds,
      });
    } catch (err: any) {
      toast.error(err?.message || "Failed to start voice tutor");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = useCallback(
    async (elapsedSec: number) => {
      setLiveSession(null);
      setUsedSeconds((prev) => Math.min(MAX_SECONDS, prev + elapsedSec));
      try {
        await fetch("/api/livekit/sheets-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sheetId: sheet.id,
            action: "LOG_USAGE",
            elapsedSeconds: elapsedSec,
          }),
        });
      } catch {}
    },
    [sheet.id],
  );

  return (
    <aside className="flex h-full w-full shrink-0 flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-slate-50/90 shadow-sm md:w-[350px] lg:w-[390px] print:hidden">
      {liveSession ? (
        <LiveKitRoom
          serverUrl={liveSession.wsUrl}
          token={liveSession.token}
          connect={true}
          audio={false} /* Starts mic muted so background TV noise never interrupts Vox! User can tap Optional Mic anytime */
          video={false}
          className="flex h-full flex-col"
        >
          <ConnectedOneOnOneStage
            coachName={coachName}
            coachAvatarUrl={coachAvatarUrl}
            remainingOnJoin={liveSession.remainingSeconds}
            onDisconnect={handleDisconnect}
          />
        </LiveKitRoom>
      ) : (
        <div className="flex h-full flex-col justify-between p-5">
          <div className="space-y-4">
            {/* Coach Header */}
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-b-4 border-sky-400 bg-white shadow-sm">
                <img
                  src={coachAvatarUrl}
                  alt={coachName}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-blue-600 uppercase">
                  <Sparkles className="h-3 w-3" />
                  1-on-1 Guided Coach
                </span>
                <h3 className="text-base font-black text-slate-900">
                  {coachName} • Worksheet Review
                </h3>
              </div>
            </div>

            {/* MINI ANALYZING FEED (While scanning answers) */}
            {isAnalyzingSheet ? (
              <div className="space-y-2.5 rounded-2xl border-2 border-indigo-200 bg-white p-4 shadow-xs animate-in fade-in duration-150">
                <div className="flex items-center gap-2 text-xs font-black text-indigo-700">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing Your Worksheet...</span>
                </div>
                <div className="space-y-1.5 pt-1">
                  {analysisFeedLines.map((line, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 text-xs font-bold text-slate-600 animate-in slide-in-from-left-2"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{line}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : isAiUnlocked ? (
              /* PRE-CALL REVIEW AGENDA CARD */
              <div className="space-y-2.5 rounded-2xl border-2 border-emerald-200 bg-white p-4 shadow-2xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 uppercase">
                  <CheckCircle2 className="h-3 w-3" />
                  Analysis Ready • {reviewSteps.length} Guided Steps
                </span>
                <h4 className="text-sm font-black text-slate-900">
                  {mistakesCount > 0
                    ? `${mistakesCount} Ending${mistakesCount > 1 ? "s" : ""} to Fix + 2 Verb Rounds`
                    : "Perfect Score! 2 Quick Verb Rounds"}
                </h4>
                <p className="text-xs font-semibold leading-relaxed text-slate-500">
                  {coachName} will walk you through each step below. You can{" "}
                  <strong>tap to acknowledge</strong> (even in a noisy room!) or
                  speak out loud.
                </p>
              </div>
            ) : (
              /* PHASE 1 INSTRUCTIONS */
              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs font-semibold leading-relaxed text-slate-500">
                1. Study the tables on <strong>Page 1</strong>.<br />
                2. Fill in the 12 blanks on <strong>Page 2</strong>.<br />
                3. Click <strong>Check &amp; Unlock AI</strong> to run the
                sheet analyzer and start your guided review with{" "}
                <strong>{coachName}</strong>!
              </div>
            )}

            {/* Quick 2-Choice Hint Card (if user clicked ? Hint on Page 2) */}
            {activeChoiceHint && !isAnalyzingSheet && (
              <div className="rounded-2xl border-2 border-b-4 border-indigo-300 bg-white p-4 shadow-2xs animate-in zoom-in-95 duration-150">
                <span className="text-[10px] font-black tracking-wider text-indigo-600 uppercase">
                  {activeChoiceHint.emoji} Quick 2-Choice Hint (#
                  {activeChoiceHint.number})
                </span>
                <p className="mt-1 text-xs font-bold text-slate-700">
                  {activeChoiceHint.promptCue}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {activeChoiceHint.options.map((opt, idx) => {
                    const picked = activeChoiceHint.pickedOption;
                    const isRight =
                      opt.trim().toLowerCase() ===
                      activeChoiceHint.correctAnswer.trim().toLowerCase();
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          playSfx(isRight ? "correct" : "wrong");
                          setActiveChoiceHint({
                            ...activeChoiceHint,
                            pickedOption: opt,
                          });
                          speakText(
                            activeChoiceHint.fullAnswerSentence ||
                              activeChoiceHint.correctAnswer,
                          );
                        }}
                        className={`rounded-xl border-2 border-b-4 py-2 text-xs font-black transition ${
                          picked
                            ? isRight
                              ? "border-emerald-700 bg-emerald-500 text-white"
                              : "border-slate-200 bg-slate-100 text-slate-400"
                            : idx === 0
                              ? "border-amber-500 bg-amber-300 text-slate-950"
                              : "border-indigo-700 bg-indigo-600 text-white"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Launch Button */}
          <div className="space-y-2 border-t border-slate-200 pt-4">
            {isAiUnlocked ? (
              <button
                type="button"
                onClick={() => void handleStart()}
                disabled={isConnecting || isAnalyzingSheet || remainingTotal < 10}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-3.5 text-xs sm:text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Connecting {coachName}...</span>
                  </>
                ) : (
                  <>
                    <Headphones className="h-4 w-4" />
                    <span>
                      Start 1-on-1 Review with {coachName} ({remainingMins}m)
                    </span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={isAnalyzingSheet}
                onClick={() => void checkAnswersAndUnlockAi()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-300 bg-slate-100 px-4 py-3.5 text-xs font-black text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Check Answers First to Unlock AI</span>
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}