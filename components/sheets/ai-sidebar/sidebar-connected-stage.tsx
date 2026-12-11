// components/sheets/ai-sidebar/sidebar-connected-stage.tsx
"use client";

import React from "react";
import { RoomAudioRenderer, TrackToggle } from "@livekit/components-react";
import { Track } from "livekit-client";
import { PhoneOff, Send, Timer } from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";
import { useSheetLivekitStage } from "./use-sheet-livekit-stage";
import {
  CoachSubtitleBubble,
  SidebarExerciseCard,
} from "./sidebar-exercise-card";

export function SidebarConnectedStage({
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
    isSpeaking,
    secondsLeft,
    stepNum,
    totalSteps,
    activeReviewStep,
    isStepSolved,
    practicePicked,
    agentSubtitle,
    agentTranslation,
    userLiveTranscript,
    typedInput,
    setTypedInput,
    handlePickOption,
    handleTypedSubmit,
    replayCurrentStepSpeech,
    acknowledgeAndAdvanceStep,
    speakText,
    finishCall,
  } = useSheetLivekitStage({ remainingOnJoin, onDisconnect });

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="flex h-full flex-col bg-slate-50">
      <RoomAudioRenderer />

      {/* 1. TOP COACH BAR */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div
              className={`h-11 w-11 overflow-hidden rounded-2xl border-2 bg-slate-100 transition-all ${
                isSpeaking
                  ? "border-blue-500 ring-4 ring-sky-400/30"
                  : "border-sky-400"
              }`}
            >
              <img
                src={coachAvatarUrl}
                alt={coachName}
                className="h-full w-full object-cover object-top"
              />
            </div>
            <span
              className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 ${
                isSpeaking ? "animate-ping" : ""
              }`}
            />
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-black text-slate-900">
                {coachName}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                  isSpeaking
                    ? "bg-sky-100 text-blue-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {isSpeaking ? "Speaking..." : "Listening"}
              </span>
            </div>
            <p className="text-[11px] font-bold text-indigo-600">
              Step {stepNum} of {totalSteps}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-black text-slate-700">
          <Timer className="h-3.5 w-3.5 text-blue-600" />
          <span>
            {mins}:{secs}
          </span>
        </div>
      </div>

      {/* 2. MIDDLE SCROLLABLE STAGE */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        <CoachSubtitleBubble
          coachName={coachName}
          spokenText={
            agentSubtitle ||
            `Let's practice step ${stepNum} together! Complete the sentence below.`
          }
          translationText={agentTranslation}
          onHearAgain={replayCurrentStepSpeech}
        />

        {activeReviewStep && (
          <SidebarExerciseCard
            step={activeReviewStep}
            practicePicked={practicePicked}
            isSolved={isStepSolved}
            onPickOption={handlePickOption}
            onAcknowledgeMistake={() => void acknowledgeAndAdvanceStep()}
            onSpeakSentence={(txt) => speakText(txt)}
          />
        )}

        {userLiveTranscript && (
          <Reveal
            key={userLiveTranscript}
            y={6}
            duration={0.2}
            className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-bold text-emerald-900"
          >
            <span>You: &ldquo;{userLiveTranscript}&rdquo;</span>
            {isStepSolved && (
              <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black text-white uppercase">
                Matched!
              </span>
            )}
          </Reveal>
        )}
      </div>

      {/* 3. BOTTOM USER INPUT DOCK */}
      <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white p-3">
        <form onSubmit={handleTypedSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={
              activeReviewStep
                ? `Type "${activeReviewStep.correctAnswer}" or ask ${coachName}...`
                : `Type a message to ${coachName}...`
            }
            className="h-9 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!typedInput.trim()}
            className="inline-flex h-9 items-center justify-center rounded-xl bg-indigo-600 px-3 text-xs font-black text-white transition hover:bg-indigo-700 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>

        <div className="flex items-center justify-between gap-2">
          <TrackToggle
            source={Track.Source.Microphone}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 transition hover:bg-slate-100"
          >
            <span>Mic</span>
          </TrackToggle>

          <button
            type="button"
            onClick={finishCall}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-black text-rose-700 transition hover:bg-rose-100"
          >
            <PhoneOff size={13} />
            <span>End Session</span>
          </button>
        </div>
      </div>
    </div>
  );
}