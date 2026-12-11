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

/**
 * LiveKit Voice Bridge (Only mounts when Live Voice is active during the 10m budget).
 * If the 10m timer expires, this unmounts cleanly while the Guided Review Stage below stays 100% playable!
 */
function LiveVoiceBridge({
  coachName,
  remainingOnJoin,
  onDisconnect,
}: {
  coachName: string;
  remainingOnJoin: number;
  onDisconnect: (elapsedSec: number) => void;
}) {
  const {
    pendingCommand,
    activeReviewStep,
    acknowledgeAndAdvanceStep,
  } = useSheet();

  const { state: agentState } = useVoiceAssistant();
  const { localParticipant } = useLocalParticipant();

  const [secondsLeft, setSecondsLeft] = useState(remainingOnJoin);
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
      } catch {}
    },
    [localParticipant],
  );

  useEffect(() => {
    if (
      !activeReviewStep ||
      !localParticipant ||
      announcedStepIdRef.current === activeReviewStep.id
    ) {
      return;
    }
    announcedStepIdRef.current = activeReviewStep.id;
    const t = setTimeout(() => {
      void sendToAgent({
        action: "SPEAK_STEP",
        questionId: activeReviewStep.questionId,
        coachSpeech: activeReviewStep.coachSpeech,
      });
    }, 450);
    return () => clearTimeout(t);
  }, [activeReviewStep, localParticipant, sendToAgent]);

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
          toast.info(
            "10-minute voice limit reached — finish your remaining steps in Tap Mode!",
          );
          finishCall();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [finishCall]);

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

  return (
    <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50/90 px-3 py-2 text-xs">
      <RoomAudioRenderer />
      <div className="flex items-center gap-2">
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            agentState === "speaking"
              ? "animate-pulse bg-blue-600"
              : "animate-ping bg-emerald-500"
          }`}
        />
        <span className="font-black text-blue-900">
          {agentState === "speaking"
            ? `${coachName} Speaking...`
            : `${coachName} Live (${mins}:${secs})`}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <TrackToggle
          source={Track.Source.Microphone}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-black text-slate-700 hover:bg-slate-100"
        >
          <span>Mic</span>
        </TrackToggle>
        <button
          type="button"
          onClick={finishCall}
          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-black text-white hover:bg-rose-500"
        >
          <PhoneOff size={11} />
          <span>Mute AI</span>
        </button>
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
    currentReviewStepIdx,
    activeReviewStep,
    acknowledgeAndAdvanceStep,
    focusQuestionFromAgent,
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
  const [practicePicked, setPracticePicked] = useState<string | null>(null);
  const [liveSession, setLiveSession] = useState<{
    token: string;
    wsUrl: string;
    remainingSeconds: number;
  } | null>(null);

  const remainingTotal = Math.max(0, MAX_SECONDS - usedSeconds);
  const remainingMins = Math.ceil(remainingTotal / 60);

  // Auto-focus the active step's question on the left worksheet whenever the step changes!
  useEffect(() => {
    setPracticePicked(null);
    if (isAiUnlocked && activeReviewStep) {
      focusQuestionFromAgent(activeReviewStep.questionId);
    }
  }, [isAiUnlocked, activeReviewStep, focusQuestionFromAgent]);

  const handleStartVoice = async () => {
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

  const totalSteps = Math.max(1, reviewSteps.length);
  const stepNum = Math.min(totalSteps, currentReviewStepIdx + 1);

  return (
    <aside className="flex h-full w-full shrink-0 flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-slate-50/90 p-4 shadow-sm md:w-[350px] lg:w-[390px] print:hidden">
      {/* 1. TOP HEADER + OPTIONAL LIVEKIT VOICE BRIDGE */}
      <div>
        <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border-2 border-b-[3px] border-sky-400 bg-white shadow-2xs">
              <img
                src={coachAvatarUrl}
                alt={coachName}
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div>
              <span className="block text-[10px] font-black tracking-wider text-blue-600 uppercase">
                1-on-1 Guided Coach
              </span>
              <h3 className="text-sm font-black text-slate-900">
                {coachName} • Worksheet Review
              </h3>
            </div>
          </div>

          {isAiUnlocked && (
            <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[10px] font-black text-indigo-800 uppercase">
              {activeReviewStep
                ? `Step ${stepNum}/${totalSteps}`
                : "Done ✓"}
            </span>
          )}
        </div>

        {/* LiveKit Audio Stream (Only active while connected & within 10m budget) */}
        {liveSession ? (
          <LiveKitRoom
            serverUrl={liveSession.wsUrl}
            token={liveSession.token}
            connect={true}
            audio={false}
            video={false}
          >
            <LiveVoiceBridge
              coachName={coachName}
              remainingOnJoin={liveSession.remainingSeconds}
              onDisconnect={handleDisconnect}
            />
          </LiveKitRoom>
        ) : isAiUnlocked && activeReviewStep && remainingTotal >= 10 ? (
          <button
            type="button"
            onClick={() => void handleStartVoice()}
            disabled={isConnecting}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-black text-blue-700 transition hover:bg-sky-100"
          >
            {isConnecting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Headphones className="h-3.5 w-3.5" />
            )}
            <span>
              {isConnecting
                ? `Connecting ${coachName} Voice...`
                : `Turn On Live Voice with ${coachName} (${remainingMins}m left)`}
            </span>
          </button>
        ) : isAiUnlocked && remainingTotal < 10 ? (
          <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-center text-[11px] font-bold text-amber-800">
            10m Live Voice Used • Finishing in Tap Mode
          </div>
        ) : null}
      </div>

      {/* 2. MIDDLE STAGE: ANALYZING FEED -> OR ACTIVE GUIDED STEP CARD -> OR PHASE 1 */}
      <div className="my-auto overflow-y-auto py-1">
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
          activeReviewStep ? (
            /* ALWAYS VISIBLE GUIDED STEP CARD (Works with OR without Live Voice!) */
            <div className="rounded-2xl border-2 border-b-4 border-slate-200 bg-white p-4 text-left shadow-xs">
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

              <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-2.5 text-xs font-bold leading-snug text-indigo-950">
                💡 {activeReviewStep.endingTip}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-b-4 border-emerald-300 bg-emerald-50/80 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h4 className="mt-2 text-base font-black text-emerald-950">
                Sheet Review Complete! 🎉
              </h4>
              <p className="mt-1 text-xs font-semibold text-emerald-800">
                Every verb ending on your sheet is green and marked{" "}
                <strong>Completed</strong>!
              </p>
            </div>
          )
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs font-semibold leading-relaxed text-slate-500">
              1. Study the tables on <strong>Page 1</strong>.<br />
              2. Fill in the 12 blanks on <strong>Page 2</strong>.<br />
              3. Click <strong>Check &amp; Unlock AI</strong> to run the sheet
              analyzer and review your endings with <strong>{coachName}</strong>!
            </div>

            {activeChoiceHint && (
              <div className="rounded-2xl border-2 border-b-4 border-indigo-300 bg-white p-4 shadow-2xs">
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
        )}
      </div>

      {/* 3. BOTTOM USER INTERACTION DOCK (Always works — even at 0m voice!) */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        {!isAiUnlocked ? (
          <button
            type="button"
            disabled={isAnalyzingSheet}
            onClick={() => void checkAnswersAndUnlockAi()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-300 bg-slate-100 px-4 py-3.5 text-xs font-black text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Check Answers First to Unlock AI</span>
          </button>
        ) : activeReviewStep ? (
          activeReviewStep.stepType === "MISTAKE_ENDING" ? (
            <button
              type="button"
              onClick={() => {
                speakText(activeReviewStep.fullSentence);
                void acknowledgeAndAdvanceStep();
              }}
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
            <div className="space-y-1.5">
              <p className="text-center text-[11px] font-extrabold text-slate-500 uppercase">
                Tap the matching verb to lock it in:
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
      </div>
    </aside>
  );
}