// components/sheets/ai-sidebar/sidebar-connected-stage.tsx
"use client";

import React from "react";
import { RoomAudioRenderer, TrackToggle } from "@livekit/components-react";
import { Track } from "livekit-client";
import {
  Camera,
  Check,
  CheckCircle2,
  HelpCircle,
  Mic,
  PhoneOff,
  Send,
  Sparkles,
  Timer,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";
import {
  useSheetLivekitStage,
  type AiSessionPhase,
} from "./use-sheet-livekit-stage";
import {
  CoachSubtitleBubble,
  SidebarExerciseCard,
} from "./sidebar-exercise-card";

const PHASE_STEPS: Array<{ id: AiSessionPhase; label: string }> = [
  { id: "REVIEW", label: "1. Review" },
  { id: "PRACTICE", label: "2. Practice" },
  { id: "QA", label: "3. Q&A" },
  { id: "OUTRO", label: "4. Done" },
];

const PHASE_INSTRUCTIONS: Record<
  AiSessionPhase,
  { title: string; instruction: string; badgeColor: string }
> = {
  REVIEW: {
    title: "Phase 1 of 4 • Ending Review",
    instruction:
      "Listen to Vox explain your missed verb ending, then tap Got It to continue.",
    badgeColor: "bg-amber-100 text-amber-900 border-amber-200",
  },
  PRACTICE: {
    title: "Phase 2 of 4 • Pronunciation Rounds (2x2)",
    instruction:
      "Say the sentence out loud once (or tap the verb). Updates your Word Matrix automatically!",
    badgeColor: "bg-sky-100 text-blue-800 border-sky-200",
  },
  QA: {
    title: "Phase 3 of 4 • Worksheet Q&A",
    instruction:
      "Ask Vox any question about these verbs, or tap 'No Questions — Finish Up'.",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
  },
  OUTRO: {
    title: "Phase 4 of 4 • Wrap-Up & Paper Reminder",
    instruction:
      "Remember to write out your verbs on paper and upload a photo to complete the sheet!",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
};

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
    askWorksheetQuestion,
    triggerOutroPhase,
    replayCurrentStepSpeech,
    acknowledgeAndAdvanceStep,
    speakText,
    finishCall,
  } = useSheetLivekitStage({ remainingOnJoin, onDisconnect });

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const activePhaseIdx = PHASE_STEPS.findIndex((p) => p.id === aiPhase);
  const phaseMeta = PHASE_INSTRUCTIONS[aiPhase];

  return (
    <div className="flex h-full flex-col bg-slate-50">
      <RoomAudioRenderer />

      {/* 1. TOP COACH BAR + 4-PHASE PROGRESS STEPPER */}
      <div className="shrink-0 space-y-2.5 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center justify-between gap-2">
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
              <p className="text-[11px] font-bold text-slate-500">
                {aiPhase === "REVIEW" || aiPhase === "PRACTICE"
                  ? `Round ${stepNum} of ${totalSteps}`
                  : phaseMeta.title}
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

        {/* 4-Phase Visual Progress Pills */}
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

      {/* 2. MIDDLE SCROLLABLE STAGE */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        {/* Phase Instruction Banner so User Always Knows What to Do */}
        <div
          className={`rounded-xl border px-3 py-2 text-xs ${phaseMeta.badgeColor}`}
        >
          <span className="block text-[10px] font-black tracking-wider uppercase">
            {phaseMeta.title}
          </span>
          <p className="mt-0.5 font-semibold leading-snug">
            {phaseMeta.instruction}
          </p>
        </div>

        {/* Live AI Speech Subtitle Bubble */}
        <CoachSubtitleBubble
          coachName={coachName}
          spokenText={
            agentSubtitle ||
            `Let's practice round ${stepNum} together! Complete the sentence below.`
          }
          translationText={agentTranslation}
          onHearAgain={replayCurrentStepSpeech}
        />

        {/* PHASE 1 (REVIEW) OR PHASE 2 (PRACTICE): Exercise Card */}
        {(aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
          activeReviewStep && (
            <SidebarExerciseCard
              step={activeReviewStep}
              practicePicked={practicePicked}
              isSolved={isStepSolved}
              onPickOption={handlePickOption}
              onAcknowledgeMistake={acknowledgeAndAdvanceStep}
              onSpeakSentence={(txt) => speakText(txt)}
            />
          )}

        {/* PHASE 3: WORKSHEET Q&A CARD */}
        {aiPhase === "QA" && (
          <Reveal
            key="qa-stage"
            y={10}
            className="space-y-3 rounded-2xl border-2 border-b-4 border-purple-200 border-b-purple-400 bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center gap-1.5 text-xs font-black text-purple-700 uppercase">
              <HelpCircle className="h-4 w-4" />
              <span>Got a Question About This Sheet?</span>
            </div>

            <p className="text-xs font-semibold leading-relaxed text-slate-600">
              Ask {coachName} out loud, type below, or tap a quick question:
            </p>

            <div className="space-y-1.5">
              {[
                `What is the ear trick for ${targets[0] || "these verbs"}?`,
                `When do I use ${targets[0] || "Verb 1"} vs ${targets[1] || "Verb 2"}?`,
              ].map((qChip) => (
                <button
                  key={qChip}
                  type="button"
                  onClick={() => askWorksheetQuestion(qChip)}
                  className="flex w-full items-center justify-between rounded-xl border border-purple-200 bg-purple-50/60 px-3 py-2 text-left text-xs font-bold text-purple-900 transition hover:bg-purple-100"
                >
                  <span>&ldquo;{qChip}&rdquo;</span>
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-purple-500" />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={triggerOutroPhase}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-3 text-xs font-black text-white shadow-sm transition hover:brightness-105 sm:text-sm"
            >
              <Check className="h-4 w-4 stroke-[3]" />
              <span>No Questions — Finish Up</span>
            </button>
          </Reveal>
        )}

        {/* PHASE 4: OUTRO & PAPER WORKSHEET REMINDER CARD */}
        {aiPhase === "OUTRO" && (
          <Reveal
            key="outro-stage"
            y={10}
            className="space-y-3 rounded-2xl border-2 border-b-4 border-emerald-300 border-b-emerald-500 bg-emerald-50/80 p-4 text-center"
          >
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
            <div>
              <h4 className="text-sm font-black text-emerald-950">
                Word Matrix Updated &amp; Review Complete! 🎉
              </h4>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-emerald-800">
                Remember to write out{" "}
                <strong>{targets.join(" & ")}</strong> on your physical paper
                worksheet and upload your photo to finish!
              </p>
            </div>
            <button
              type="button"
              onClick={finishCall}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white hover:bg-emerald-700"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Done — Go to Paper Upload</span>
            </button>
          </Reveal>
        )}

        {/* Live User Transcript + Pronunciation Score Pill */}
        {userLiveTranscript && (
          <Reveal
            key={userLiveTranscript}
            y={6}
            duration={0.2}
            className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-bold text-emerald-900"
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

      {/* 3. BOTTOM USER INPUT DOCK */}
      <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white p-3">
        <form onSubmit={handleTypedSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={
              aiPhase === "QA"
                ? `Ask ${coachName} a question about ${targets.join(" / ")}...`
                : activeReviewStep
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