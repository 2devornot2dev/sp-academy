// components/sheets/sheet-voice-tutor.tsx
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  TrackToggle,
  useDataChannel,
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
} from "lucide-react";
import { toast } from "sonner";
import { useSprite } from "@/context/sprite-context";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import { toLanguageCode } from "@/lib/languages";

interface SheetVoiceTutorProps {
  sheetId: string;
  sheetTitle: string;
  nativeLanguage: string;
  targetLanguage: string;
  initialSecondsUsed?: number;
}

const MAX_SECONDS = 600; // 10 minutes

function ActiveTutorInner({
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
  const { state: agentState } = useVoiceAssistant();
  const [secondsLeft, setSecondsLeft] = useState(remainingOnJoin);
  const [latestCaption, setLatestCaption] = useState<string>(
    `Grab pen & paper — ${coachName} is connecting...`,
  );
  const startedAtRef = useRef(Date.now());
  const endedRef = useRef(false);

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
        setLatestCaption(payload.text);
      } else if (payload.type === "SHEET_TIME_WARNING") {
        toast.info("1 minute left on this worksheet tutor session!");
      } else if (payload.type === "SHEET_TIME_UP") {
        toast.success("10-minute sheet tutor session complete!");
        finishCall();
      }
    } catch {}
  });

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-200 bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 px-4 py-2.5 text-white sm:px-6">
      <RoomAudioRenderer />

      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border-2 border-sky-400 bg-slate-800">
          <img
            src={coachAvatarUrl}
            alt={coachName}
            className="h-full w-full object-cover object-top"
          />
          <span
            className={`absolute right-0.5 bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-slate-900 ${
              agentState === "speaking"
                ? "animate-pulse bg-sky-400"
                : agentState === "listening"
                  ? "animate-ping bg-emerald-400"
                  : "bg-amber-400"
            }`}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black tracking-wider text-sky-300 uppercase">
              {agentState === "speaking"
                ? `${coachName} Speaking`
                : agentState === "listening"
                  ? `${coachName} Listening (Paper Mode)`
                  : `${coachName} Live Tutor`}
            </span>
          </div>
          <p className="truncate text-xs font-semibold text-slate-200 sm:text-sm">
            {latestCaption}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div
          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black ${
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

        <TrackToggle
          source={Track.Source.Microphone}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-black text-white transition hover:bg-white/20"
        >
          <Mic className="h-3.5 w-3.5" />
          <span>Mic</span>
        </TrackToggle>

        <button
          type="button"
          onClick={finishCall}
          className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-rose-800 bg-rose-600 px-3 py-1.5 text-xs font-black text-white transition hover:bg-rose-500 active:translate-y-0.5"
        >
          <PhoneOff className="h-3.5 w-3.5" />
          <span>End</span>
        </button>
      </div>
    </div>
  );
}

export function SheetVoiceTutor({
  sheetId,
  sheetTitle,
  nativeLanguage,
  targetLanguage,
  initialSecondsUsed = 0,
}: SheetVoiceTutorProps) {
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

  if (liveSession) {
    return (
      <LiveKitRoom
        serverUrl={liveSession.wsUrl}
        token={liveSession.token}
        connect={true}
        audio={true}
        video={false}
      >
        <ActiveTutorInner
          coachName={coachName}
          coachAvatarUrl={coachAvatarUrl}
          remainingOnJoin={liveSession.remainingSeconds}
          onDisconnect={handleDisconnect}
        />
      </LiveKitRoom>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-200/80 bg-gradient-to-r from-sky-50 via-white to-indigo-50/70 px-4 py-2.5 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border-2 border-b-[3px] border-sky-400 bg-slate-900">
          <img
            src={coachAvatarUrl}
            alt={coachName}
            className="h-full w-full object-cover object-top"
          />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            <span className="text-[11px] font-black tracking-wider text-blue-700 uppercase">
              Paper Study Buddy • {coachName}
            </span>
          </div>
          <p className="text-xs font-bold text-slate-600">
            {remainingTotal >= 10
              ? `Grab paper & pen — talk through "${sheetTitle}" live (${remainingMins}m left)`
              : "10-minute live tutor budget used for this worksheet"}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleStart}
        disabled={isConnecting || remainingTotal < 10}
        className="inline-flex items-center gap-2 rounded-xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-4 py-2 text-xs font-black text-white shadow-sm transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isConnecting ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Connecting...</span>
          </>
        ) : (
          <>
            <Headphones className="h-3.5 w-3.5" />
            <span>Start Voice Help ({remainingMins}m)</span>
          </>
        )}
      </button>
    </div>
  );
}