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
  Mic,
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
import { useSprite } from "@/context/sprite-context";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import { toLanguageCode } from "@/lib/languages";
import { playSfx } from "@/lib/sfx";

export interface TwoChoiceHintCardData {
  questionId: string;
  number?: number;
  sectionTitle?: string;
  promptCue: string;
  options: [string, string];
  correctAnswer: string;
  fullAnswerSentence?: string;
  emoji: string;
  pickedOption?: string | null;
}

export interface CoachCardData {
  id: number;
  targetPhrase: string;
  pronunciationTip?: string;
  meaning?: string;
  emoji: string;
}

export interface PendingSheetCommand {
  id: number;
  payload: Record<string, unknown>;
}

interface SheetAiSidebarProps {
  sheetId: string;
  sheetTitle: string;
  nativeLanguage: string;
  targetLanguage: string;
  initialSecondsUsed?: number;
  isAiUnlocked: boolean;
  isSheetCompleted: boolean;
  onUnlockClick: () => void;
  pendingCommand: PendingSheetCommand | null;
  activeChoiceHint: TwoChoiceHintCardData | null;
  onSetChoiceHint: (hint: TwoChoiceHintCardData | null) => void;
  onHighlightRow: (rowId: string, note?: string) => void;
  onFocusQuestion: (questionId: string) => void;
  onSpeakText: (text: string) => void;
}

const MAX_SECONDS = 600; // 10 minutes

