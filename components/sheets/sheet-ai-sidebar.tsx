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
  XCircle,
  Zap,
  Lock,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { FoundationFreestyleChatBubble } from "@/components/foundation/foundation-freestye-chat-bubble";
import { useSprite } from "@/context/sprite-context";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import { toLanguageCode } from "@/lib/languages";
import { playSfx } from "@/lib/sfx";
import { useSheet } from "@/context/sheet-context";

const MAX_SECONDS = 600;

interface CoachCardData {
  id: number;
  targetPhrase: string;
  pronunciationTip?: string;
  meaning?: string;
  emoji: string;
}

function ConnectedSidebarInner({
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
    activeChoiceHint,
    setActiveChoiceHint,
    highlightRowFromAgent,
    focusQuestionFromAgent,
    speakText,
  } = useSheet();

  const { state: agentState } = useVoiceAssistant();
  const { localParticipant } = useLocalParticipant();

  const [secondsLeft, setSecondsLeft] = useState(remainingOnJoin);
  const [coachCard, setCoachCard] = useState<CoachCardData | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [streamingUserTurn, setStreamingUserTurn] = useState<{
    text: string;
    isFinal: boolean;
  } | null>(null);

  const startedAtRef = useRef(Date.now());
  const endedRef = useRef(false);
  const lastSentCmdIdRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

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

  useDataChannel("spoon-meta", (msg) => {
    try {
      const payload = JSON.parse(new TextDecoder().decode(msg.payload));

      if (payload.type === "USER_TRANSCRIPT_STREAM" && payload.text) {
        setStreamingUserTurn({
          text: String(payload.text).trim(),
          isFinal: Boolean(payload.isFinal),
        });
        return;
      }

      if (payload.type === "AGENT_TURN" && payload.text) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + Math.random(),
            role: "assistant",
            text: payload.text,
            translation:
              payload.translation ||
              payload.nativeText ||
              payload.englishTranslation ||
              null,
          },
        ]);
        return;
      }

      if (payload.type === "TURN_META" && payload.originalText) {
        setStreamingUserTurn(null);
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + Math.random(),
            role: "user",
            text: payload.originalText,
            isAnalyzingPronunciation: false,
          },
        ]);
        return;
      }

      if (payload.type === "SHEET_HIGHLIGHT_ROW" && payload.rowId) {
        highlightRowFromAgent(payload.rowId);
      } else if (
        payload.type === "SHEET_FOCUS_QUESTION" &&
        payload.questionId
      ) {
        focusQuestionFromAgent(payload.questionId);
      } else if (
        payload.type === "SHEET_TWO_CHOICE_HINT" &&
        Array.isArray(payload.options)
      ) {
        playSfx("tap");
        focusQuestionFromAgent(payload.questionId);
        setActiveChoiceHint({
          questionId: payload.questionId,
          number: payload.number,
          sectionTitle: payload.sectionTitle,
          promptCue: payload.promptCue || "Which one fits best?",
          options: [payload.options[0], payload.options[1]],
          correctAnswer: payload.correctAnswer,
          fullAnswerSentence: payload.fullAnswerSentence,
          emoji: payload.emoji || "⚡",
          pickedOption: null,
        });
      } else if (payload.type === "SHEET_COACH_CARD" && payload.targetPhrase) {
        setCoachCard({
          id: Date.now(),
          targetPhrase: payload.targetPhrase,
          pronunciationTip: payload.pronunciationTip,
          meaning: payload.meaning,
          emoji: payload.emoji || "🗣️",
        });
      } else if (payload.type === "SHEET_TIME_WARNING") {
        toast.info("1 minute left on this worksheet tutor session!");
      } else if (payload.type === "SHEET_TIME_UP") {
        toast.success("10-minute sheet tutor session complete!");
        finishCall();
      }
    } catch {}
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingUserTurn, agentState, activeChoiceHint, coachCard]);

  const handlePickOption = (opt: string) => {
    if (!activeChoiceHint || activeChoiceHint.pickedOption) return;
    const isCorrect =
      opt.trim().toLowerCase() ===
      activeChoiceHint.correctAnswer.trim().toLowerCase();

    playSfx(isCorrect ? "correct" : "wrong");
    setActiveChoiceHint({ ...activeChoiceHint, pickedOption: opt });

    void sendToAgent({
      action: "HINT_CHOICE_PICKED",
      questionId: activeChoiceHint.questionId,
      chosen: opt,
      isCorrect,
      correctAnswer: activeChoiceHint.correctAnswer,
      fullAnswerSentence: activeChoiceHint.fullAnswerSentence || "",
    });
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="flex h-full flex-col justify-between gap-2.5 p-3">
      <RoomAudioRenderer />

      {/* 1. COMPACT TOP HEADER STRIP (Matches FoundationChat) */}
      <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-2xs ring-1 ring-slate-200/80">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border-2 border-b-[3px] border-sky-400 bg-slate-900">
            <img
              src={coachAvatarUrl}
              alt={coachName}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-black tracking-wider text-blue-600 uppercase">
              {coachName} • Study Buddy
            </span>
            <h3 className="truncate text-xs font-black text-slate-900 sm:text-sm">
              Live Worksheet Review
            </h3>
          </div>
        </div>

        <div
          className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-black shadow-2xs ${
            secondsLeft <= 60
              ? "border-amber-300 bg-amber-50 text-amber-800"
              : "border-slate-200 bg-slate-50 text-slate-800"
          }`}
        >
          <Timer size={12} className="text-blue-600" />
          <span>
            {mins}:{secs}
          </span>
        </div>
      </div>

      {/* 2. EXPANSIVE CHAT STREAM WITH FoundationFreestyleChatBubble + DOCKED CARDS */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-2 border-slate-200/80 bg-slate-50/60 shadow-inner">
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="space-y-3">
            {messages.length === 0 && !streamingUserTurn && (
              <div className="flex min-h-[120px] flex-col items-center justify-center text-center">
                <p className="text-xs font-bold text-slate-400">
                  {agentState === "connecting"
                    ? `Connecting voice review with ${coachName}...`
                    : `${coachName} is listening! Ask about any question on the sheet.`}
                </p>
              </div>
            )}

            {messages.map((message) => (
              <FoundationFreestyleChatBubble
                key={message.id}
                message={message}
                aiAvatarUrl={coachAvatarUrl}
                ttsStatus="idle"
              />
            ))}

            {streamingUserTurn && (
              <FoundationFreestyleChatBubble
                key="streaming-user-turn"
                message={{
                  id: "streaming-user-turn",
                  role: "user",
                  text: streamingUserTurn.text,
                  isAnalyzingPronunciation: streamingUserTurn.isFinal,
                }}
                aiAvatarUrl={coachAvatarUrl}
                ttsStatus="idle"
              />
            )}

            {agentState === "thinking" && (
              <FoundationFreestyleChatBubble
                message={{ id: "thinking", role: "assistant", text: "" }}
                aiAvatarUrl={coachAvatarUrl}
                ttsStatus="thinking"
              />
            )}

            <div ref={messagesEndRef} className="h-1" />
          </div>
        </div>

        {/* Docked Pronunciation Spotlight Card (Pinned above bottom bar) */}
        {coachCard && (
          <div
            key={coachCard.id}
            className="flex shrink-0 items-center justify-between gap-2 border-t border-sky-200/80 bg-sky-50/95 px-3 py-2 animate-in fade-in duration-150"
          >
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-black tracking-wider text-blue-700 uppercase">
                {coachCard.emoji} Pronunciation Spotlight
              </span>
              <p className="truncate text-xs font-black text-slate-900 sm:text-sm">
                &ldquo;{coachCard.targetPhrase}&rdquo;
              </p>
              {coachCard.pronunciationTip && (
                <p className="truncate text-[11px] font-bold text-blue-800">
                  💡 {coachCard.pronunciationTip}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => speakText(coachCard.targetPhrase)}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-sky-200 bg-white px-2.5 py-1.5 text-[11px] font-black text-blue-600 shadow-2xs hover:bg-sky-100"
            >
              <Volume2 size={12} />
              <span>Hear</span>
            </button>
          </div>
        )}

        {/* Docked 2-Choice Hint Card (Pinned above bottom bar) */}
        {activeChoiceHint && (
          <div className="shrink-0 border-t border-indigo-200/80 bg-white/95 p-3 animate-in slide-in-from-bottom-2 duration-150">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-indigo-700 uppercase">
                <Zap className="h-3 w-3 fill-indigo-600 text-indigo-600" />
                {activeChoiceHint.sectionTitle || "Exercise"} #
                {activeChoiceHint.number || ""}
              </span>
              <span className="text-sm">{activeChoiceHint.emoji}</span>
            </div>

            <p className="mt-1 text-xs font-black text-slate-800">
              {activeChoiceHint.promptCue}
            </p>

            <div className="mt-2 grid grid-cols-2 gap-2">
              {activeChoiceHint.options.map((opt, idx) => {
                const picked = activeChoiceHint.pickedOption;
                const isThisPicked = picked === opt;
                const isRight =
                  opt.trim().toLowerCase() ===
                  activeChoiceHint.correctAnswer.trim().toLowerCase();

                let btnClass =
                  idx === 0
                    ? "border-amber-400 border-b-amber-600 bg-gradient-to-b from-amber-300 to-amber-400 text-slate-950"
                    : "border-indigo-500 border-b-indigo-800 bg-gradient-to-b from-indigo-500 to-purple-600 text-white";

                if (picked) {
                  if (isRight) {
                    btnClass =
                      "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white";
                  } else if (isThisPicked && !isRight) {
                    btnClass = "border-rose-400 bg-rose-50 text-rose-800";
                  } else {
                    btnClass =
                      "border-slate-200 bg-slate-100 text-slate-400 opacity-50";
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(picked)}
                    onClick={() => handlePickOption(opt)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-b-4 px-3 py-2 text-xs font-black transition-all active:translate-y-0.5 active:border-b-2 ${btnClass}`}
                  >
                    <span>{opt}</span>
                    {picked && isRight && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    )}
                    {picked && isThisPicked && !isRight && (
                      <XCircle className="h-3.5 w-3.5 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. SINGLE-ROW BOTTOM LIVE STATUS & 3D ACTION BAR (Matches FoundationChat) */}
      <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2 shadow-2xs ring-1 ring-slate-200/80">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              agentState === "listening"
                ? "animate-ping bg-emerald-500"
                : agentState === "speaking"
                  ? "animate-pulse bg-blue-500"
                  : "bg-amber-400"
            }`}
          />
          <span className="truncate text-xs font-black text-slate-800">
            {streamingUserTurn && !streamingUserTurn.isFinal
              ? `Hearing: "${streamingUserTurn.text}"`
              : agentState === "listening"
                ? `Listening (${coachName})...`
                : agentState === "speaking"
                  ? `${coachName} Speaking...`
                  : "Connecting..."}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* No duplicate <Mic /> icon inside TrackToggle! */}
          <TrackToggle
            source={Track.Source.Microphone}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 transition hover:bg-slate-100"
          >
            <span>Mic</span>
          </TrackToggle>

          <button
            type="button"
            onClick={finishCall}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border-b-4 border-rose-800 bg-gradient-to-b from-rose-500 to-rose-600 px-3 py-1.5 text-xs font-black text-white shadow-xs transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
          >
            <PhoneOff size={13} />
            <span>End</span>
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
          audio={true}
          video={false}
          className="flex h-full flex-col"
        >
          <ConnectedSidebarInner
            coachName={coachName}
            coachAvatarUrl={coachAvatarUrl}
            remainingOnJoin={liveSession.remainingSeconds}
            onDisconnect={handleDisconnect}
          />
        </LiveKitRoom>
      ) : (
        <div className="flex h-full flex-col justify-between p-5">
          <div className="space-y-4">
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
                  3-Phase Study Flow
                </span>
                <h3 className="text-base font-black text-slate-900">
                  {coachName} • Worksheet Coach
                </h3>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                    isAiUnlocked
                      ? "bg-emerald-500 text-white"
                      : "bg-blue-600 text-white"
                  }`}
                >
                  {isAiUnlocked ? <Check className="h-3 w-3 stroke-[3]" /> : "1"}
                </span>
                <span
                  className={`font-black ${
                    isAiUnlocked
                      ? "text-slate-500 line-through"
                      : "text-slate-900"
                  }`}
                >
                  Phase 1: Try the Sheet First
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                    isAiUnlocked
                      ? "bg-blue-600 text-white"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  2
                </span>
                <span
                  className={`font-black ${
                    isAiUnlocked ? "text-blue-700" : "text-slate-400"
                  }`}
                >
                  Phase 2: Live AI Voice Review ({remainingMins}m)
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                    isCompleted
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3 w-3 stroke-[3]" />
                  ) : (
                    "3"
                  )}
                </span>
                <span
                  className={`font-black ${
                    isCompleted ? "text-emerald-700" : "text-slate-400"
                  }`}
                >
                  Phase 3: Upload Paper Photo = Done
                </span>
              </div>
            </div>

            {activeChoiceHint ? (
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
            ) : (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 text-xs font-semibold leading-relaxed text-slate-500">
                {isAiUnlocked ? (
                  <p className="text-slate-700">
                    🎉 Your answers are ready! Click{" "}
                    <strong>Start Live Voice Review</strong> below and{" "}
                    <strong>{coachName}</strong> will walk through any missed
                    questions and practice pronunciation with you.
                  </p>
                ) : (
                  <p>
                    Study <strong>Page 1</strong>, fill in your answers on{" "}
                    <strong>Page 2</strong> (and on paper), then click{" "}
                    <strong>Check &amp; Unlock AI</strong> to start your live
                    review with <strong>{coachName}</strong>!
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-4">
            {isAiUnlocked ? (
              <button
                type="button"
                onClick={() => void handleStart()}
                disabled={isConnecting || remainingTotal < 10}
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
                    <span>Start Live Voice Review ({remainingMins}m)</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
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