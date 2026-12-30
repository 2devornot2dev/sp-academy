// components/sheets/ai-sidebar/sidebar-connected-stage.tsx
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { RoomAudioRenderer } from "@livekit/components-react";
import {
  ArrowRight,
  Camera,
  Check,
  Loader2,
  Mic,
  PhoneOff,
  Send,
  Square,
  Timer,
  Volume2,
} from "lucide-react";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import {
  useSheetLivekitStage,
  type AiSessionPhase,
} from "./use-sheet-livekit-stage";
import { CoachTurnCard } from "./coach-turn-card";
import { CoachInstructionsBox } from "./coach-instructions-box";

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
  const router = useRouter();
  const { isFromHub, setActiveTab } = useSheet();

  const {
    aiPhase,
    practiceSubStep,
    isListening,
    isGradingPtt,
    agentState,
    isSpeaking,
    secondsLeft,
    stepNum,
    totalSteps,
    activeReviewStep,
    isStepSolved,
    practicePicked,
    coachTurn,
    userLiveTranscript,
    lastSpokenScore,
    typedInput,
    setTypedInput,
    targets,
    handlePickOption,
    togglePushToTalk,
    skipPronunciationStep,
    handleTypedSubmit,
    triggerOutroPhase,
    replayCurrentStepSpeech,
    acknowledgeAndAdvanceStep,
    speakText,
    finishCall,
  } = useSheetLivekitStage({ remainingOnJoin, onDisconnect });

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const activePhaseIdx = PHASE_STEPS.findIndex((p) => p.id === aiPhase);

  const statusMode: "DONE" | "SPEAKING" | "LISTENING" | "THINKING" | "READY" =
    aiPhase === "OUTRO"
      ? "DONE"
      : isSpeaking
        ? "SPEAKING"
        : isListening
          ? "LISTENING"
          : agentState === "thinking" || isGradingPtt
            ? "THINKING"
            : "READY";

  // 1) Replace practiceOptions useMemo:
  const practiceOptions = React.useMemo(() => {
    if (!activeReviewStep) return [];
    if (
      Array.isArray(activeReviewStep.options) &&
      activeReviewStep.options.length === 2
    ) {
      return activeReviewStep.options;
    }
    const a = activeReviewStep.correctAnswer || "";
    const b =
      activeReviewStep.distractorOption &&
      activeReviewStep.distractorOption.toLowerCase() !== a.toLowerCase()
        ? activeReviewStep.distractorOption
        : a.toLowerCase() === "suis"
          ? "sont"
          : "suis";
    return Math.random() < 0.5 ? [a, b] : [b, a];
  }, [activeReviewStep]);

  const swirlPrimary =
    statusMode === "LISTENING" || statusMode === "DONE"
      ? "#10b981"
      : statusMode === "THINKING"
        ? "#8b5cf6"
        : "#38bdf8";

  const swirlSecondary =
    statusMode === "LISTENING" || statusMode === "DONE"
      ? "#5eead4"
      : statusMode === "THINKING"
        ? "#c4b5fd"
        : "#a78bfa";

  return (
    <div className="flex h-full flex-col bg-slate-50">
      <RoomAudioRenderer />

      {/* 1. COMPACT TOP BAR: 4-Phase Stepper + Countdown Timer */}
      <div className="shrink-0 space-y-2 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-black tracking-wider text-slate-400 uppercase">
            {aiPhase === "REVIEW" || aiPhase === "PRACTICE"
              ? `Round ${stepNum} of ${totalSteps} • ${
                  practiceSubStep === "PRONOUNCE"
                    ? "Step B: Pronounce"
                    : "Step A: Pick Verb"
                }`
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

      {/* 2. CENTER STAGE: Avatar + Vox Says at top, open breathing space below */}
      <div className="flex flex-1 flex-col justify-between gap-4 overflow-y-auto px-4 pt-5 pb-4">
        <div className="flex w-full flex-col items-center gap-4">
          <div className="relative flex flex-col items-center">
            {/* Soft ambient glow */}
            <div
              className={`pointer-events-none absolute -inset-3 rounded-full blur-xl transition-all duration-500 ${
                statusMode === "LISTENING"
                  ? "bg-emerald-400/30"
                  : statusMode === "SPEAKING"
                    ? "animate-pulse bg-sky-400/30"
                    : statusMode === "THINKING"
                      ? "animate-pulse bg-purple-400/25"
                      : statusMode === "DONE"
                        ? "bg-emerald-300/25"
                        : "bg-sky-300/20"
              }`}
            />

            {/* Subtle orbital swirl rings */}
            <svg
              viewBox="0 0 180 120"
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 left-1/2 h-28 w-44 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-500 ${
                statusMode === "SPEAKING" || statusMode === "LISTENING"
                  ? "opacity-100"
                  : "opacity-70"
              }`}
            >
              <defs>
                <linearGradient
                  id="vox-orbit-1"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop
                    offset="0%"
                    stopColor={swirlPrimary}
                    stopOpacity="0.15"
                  />
                  <stop
                    offset="50%"
                    stopColor={swirlPrimary}
                    stopOpacity="0.7"
                  />
                  <stop
                    offset="100%"
                    stopColor={swirlSecondary}
                    stopOpacity="0.2"
                  />
                </linearGradient>
                <linearGradient
                  id="vox-orbit-2"
                  x1="100%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop
                    offset="0%"
                    stopColor={swirlSecondary}
                    stopOpacity="0.1"
                  />
                  <stop
                    offset="55%"
                    stopColor={swirlPrimary}
                    stopOpacity="0.5"
                  />
                  <stop
                    offset="100%"
                    stopColor={swirlPrimary}
                    stopOpacity="0.1"
                  />
                </linearGradient>
              </defs>
              <ellipse
                cx="90"
                cy="62"
                rx="78"
                ry="26"
                fill="none"
                stroke="url(#vox-orbit-1)"
                strokeWidth="1.75"
                transform="rotate(-16 90 62)"
              />
              <ellipse
                cx="90"
                cy="60"
                rx="68"
                ry="22"
                fill="none"
                stroke="url(#vox-orbit-2)"
                strokeWidth="1.25"
                transform="rotate(14 90 60)"
              />
              <path
                d="M150 32 L152 36 L156 38 L152 40 L150 44 L148 40 L144 38 L148 36 Z"
                fill={swirlPrimary}
                opacity="0.7"
              />
              <path
                d="M28 74 L29.5 77 L32.5 78.5 L29.5 80 L28 83 L26.5 80 L23.5 78.5 L26.5 77 Z"
                fill={swirlSecondary}
                opacity="0.65"
              />
            </svg>

            {/* Circular glass bubble avatar */}
            <div
              className={`relative h-24 w-24 overflow-hidden rounded-full border-2 border-white bg-gradient-to-b from-sky-50 to-white shadow-md ring-4 transition-transform duration-300 ${
                statusMode === "LISTENING"
                  ? "scale-105 ring-emerald-300/70"
                  : statusMode === "SPEAKING"
                    ? "scale-105 ring-sky-300/75"
                    : statusMode === "THINKING"
                      ? "ring-purple-300/70"
                      : statusMode === "DONE"
                        ? "ring-emerald-200/80"
                        : "ring-sky-200/60"
              }`}
            >
              <img
                src={coachAvatarUrl}
                alt={coachName}
                className="h-full w-full object-cover object-top"
              />
            </div>

            {/* Existing Status Pill */}
            <div
              className={`relative z-10 -mt-3 inline-flex items-center gap-1.5 rounded-full border-b-2 px-3.5 py-1 text-[11px] font-black tracking-wide uppercase shadow-sm transition-colors ${
                statusMode === "LISTENING"
                  ? "border-emerald-900 bg-emerald-600 text-white"
                  : statusMode === "SPEAKING"
                    ? "border-blue-900 bg-blue-600 text-white"
                    : statusMode === "THINKING"
                      ? "border-purple-900 bg-purple-600 text-white"
                      : statusMode === "DONE"
                        ? "border-emerald-800 bg-emerald-500 text-white"
                        : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {statusMode === "DONE" ? (
                <>
                  <Check className="h-3 w-3 stroke-[3]" />
                  <span>Session Complete</span>
                </>
              ) : statusMode === "SPEAKING" ? (
                <>
                  <span className="flex h-3 items-end gap-0.5">
                    <span className="h-2 w-0.5 animate-bounce bg-white" />
                    <span className="h-3 w-0.5 animate-bounce bg-white [animation-delay:120ms]" />
                    <span className="h-1.5 w-0.5 animate-bounce bg-white [animation-delay:240ms]" />
                  </span>
                  <span>{coachName} Speaking</span>
                </>
              ) : statusMode === "LISTENING" ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                  <span>Listening...</span>
                </>
              ) : statusMode === "THINKING" ? (
                <span>
                  {isGradingPtt
                    ? "Checking Pronunciation..."
                    : `${coachName} Thinking...`}
                </span>
              ) : (
                <span>{coachName} Ready</span>
              )}
            </div>
          </div>

          {/* VOX SAYS */}
          <Reveal
            key={`${aiPhase}-${practiceSubStep}-${stepNum}-${coachTurn.kicker || ""}-${coachTurn.message}`}
            y={6}
            duration={0.22}
            className="w-full"
          >
            <CoachTurnCard
              coachName={coachName}
              turn={coachTurn}
              optionA={practiceOptions[0]}
              optionB={practiceOptions[1]}
              showHearSentence={
                Boolean(activeReviewStep) && aiPhase !== "OUTRO"
              }
              onReplayCoach={replayCurrentStepSpeech}
              onHearSentence={
                activeReviewStep
                  ? () => speakText(activeReviewStep.fullSentence)
                  : undefined
              }
            />
          </Reveal>
        </div>

        {/* Live User Transcript Pill (only when user speaks/types) */}
        {userLiveTranscript && (
          <Reveal
            key={userLiveTranscript}
            y={6}
            duration={0.2}
            className="mt-auto flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2 text-xs font-bold text-emerald-900"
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

      {/* 3. FLUSH INSTRUCTIONS BAND (Full-width, edge-to-edge right above dock) */}
      <CoachInstructionsBox
        aiPhase={aiPhase}
        practiceSubStep={practiceSubStep}
        stepType={activeReviewStep?.stepType}
        optionA={practiceOptions[0]}
        optionB={practiceOptions[1]}
        correctAnswer={activeReviewStep?.correctAnswer}
        fullSentence={activeReviewStep?.fullSentence}
        practicePicked={practicePicked}
        targets={targets}
      />

      {/* 4. BOTTOM ACTION & PUSH-TO-TALK DOCK (UNTOUCHED) */}
      <div className="shrink-0 space-y-2.5 border-t border-slate-200 bg-white p-3.5">
        {(aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
          activeReviewStep &&
          (activeReviewStep.stepType === "MISTAKE_ENDING" ? (
            <button
              type="button"
              disabled={isSpeaking}
              onClick={acknowledgeAndAdvanceStep}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-3 text-xs font-black text-white shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
            >
              {isSpeaking ? (
                <>
                  <Volume2 className="h-4 w-4" />
                  <span>Listen to {coachName}...</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 stroke-[3]" />
                  <span>Got It — Next Step</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          ) : practiceSubStep === "PICK_VERB" ? (
            <div className="space-y-1.5">
              <span className="flex items-center justify-center gap-1.5 text-[10px] font-black tracking-wider text-slate-400 uppercase">
                {isSpeaking ? (
                  <>
                    <Volume2 className="h-3 w-3 text-blue-500" />
                    <span className="text-blue-600">
                      Listen to {coachName}...
                    </span>
                  </>
                ) : (
                  <span>Step 1: Tap the Matching Verb</span>
                )}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {practiceOptions.map((opt, idx) => {
                  const isCorrect =
                    opt.trim().toLowerCase() ===
                    activeReviewStep.correctAnswer.trim().toLowerCase();
                  const wasPickedWrong = practicePicked === opt && !isCorrect;

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isSpeaking}
                      onClick={() => handlePickOption(opt, isCorrect)}
                      className={`flex items-center justify-center rounded-xl border-2 border-b-4 py-2.5 text-sm font-black transition active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0 ${
                        wasPickedWrong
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
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-slate-400 uppercase">
                <span>Step 2: Say It Out Loud</span>
                <button
                  type="button"
                  disabled={isSpeaking}
                  onClick={skipPronunciationStep}
                  className="text-slate-400 underline hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Skip Mic →
                </button>
              </div>

              <button
                type="button"
                disabled={isGradingPtt || (isSpeaking && !isListening)}
                onClick={togglePushToTalk}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-3 text-xs font-black text-white shadow-md transition active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
                  isListening
                    ? "animate-pulse border-emerald-900 bg-gradient-to-b from-emerald-500 to-teal-600"
                    : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 hover:brightness-105"
                }`}
              >
                {isGradingPtt ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Checking Pronunciation...</span>
                  </>
                ) : isListening ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    <span>Listening... Tap When Done</span>
                  </>
                ) : isSpeaking ? (
                  <>
                    <Volume2 className="h-4 w-4" />
                    <span>Wait for {coachName} to finish...</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    <span className="truncate">
                      Tap to Say: &ldquo;{activeReviewStep.fullSentence}&rdquo;
                    </span>
                  </>
                )}
              </button>
            </div>
          ))}

        {aiPhase === "QA" && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSpeaking && !isListening}
                onClick={togglePushToTalk}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-b-4 px-3 py-2.5 text-xs font-black text-white shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  isListening
                    ? "animate-pulse border-emerald-900 bg-emerald-600"
                    : "border-purple-900 bg-gradient-to-b from-purple-500 to-indigo-600"
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>
                  {isListening
                    ? "Listening... Tap to Send"
                    : isSpeaking
                      ? `${coachName} Speaking...`
                      : "Ask by Voice"}
                </span>
              </button>

              <button
                type="button"
                disabled={isSpeaking}
                onClick={triggerOutroPhase}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-3 py-2.5 text-xs font-black text-white shadow-xs transition disabled:cursor-not-allowed disabled:opacity-55"
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" />
                <span>No Questions</span>
              </button>
            </div>
          </div>
        )}

        {aiPhase === "OUTRO" && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                finishCall();
                setActiveTab("SUBMIT");
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105 sm:text-sm"
            >
              <Camera className="h-4 w-4" />
              <span>Upload Paper Photo (Optional)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                finishCall();
                router.push(isFromHub ? "/learning-hub" : "/sheets");
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-black text-slate-700 transition hover:bg-slate-100"
            >
              <span>
                Upload Later ·{" "}
                {isFromHub ? "Return to Learning Hub" : "All Spoon Sheets"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Text Input + End Session (Hidden once session is complete) */}
        {aiPhase !== "OUTRO" && (
          <div className="flex items-center gap-1.5 pt-0.5">
            <form
              onSubmit={handleTypedSubmit}
              className="flex flex-1 items-center gap-1.5"
            >
              <input
                type="text"
                disabled={isSpeaking}
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                // 2) Replace the text input placeholder so it doesn't give away the answer during PICK_VERB:
                placeholder={
                  isSpeaking
                    ? `Wait for ${coachName} to finish...`
                    : aiPhase === "QA"
                      ? `Type a question about ${targets.join(" / ")}...`
                      : activeReviewStep
                        ? practiceSubStep === "PICK_VERB"
                          ? "Or type the matching verb..."
                          : `Or type "${activeReviewStep.fullSentence}"...`
                        : `Message ${coachName}...`
                }
                className="h-8 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isSpeaking || !typedInput.trim()}
                className="inline-flex h-8 items-center justify-center rounded-xl bg-blue-600 px-2.5 text-xs font-black text-white transition hover:bg-blue-700 disabled:opacity-40"
              >
                <Send className="h-3 w-3" />
              </button>
            </form>

            <button
              type="button"
              onClick={finishCall}
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-black text-rose-700 transition hover:bg-rose-100"
              title="End Session"
            >
              <PhoneOff size={12} />
              <span>End</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
