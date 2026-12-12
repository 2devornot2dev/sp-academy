// components/sheets/ai-sidebar/sidebar-connected-stage.tsx
"use client";

import React from "react";
import { RoomAudioRenderer, TrackToggle } from "@livekit/components-react";
import { Track } from "livekit-client";
import {
  ArrowRight,
  Camera,
  Check,
  Mic,
  PhoneOff,
  Send,
  Timer,
  Volume2,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";
import {
  useSheetLivekitStage,
  type AiSessionPhase,
} from "./use-sheet-livekit-stage";

const PHASE_STEPS: Array<{ id: AiSessionPhase; label: string }> = [
  { id: "REVIEW", label: "1. Review" },
  { id: "PRACTICE", label: "2. Practice" },
  { id: "QA", label: "3. Q&A" },
  { id: "OUTRO", label: "4. Done" },
];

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
    aiPhase,
    agentState,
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
    lastSpokenScore,
    typedInput,
    setTypedInput,
    targets,
    handlePickOption,
    handleTypedSubmit,
    triggerOutroPhase,
    replayCurrentStepSpeech,
    acknowledgeAndAdvanceStep,
    finishCall,
  } = useSheetLivekitStage({ remainingOnJoin, onDisconnect });

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const activePhaseIdx = PHASE_STEPS.findIndex((p) => p.id === aiPhase);
  const isThinking = agentState === "thinking";

  const practiceOptions = React.useMemo(() => {
    if (!activeReviewStep) return [];
    const a = activeReviewStep.correctAnswer || "";
    const b =
      activeReviewStep.distractorOption &&
      activeReviewStep.distractorOption.toLowerCase() !== a.toLowerCase()
        ? activeReviewStep.distractorOption
        : a.toLowerCase() === "suis"
          ? "sont"
          : "suis";
    return [a, b];
  }, [activeReviewStep]);

  return (
    <div className="flex h-full flex-col justify-between bg-slate-50">
      <RoomAudioRenderer />

      {/* 1. COMPACT TOP BAR: 4-Phase Stepper + Countdown Timer */}
      <div className="shrink-0 space-y-2 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-black tracking-wider text-slate-400 uppercase">
            {aiPhase === "REVIEW" || aiPhase === "PRACTICE"
              ? `Round ${stepNum} of ${totalSteps}`
              : aiPhase === "QA"
                ? "Worksheet Q&A"
                : "Session Complete"}
          </span>

          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-black text-slate-700">
            <Timer className="h-3.5 w-3.5 text-blue-600" />
            <span>
              {mins}:{secs}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {PHASE_STEPS.map((p, idx) => {
            const isCurrent = idx === activePhaseIdx;
            const isDone = idx < activePhaseIdx;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[10px] font-black transition ${
                  isCurrent
                    ? "bg-blue-600 text-white shadow-2xs"
                    : isDone
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-400"
                }`}
              >
                {isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                <span className="truncate">{p.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. CENTER HERO PRESENCE STAGE: Large Expressive Avatar + Single Clean Speech Bubble */}
      <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-4 py-4">
        {/* Large Avatar with Speaking / Thinking / Listening Aura States */}
        <div className="relative flex flex-col items-center">
          {/* Animated outer halo when speaking or listening */}
          <div
            className={`pointer-events-none absolute -inset-2 rounded-[2.2rem] transition-all duration-500 ${
              isSpeaking
                ? "animate-pulse bg-sky-400/25 ring-4 ring-blue-500/30"
                : isThinking
                  ? "animate-pulse bg-purple-400/20 ring-4 ring-purple-500/25"
                  : "bg-emerald-400/10 ring-2 ring-emerald-500/20"
            }`}
          />

          <div
            className={`relative h-24 w-24 overflow-hidden rounded-[1.8rem] border-3 border-b-[6px] bg-white shadow-lg transition-transform duration-300 sm:h-28 sm:w-28 ${
              isSpeaking
                ? "scale-105 border-blue-500 border-b-blue-700"
                : isThinking
                  ? "border-purple-500 border-b-purple-700"
                  : "border-emerald-500 border-b-emerald-700"
            }`}
          >
            <img
              src={coachAvatarUrl}
              alt={coachName}
              className="h-full w-full object-cover object-top"
            />
          </div>

          {/* Live State Pill Under Avatar */}
          <div
            className={`relative z-10 -mt-3 inline-flex items-center gap-1.5 rounded-full border-b-2 px-3.5 py-1 text-[11px] font-black tracking-wide uppercase shadow-sm transition-colors ${
              isSpeaking
                ? "border-blue-900 bg-blue-600 text-white"
                : isThinking
                  ? "border-purple-900 bg-purple-600 text-white"
                  : "border-emerald-900 bg-emerald-500 text-slate-950"
            }`}
          >
            {isSpeaking ? (
              <>
                <span className="flex items-end gap-0.5 h-3">
                  <span className="w-0.5 h-2 bg-white animate-bounce" />
                  <span className="w-0.5 h-3 bg-white animate-bounce [animation-delay:120ms]" />
                  <span className="w-0.5 h-1.5 bg-white animate-bounce [animation-delay:240ms]" />
                </span>
                <span>{coachName} Speaking</span>
              </>
            ) : isThinking ? (
              <span>{coachName} Thinking...</span>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-slate-950 animate-ping" />
                <span>Listening to You</span>
              </>
            )}
          </div>
        </div>

        {/* Single Clean Speech Bubble (What Vox Is Saying) */}
        <Reveal
          key={agentSubtitle}
          y={8}
          duration={0.25}
          className="w-full rounded-2xl border-2 border-slate-200/90 bg-white p-4 text-center shadow-2xs"
        >
          <p className="text-sm font-bold leading-relaxed text-slate-900">
            &ldquo;
            {agentSubtitle ||
              `Let's practice round ${stepNum} together on the whiteboard!`}
            &rdquo;
          </p>

          {agentTranslation && (
            <p className="mt-1.5 text-xs font-medium italic text-slate-400">
              {agentTranslation}
            </p>
          )}

          <div className="mt-2.5 flex justify-center">
            <button
              type="button"
              onClick={replayCurrentStepSpeech}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-sky-50 hover:text-blue-600"
            >
              <Volume2 className="h-3 w-3" />
              <span>Hear Again</span>
            </button>
          </div>
        </Reveal>

        {/* Live User Transcript Pill (When user speaks or types) */}
        {userLiveTranscript && (
          <Reveal
            key={userLiveTranscript}
            y={6}
            duration={0.2}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2 text-xs font-bold text-emerald-900"
          >
            <span className="truncate">
              You: &ldquo;{userLiveTranscript}&rdquo;
            </span>
            <div className="flex shrink-0 items-center gap-1">
              {typeof lastSpokenScore === "number" && (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                  <Mic className="h-2.5 w-2.5" />
                  {lastSpokenScore}%
                </span>
              )}
              {isStepSolved && (
                <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black text-white uppercase">
                  Matrix +1
                </span>
              )}
            </div>
          </Reveal>
        )}
      </div>

      {/* 3. BOTTOM ACTION & INPUT DOCK (Simple, Clean, Phase-Aware) */}
      <div className="shrink-0 space-y-2.5 border-t border-slate-200 bg-white p-3.5">
        {/* Phase-Specific Quick Action */}
        {(aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
          activeReviewStep &&
          (activeReviewStep.stepType === "MISTAKE_ENDING" ? (
            <button
              type="button"
              onClick={acknowledgeAndAdvanceStep}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105 sm:text-sm"
            >
              <Check className="h-4 w-4 stroke-[3]" />
              <span>Got It — Next Step</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {practiceOptions.map((opt, idx) => {
                const isCorrect =
                  opt.trim().toLowerCase() ===
                  activeReviewStep.correctAnswer.trim().toLowerCase();
                const wasPickedWrong = practicePicked === opt && !isCorrect;
                const wasPickedRight = isStepSolved && isCorrect;

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handlePickOption(opt, isCorrect)}
                    className={`flex items-center justify-center rounded-xl border-2 border-b-4 py-2 text-sm font-black transition active:translate-y-0.5 ${
                      wasPickedRight
                        ? "border-emerald-700 bg-emerald-500 text-white"
                        : wasPickedWrong
                          ? "border-rose-300 bg-rose-50 text-rose-700"
                          : idx === 0
                            ? "border-sky-500 border-b-blue-700 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                            : "border-purple-500 border-b-purple-800 bg-gradient-to-b from-purple-500 to-indigo-600 text-white"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ))}

        {aiPhase === "QA" && (
          <button
            type="button"
            onClick={triggerOutroPhase}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105 sm:text-sm"
          >
            <Check className="h-4 w-4 stroke-[3]" />
            <span>No Questions — Finish Up</span>
          </button>
        )}

        {aiPhase === "OUTRO" && (
          <button
            type="button"
            onClick={finishCall}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105 sm:text-sm"
          >
            <Camera className="h-4 w-4" />
            <span>Done — Upload Paper Photo</span>
          </button>
        )}

        {/* Text Input + Mic & End Session */}
        <form onSubmit={handleTypedSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={
              aiPhase === "QA"
                ? `Ask ${coachName} a question about ${targets.join(" / ")}...`
                : activeReviewStep
                  ? `Say or type "${activeReviewStep.correctAnswer}"...`
                  : `Message ${coachName}...`
            }
            className="h-9 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!typedInput.trim()}
            className="inline-flex h-9 items-center justify-center rounded-xl bg-blue-600 px-3 text-xs font-black text-white transition hover:bg-blue-700 disabled:opacity-40"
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