function ConnectedSidebarInner({
  coachName,
  coachAvatarUrl,
  remainingOnJoin,
  pendingCommand,
  activeChoiceHint,
  onSetChoiceHint,
  onHighlightRow,
  onFocusQuestion,
  onSpeakText,
  onDisconnect,
}: {
  coachName: string;
  coachAvatarUrl: string;
  remainingOnJoin: number;
  pendingCommand: PendingSheetCommand | null;
  activeChoiceHint: TwoChoiceHintCardData | null;
  onSetChoiceHint: (hint: TwoChoiceHintCardData | null) => void;
  onHighlightRow: (rowId: string, note?: string) => void;
  onFocusQuestion: (questionId: string) => void;
  onSpeakText: (text: string) => void;
  onDisconnect: (elapsedSec: number) => void;
}) {
  const { state: agentState } = useVoiceAssistant();
  const { localParticipant } = useLocalParticipant();

  const [secondsLeft, setSecondsLeft] = useState(remainingOnJoin);
  const [coachCard, setCoachCard] = useState<CoachCardData | null>(null);
  const [messages, setMessages] = useState<
    Array<{ id: string; role: "assistant" | "user"; text: string }>
  >([]);

  const startedAtRef = useRef(Date.now());
  const endedRef = useRef(false);
  const lastSentCmdIdRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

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

      if (payload.type === "AGENT_TURN" && payload.text) {
        setMessages((prev) => [
          ...prev.slice(-14),
          {
            id: `ai-${Date.now()}-${Math.random()}`,
            role: "assistant",
            text: payload.text,
          },
        ]);
      } else if (payload.type === "TURN_META" && payload.originalText) {
        setMessages((prev) => [
          ...prev.slice(-14),
          {
            id: `usr-${Date.now()}-${Math.random()}`,
            role: "user",
            text: payload.originalText,
          },
        ]);
      } else if (payload.type === "SHEET_HIGHLIGHT_ROW" && payload.rowId) {
        onHighlightRow(payload.rowId, payload.note);
      } else if (
        payload.type === "SHEET_FOCUS_QUESTION" &&
        payload.questionId
      ) {
        onFocusQuestion(payload.questionId);
      } else if (
        payload.type === "SHEET_TWO_CHOICE_HINT" &&
        Array.isArray(payload.options)
      ) {
        playSfx("tap");
        onFocusQuestion(payload.questionId);
        onSetChoiceHint({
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
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeChoiceHint, coachCard]);

  const handlePickOption = (opt: string) => {
    if (!activeChoiceHint || activeChoiceHint.pickedOption) return;
    const isCorrect =
      opt.trim().toLowerCase() ===
      activeChoiceHint.correctAnswer.trim().toLowerCase();

    playSfx(isCorrect ? "correct" : "wrong");
    onSetChoiceHint({ ...activeChoiceHint, pickedOption: opt });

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
    <div className="flex h-full flex-col justify-between">
      <RoomAudioRenderer />

      {/* 1. TOP COACH HEADER + TIMER */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border-2 border-cyan-400 bg-slate-800">
            <img
              src={coachAvatarUrl}
              alt={coachName}
              className="h-full w-full object-cover object-top"
            />
            <span
              className={`absolute right-0.5 bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-slate-900 ${
                agentState === "speaking"
                  ? "animate-pulse bg-cyan-400"
                  : agentState === "listening"
                    ? "animate-ping bg-emerald-400"
                    : "bg-amber-400"
              }`}
            />
          </div>
          <div>
            <span className="text-[10px] font-black tracking-wider text-cyan-300 uppercase">
              {agentState === "speaking"
                ? `${coachName} • Speaking`
                : agentState === "listening"
                  ? `${coachName} • Listening`
                  : `${coachName} • Study Buddy`}
            </span>
            <h3 className="text-sm font-black text-white">
              Live Worksheet Review
            </h3>
          </div>
        </div>

        <div
          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-black ${
            secondsLeft <= 60
              ? "border-amber-400/50 bg-amber-500/20 text-amber-300"
              : "border-white/15 bg-white/10 text-white"
          }`}
        >
          <Timer className="h-3.5 w-3.5" />
          <span>
            {mins}:{secs}
          </span>
        </div>
      </div>

      {/* 2. SCROLLABLE INTERACTIVE FEED */}
      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-4">
        {activeChoiceHint && (
          <div className="rounded-2xl border-2 border-b-4 border-indigo-300 bg-gradient-to-b from-indigo-50/90 to-white p-4 shadow-sm animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-black text-indigo-800 uppercase">
                <Zap className="h-3 w-3 fill-indigo-600 text-indigo-600" />
                {activeChoiceHint.sectionTitle || "Exercise"} #
                {activeChoiceHint.number || ""}
              </span>
              <span className="text-lg">{activeChoiceHint.emoji}</span>
            </div>

            <p className="mt-2 text-xs font-black text-slate-800">
              {activeChoiceHint.promptCue}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {activeChoiceHint.options.map((opt, idx) => {
                const picked = activeChoiceHint.pickedOption;
                const isThisPicked = picked === opt;
                const isRight =
                  opt.trim().toLowerCase() ===
                  activeChoiceHint.correctAnswer.trim().toLowerCase();

                let btnClass =
                  idx === 0
                    ? "border-amber-400 border-b-amber-600 bg-gradient-to-b from-amber-300 to-amber-400 text-slate-950 hover:brightness-105"
                    : "border-violet-500 border-b-violet-800 bg-gradient-to-b from-violet-500 to-indigo-600 text-white hover:brightness-105";

                if (picked) {
                  if (isRight) {
                    btnClass =
                      "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-md";
                  } else if (isThisPicked && !isRight) {
                    btnClass =
                      "border-rose-600 bg-rose-100 text-rose-800 opacity-80";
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
                    className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-b-4 px-3 py-2.5 text-sm font-black transition-all active:translate-y-0.5 active:border-b-2 ${btnClass}`}
                  >
                    <span>{opt}</span>
                    {picked && isRight && (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    )}
                    {picked && isThisPicked && !isRight && (
                      <XCircle className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {coachCard && (
          <div
            key={coachCard.id}
            className="rounded-2xl border-2 border-b-4 border-sky-300 bg-sky-50/80 p-3.5 shadow-2xs animate-in fade-in slide-in-from-right-2 duration-200"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black tracking-wider text-blue-700 uppercase">
                {coachCard.emoji} Pronunciation Spotlight
              </span>
              <button
                type="button"
                onClick={() => onSpeakText(coachCard.targetPhrase)}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 text-[10px] font-black text-blue-600 shadow-2xs hover:bg-sky-100"
              >
                <Volume2 className="h-3 w-3" />
                <span>Hear</span>
              </button>
            </div>
            <p className="mt-1 text-base font-black text-slate-900">
              &ldquo;{coachCard.targetPhrase}&rdquo;
            </p>
            {coachCard.meaning && (
              <p className="text-xs font-bold text-slate-600">
                {coachCard.meaning}
              </p>
            )}
            {coachCard.pronunciationTip && (
              <p className="mt-1 text-[11px] font-extrabold text-blue-800">
                💡 {coachCard.pronunciationTip}
              </p>
            )}
          </div>
        )}

        <div className="space-y-2.5">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${
                m.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs font-bold leading-relaxed shadow-2xs ${
                  m.role === "user"
                    ? "rounded-br-xs bg-indigo-600 text-white"
                    : "rounded-bl-xs border border-slate-200 bg-white text-slate-800"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* 3. BOTTOM MIC & END DOCK */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
        <TrackToggle
          source={Track.Source.Microphone}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700 transition hover:bg-slate-100"
        >
          <Mic className="h-3.5 w-3.5" />
          <span>Mic Toggle</span>
        </TrackToggle>

        <button
          type="button"
          onClick={finishCall}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border-b-[3px] border-rose-800 bg-rose-600 px-4 py-2 text-xs font-black text-white transition hover:bg-rose-500 active:translate-y-0.5"
        >
          <PhoneOff className="h-3.5 w-3.5" />
          <span>End Call</span>
        </button>
      </div>
    </div>
  );
}

export function SheetAiSidebar({
  sheetId,
  nativeLanguage,
  targetLanguage,
  initialSecondsUsed = 0,
  isAiUnlocked,
  isSheetCompleted,
  onUnlockClick,
  pendingCommand,
  activeChoiceHint,
  onSetChoiceHint,
  onHighlightRow,
  onFocusQuestion,
  onSpeakText,
}: SheetAiSidebarProps) {
  const { profile, spriteName, avatarSrc } = useSprite();
  const coachName = spriteName || "Vox";
  const coachAvatarUrl =
    avatarSrc || profile?.sprite?.avatarUrl || "/sprite-m.png";

  const [usedSeconds, setUsedSeconds] = useState(initialSecondsUsed);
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
      onUnlockClick();
      return;
    }
    if (isConnecting || remainingTotal < 10) return;
    setIsConnecting(true);
    try {
      const nativeCode = toLanguageCode(nativeLanguage || "English");
      const targetCode = toLanguageCode(targetLanguage || "French");
      const spriteSlug = profile?.sprite?.slug || coachName.toLowerCase();
      const locked = getLockedSpriteVoices(spriteSlug, nativeCode, targetCode);

      const res = await fetch("/api/livekit/sheets-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetId,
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
            sheetId,
            action: "LOG_USAGE",
            elapsedSeconds: elapsedSec,
          }),
        });
      } catch {}
    },
    [sheetId],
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
            pendingCommand={pendingCommand}
            activeChoiceHint={activeChoiceHint}
            onSetChoiceHint={onSetChoiceHint}
            onHighlightRow={onHighlightRow}
            onFocusQuestion={onFocusQuestion}
            onSpeakText={onSpeakText}
            onDisconnect={handleDisconnect}
          />
        </LiveKitRoom>
      ) : (
        <div className="flex h-full flex-col justify-between p-5">
          <div className="space-y-4">
            {/* Coach Header */}
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-b-4 border-sky-400 bg-slate-900 shadow-sm">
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

            {/* 3-Phase Progress Tracker */}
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
                    isAiUnlocked ? "text-slate-500 line-through" : "text-slate-900"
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
                    isSheetCompleted
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {isSheetCompleted ? (
                    <Check className="h-3 w-3 stroke-[3]" />
                  ) : (
                    "3"
                  )}
                </span>
                <span
                  className={`font-black ${
                    isSheetCompleted ? "text-emerald-700" : "text-slate-400"
                  }`}
                >
                  Phase 3: Upload Paper Photo = Done
                </span>
              </div>
            </div>

            {/* Offline 2-Choice Hint Card (when user clicks ? Hint during Phase 1) */}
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
                          onSetChoiceHint({
                            ...activeChoiceHint,
                            pickedOption: opt,
                          });
                          onSpeakText(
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
                    Fill in your answers on <strong>Sheet 2</strong> (and on
                    paper), then click{" "}
                    <strong>Check Answers &amp; Unlock AI</strong> to start your
                    live review with <strong>{coachName}</strong>!
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Bottom Action Button: Locked in Phase 1, Unlocked in Phase 2 */}
          <div className="space-y-2 border-t border-slate-200 pt-4">
            {isAiUnlocked ? (
              <button
                type="button"
                onClick={handleStart}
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
                onClick={onUnlockClick}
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