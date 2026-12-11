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
  Camera,
  Send,
  MessageSquare,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useSprite } from "@/context/sprite-context";
import { getLockedSpriteVoices } from "@/lib/sprites/voices";
import { toLanguageCode } from "@/lib/languages";
import { playSfx } from "@/lib/sfx";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";

function maskTargetVerb(fullSentence: string, targetVerb: string) {
  if (!fullSentence || !targetVerb) {
    return { before: fullSentence, answer: targetVerb, after: "" };
  }
  const escaped = targetVerb.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`\\b(${escaped})\\b`, "i");
  const match = fullSentence.match(regex);
  if (!match || match.index === undefined) {
    return { before: fullSentence, answer: targetVerb, after: "" };
  }
  return {
    before: fullSentence.slice(0, match.index),
    answer: match[0],
    after: fullSentence.slice(match.index + match[0].length),
  };
}

function CoachTopBar({
  coachName,
  coachAvatarUrl,
  isSpeaking,
  stepNum,
  totalSteps,
  secondsLeft,
}: {
  coachName: string;
  coachAvatarUrl: string;
  isSpeaking: boolean;
  stepNum: number;
  totalSteps: number;
  secondsLeft: number;
}) {
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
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
            className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white ${
              isSpeaking ? "bg-emerald-500 animate-ping" : "bg-emerald-500"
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
  );
}

function CoachSubtitleBubble({
  coachName,
  spokenText,
  translationText,
  onHearAgain,
}: {
  coachName: string;
  spokenText: string;
  translationText?: string;
  onHearAgain: () => void;
}) {
  return (
    <Reveal
      key={spokenText}
      y={8}
      duration={0.25}
      className="rounded-2xl border-2 border-sky-200 bg-white p-3.5 shadow-2xs"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-blue-600 uppercase">
          <MessageSquare className="h-3 w-3" />
          {coachName} Says (Live Subtitle)
        </span>
        <button
          type="button"
          onClick={onHearAgain}
          className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[10px] font-black text-blue-700 hover:bg-sky-100"
        >
          <Volume2 className="h-3 w-3" />
          <span>Replay</span>
        </button>
      </div>

      <p className="text-xs sm:text-sm font-bold leading-relaxed text-slate-900">
        &ldquo;{spokenText}&rdquo;
      </p>

      {translationText && (
        <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-xs font-semibold italic text-slate-500">
          🇬🇧 Meaning: &ldquo;{translationText}&rdquo;
        </p>
      )}
    </Reveal>
  );
}

function ActiveExerciseStageCard({
  step,
  practicePicked,
  isSolved,
  onPickOption,
  onAcknowledgeMistake,
  onSpeakSentence,
}: {
  step: any;
  practicePicked: string | null;
  isSolved: boolean;
  onPickOption: (opt: string, isCorrect: boolean) => void;
  onAcknowledgeMistake: () => void;
  onSpeakSentence: (text: string) => void;
}) {
  const isMistakeReview = step.stepType === "MISTAKE_ENDING";
  const masked = maskTargetVerb(step.fullSentence, step.correctAnswer);
  const showFilledAnswer = isMistakeReview || isSolved;

  const options = React.useMemo(() => {
    const a = step.correctAnswer || "";
    const b =
      step.distractorOption &&
      step.distractorOption.toLowerCase() !== a.toLowerCase()
        ? step.distractorOption
        : a.toLowerCase() === "suis"
          ? "sont"
          : "suis";
    return [a, b];
  }, [step.id, step.correctAnswer, step.distractorOption]);

  return (
    <Reveal
      key={step.id}
      y={12}
      duration={0.3}
      className="flex flex-col gap-3 rounded-2xl border-2 border-b-4 border-slate-200 bg-white p-4 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-black uppercase ${
            isMistakeReview
              ? "bg-amber-100 text-amber-900"
              : "bg-indigo-100 text-indigo-800"
          }`}
        >
          {isMistakeReview ? (
            <>
              <Wrench className="h-3 w-3" />
              Question #{step.number} • Grammar Fix
            </>
          ) : (
            <>
              <Zap className="h-3 w-3" />
              Fill in the Blank • {step.verbLabel}
            </>
          )}
        </span>

        <button
          type="button"
          onClick={() =>
            onSpeakSentence(
              showFilledAnswer ? step.fullSentence : step.correctAnswer,
            )
          }
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-700 hover:bg-slate-200"
        >
          <Volume2 className="h-3 w-3" />
          <span>Hear Target</span>
        </button>
      </div>

      <p className="text-xs font-bold text-slate-600">
        {isMistakeReview
          ? "Review the correct verb ending below, then click Got It:"
          : "Choose, say, or type the correct verb to complete this sentence:"}
      </p>

      <div className="rounded-xl border-2 border-slate-200 bg-slate-50 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5 text-base sm:text-lg font-black text-slate-900">
          <span>{masked.before}</span>
          {showFilledAnswer ? (
            <span className="inline-flex items-center gap-1 rounded-lg border-2 border-emerald-500 bg-emerald-100 px-2.5 py-0.5 text-emerald-900">
              <Check className="h-4 w-4 text-emerald-600 stroke-[3]" />
              {masked.answer}
            </span>
          ) : (
            <span className="inline-flex min-w-[72px] items-center justify-center rounded-lg border-2 border-dashed border-indigo-400 bg-indigo-50 px-3 py-0.5 text-sm font-black text-indigo-600">
              ?
            </span>
          )}
          <span>{masked.after}</span>
        </div>

        <p className="mt-1.5 text-xs font-bold text-slate-500">
          🇬🇧 Translation:{" "}
          <span className="italic text-slate-700">
            &ldquo;{step.translation}&rdquo;
          </span>
        </p>
      </div>

      <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-2.5 text-xs font-bold leading-snug text-indigo-950">
        {showFilledAnswer ? (
          <span>💡 {step.endingTip}</span>
        ) : (
          <span>
            💡 <strong>Clue:</strong> Look at the subject pronoun at the start
            of the sentence and pick the matching verb form below.
          </span>
        )}
      </div>

      {isMistakeReview ? (
        <button
          type="button"
          onClick={onAcknowledgeMistake}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-3 text-xs sm:text-sm font-black text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5"
        >
          <Check className="h-4 w-4 stroke-[3]" />
          <span>Got It — Next Step</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      ) : (
        <div className="space-y-1.5 pt-1">
          <div className="grid grid-cols-2 gap-2.5">
            {options.map((opt, idx) => {
              const isCorrect =
                opt.trim().toLowerCase() ===
                step.correctAnswer.trim().toLowerCase();
              const wasPickedWrong = practicePicked === opt && !isCorrect;
              const wasPickedRight = isSolved && isCorrect;

              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onPickOption(opt, isCorrect)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-b-4 py-2.5 text-sm font-black transition active:translate-y-0.5 ${
                    wasPickedRight
                      ? "border-emerald-700 bg-emerald-500 text-white"
                      : wasPickedWrong
                        ? "border-rose-300 bg-rose-50 text-rose-700"
                        : idx === 0
                          ? "border-sky-500 border-b-blue-700 bg-gradient-to-b from-sky-400 to-blue-600 text-white hover:brightness-105"
                          : "border-indigo-500 border-b-indigo-800 bg-gradient-to-b from-indigo-500 to-purple-600 text-white hover:brightness-105"
                  }`}
                >
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Reveal>
  );
}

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
    isStepSolved,
    setIsStepSolved,
    setWhiteboardCoachCard,
    speakText,
  } = useSheet();

  const { state: agentState } = useVoiceAssistant();
  const { localParticipant } = useLocalParticipant();

  const [secondsLeft, setSecondsLeft] = useState(remainingOnJoin);
  const [practicePicked, setPracticePicked] = useState<string | null>(null);

  const [agentSubtitle, setAgentSubtitle] = useState<string>("");
  const [agentTranslation, setAgentTranslation] = useState<string>("");
  const [userLiveTranscript, setUserLiveTranscript] = useState<string>("");
  const [typedInput, setTypedInput] = useState<string>("");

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
    if (
      !activeReviewStep &&
      currentReviewStepIdx >= reviewSteps.length &&
      reviewSteps.length > 0
    ) {
      const t = setTimeout(() => finishCall(), 800);
      return () => clearTimeout(t);
    }
  }, [activeReviewStep, currentReviewStepIdx, reviewSteps.length, finishCall]);

  useEffect(() => {
    setPracticePicked(null);
    setIsStepSolved(false);
    setUserLiveTranscript("");
    if (!activeReviewStep) return;

    focusQuestionFromAgent(activeReviewStep.questionId);

    const defaultSpeech =
      activeReviewStep.coachSpeech ||
      (activeReviewStep.stepType === "MISTAKE_ENDING"
        ? `Let's look at question #${activeReviewStep.number}. ${activeReviewStep.endingTip}`
        : `How do you say "${activeReviewStep.translation}"? Pick or say the right form of ${activeReviewStep.verbLabel}.`);

    setAgentSubtitle(defaultSpeech);
    setAgentTranslation(activeReviewStep.translation);

    if (
      localParticipant &&
      announcedStepIdRef.current !== activeReviewStep.id
    ) {
      announcedStepIdRef.current = activeReviewStep.id;
      const t = setTimeout(() => {
        void sendToAgent({
          action: "SPEAK_STEP",
          questionId: activeReviewStep.questionId,
          coachSpeech: defaultSpeech,
          translation: activeReviewStep.translation,
        });
      }, 400);
      return () => clearTimeout(t);
    }
  }, [
    activeReviewStep,
    localParticipant,
    focusQuestionFromAgent,
    sendToAgent,
    setIsStepSolved,
  ]);

  useEffect(() => {
    if (!pendingCommand || pendingCommand.id === lastSentCmdIdRef.current) {
      return;
    }
    lastSentCmdIdRef.current = pendingCommand.id;
    void sendToAgent(pendingCommand.payload);
  }, [pendingCommand, sendToAgent]);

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

  const handleCorrectAnswer = useCallback(() => {
    if (!activeReviewStep || isStepSolved) return;
    setIsStepSolved(true);
    playSfx("correct");
    speakText(activeReviewStep.fullSentence);
    setTimeout(() => {
      void acknowledgeAndAdvanceStep();
    }, 950);
  }, [
    activeReviewStep,
    isStepSolved,
    setIsStepSolved,
    speakText,
    acknowledgeAndAdvanceStep,
  ]);

  useDataChannel("spoon-meta", (msg) => {
    try {
      const payload = JSON.parse(new TextDecoder().decode(msg.payload));

      if (payload.type === "AGENT_TURN" && payload.text) {
        setAgentSubtitle(String(payload.text));
        if (payload.translation) {
          setAgentTranslation(String(payload.translation));
        }
      } else if (
        payload.type === "SHEET_COACH_CARD" &&
        payload.targetPhrase
      ) {
        setWhiteboardCoachCard({
          targetPhrase: String(payload.targetPhrase),
          pronunciationTip: payload.pronunciationTip
            ? String(payload.pronunciationTip)
            : undefined,
          meaning: payload.meaning ? String(payload.meaning) : undefined,
          emoji: payload.emoji ? String(payload.emoji) : "🗣️",
        });
        setAgentTranslation(
          `${payload.targetPhrase}${
            payload.meaning ? ` = "${payload.meaning}"` : ""
          }`,
        );
      } else if (
        payload.type === "USER_TRANSCRIPT_STREAM" ||
        payload.type === "TURN_META"
      ) {
        const spokenRaw = String(
          payload.text || payload.originalText || "",
        ).trim();
        if (spokenRaw) {
          setUserLiveTranscript(spokenRaw);
        }
        if (activeReviewStep) {
          const spokenLower = spokenRaw.toLowerCase();
          const targetAns = activeReviewStep.correctAnswer.toLowerCase();
          if (spokenLower && targetAns && spokenLower.includes(targetAns)) {
            handleCorrectAnswer();
          }
        }
      } else if (payload.type === "SHEET_TIME_UP") {
        finishCall();
      }
    } catch {}
  });

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = typedInput.trim();
    if (!cleaned) return;

    setUserLiveTranscript(cleaned);
    setTypedInput("");

    if (activeReviewStep) {
      const target = activeReviewStep.correctAnswer.trim().toLowerCase();
      const fullSent = activeReviewStep.fullSentence.trim().toLowerCase();
      const inputLower = cleaned.toLowerCase();

      if (
        inputLower === target ||
        inputLower === fullSent ||
        inputLower.split(/\s+/).includes(target)
      ) {
        handleCorrectAnswer();
        return;
      }

      if (
        activeReviewStep.distractorOption &&
        inputLower === activeReviewStep.distractorOption.trim().toLowerCase()
      ) {
        setPracticePicked(activeReviewStep.distractorOption);
        playSfx("wrong");
        toast.info(
          `Not quite! For this subject, use "${activeReviewStep.correctAnswer}".`,
        );
        return;
      }
    }

    void sendToAgent({
      action: "USER_TEXT_INPUT",
      text: cleaned,
      questionId: activeReviewStep?.questionId || "",
    });
  };

  const totalSteps = Math.max(1, reviewSteps.length);
  const stepNum = Math.min(totalSteps, currentReviewStepIdx + 1);

  return (
    <div className="flex h-full flex-col bg-slate-50">
      <RoomAudioRenderer />

      <CoachTopBar
        coachName={coachName}
        coachAvatarUrl={coachAvatarUrl}
        isSpeaking={agentState === "speaking"}
        stepNum={stepNum}
        totalSteps={totalSteps}
        secondsLeft={secondsLeft}
      />

      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        <CoachSubtitleBubble
          coachName={coachName}
          spokenText={
            agentSubtitle ||
            `Let's practice step ${stepNum} together! Look at the sentence below.`
          }
          translationText={agentTranslation}
          onHearAgain={() => {
            if (activeReviewStep) {
              void sendToAgent({
                action: "SPEAK_STEP",
                questionId: activeReviewStep.questionId,
                coachSpeech: agentSubtitle || activeReviewStep.coachSpeech,
                translation: activeReviewStep.translation,
              });
            }
          }}
        />

        {activeReviewStep && (
          <ActiveExerciseStageCard
            step={activeReviewStep}
            practicePicked={practicePicked}
            isSolved={isStepSolved}
            onPickOption={(opt, isCorrect) => {
              setPracticePicked(opt);
              if (isCorrect) {
                handleCorrectAnswer();
              } else {
                playSfx("wrong");
                toast.info(
                  `Use "${activeReviewStep.correctAnswer}" for this subject!`,
                );
              }
            }}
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

      <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white p-3">
        <form onSubmit={handleTypedSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={
              activeReviewStep
                ? `Type answer (e.g. "${activeReviewStep.correctAnswer}") or ask ${coachName}...`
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

export function SheetAiSidebar() {
  const {
    sheet,
    setActiveTab,
    isAnalyzingSheet,
    analysisFeedLines,
    reviewSteps,
    isAiUnlocked,
    isAiTimeExhausted,
    isAiReviewFinished,
    remainingVoiceSeconds,
    spriteEnergy,
    isRecharging,
    rechargeWithEnergy,
    checkAnswersAndUnlockAi,
    finishAiSessionOnTimeUp,
    setIsAiSessionLive,
    activeChoiceHint,
    setActiveChoiceHint,
    speakText,
  } = useSheet();

  const { profile, spriteName, avatarSrc } = useSprite();
  const coachName = spriteName || "Vox";
  const coachAvatarUrl =
    avatarSrc || profile?.sprite?.avatarUrl || "/sprite-m.png";

  const [isConnecting, setIsConnecting] = useState(false);
  const [liveSession, setLiveSession] = useState<{
    token: string;
    wsUrl: string;
    remainingSeconds: number;
  } | null>(null);

  const remainingMins = Math.max(1, Math.ceil(remainingVoiceSeconds / 60));
  const mistakesCount = reviewSteps.filter(
    (s) => s.stepType === "MISTAKE_ENDING",
  ).length;

  const isDoneWithAiHelper = isAiTimeExhausted || isAiReviewFinished;

  const handleStart = async () => {
    if (!isAiUnlocked) {
      await checkAnswersAndUnlockAi();
      return;
    }
    if (isConnecting || isDoneWithAiHelper) return;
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
        if (res.status === 403) {
          await finishAiSessionOnTimeUp(600);
          return;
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
    } catch (err: any) {
      toast.error(err?.message || "Failed to start voice tutor");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = useCallback(
    async (elapsedSec: number) => {
      setLiveSession(null);
      setIsAiSessionLive(false);
      await finishAiSessionOnTimeUp(elapsedSec);
    },
    [finishAiSessionOnTimeUp, setIsAiSessionLive],
  );

  return (
    <Reveal
      as="aside"
      x={14}
      y={0}
      duration={0.35}
      className="flex h-full w-full shrink-0 flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-slate-50 shadow-sm md:w-[360px] lg:w-[400px] print:hidden"
    >
      {liveSession ? (
        <LiveKitRoom
          serverUrl={liveSession.wsUrl}
          token={liveSession.token}
          connect={true}
          audio={true}
          video={false}
          className="flex h-full flex-col"
        >
          <ConnectedOneOnOneStage
            coachName={coachName}
            coachAvatarUrl={coachAvatarUrl}
            remainingOnJoin={liveSession.remainingSeconds}
            onDisconnect={(elapsed) => void handleDisconnect(elapsed)}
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

            {/* MINI ANALYZING FEED */}
            {isAnalyzingSheet ? (
              <Reveal
                key="analyzing"
                y={10}
                duration={0.25}
                className="space-y-2.5 rounded-2xl border-2 border-indigo-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center gap-2 text-xs font-black text-indigo-700">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing Your Worksheet...</span>
                </div>
                <div className="space-y-1.5 pt-1">
                  {analysisFeedLines.map((line, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 text-xs font-bold text-slate-600"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{line}</span>
                    </div>
                  ))}
                </div>
              </Reveal>
            ) : isDoneWithAiHelper ? (
              <Reveal
                key="done"
                y={10}
                duration={0.3}
                className="space-y-3 rounded-2xl border-2 border-b-4 border-emerald-300 bg-emerald-50/80 p-5 text-center"
              >
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <div>
                  <span className="inline-block rounded-full bg-emerald-200/80 px-2.5 py-0.5 text-[10px] font-black text-emerald-900 uppercase">
                    {isAiTimeExhausted
                      ? "10m AI Session Limit Reached"
                      : "AI Coaching Complete"}
                  </span>
                  <h4 className="mt-1.5 text-base font-black text-emerald-950">
                    Sheet Completed &amp; Saved! 🎉
                  </h4>
                  <p className="mt-1 text-xs font-semibold leading-relaxed text-emerald-800">
                    Your verb endings are locked in with {coachName} and this
                    sheet is marked <strong>Completed</strong>.
                  </p>
                </div>
              </Reveal>
            ) : isAiUnlocked ? (
              <Reveal
                key="unlocked"
                y={10}
                duration={0.3}
                className="space-y-2.5 rounded-2xl border-2 border-emerald-200 bg-white p-4 shadow-2xs"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 uppercase">
                  <CheckCircle2 className="h-3 w-3" />
                  Analysis Ready • {reviewSteps.length} Guided Steps
                </span>
                <h4 className="text-sm font-black text-slate-900">
                  {mistakesCount > 0
                    ? `${mistakesCount} Ending${mistakesCount > 1 ? "s" : ""} to Review + 2 Verb Rounds`
                    : "12/12 Correct! 2 Quick Verb Rounds"}
                </h4>
                <p className="text-xs font-semibold leading-relaxed text-slate-500">
                  Start your 1-on-1 session below. {coachName} will open the{" "}
                  <strong>AI Whiteboard</strong>, explain any missed endings,
                  and practice{" "}
                  <strong>{sheet.targets?.[0] || "avoir"}</strong> &amp;{" "}
                  <strong>{sheet.targets?.[1] || "être"}</strong> with live
                  subtitles!
                </p>
              </Reveal>
            ) : (
              <Reveal
                key="locked"
                y={10}
                duration={0.3}
                className="rounded-2xl border border-slate-200 bg-white p-4 text-xs font-semibold leading-relaxed text-slate-500"
              >
                1. Study the tables on <strong>Page 1</strong>.<br />
                2. Fill in the 12 blanks on <strong>Page 2</strong>.<br />
                3. Click <strong>Check Answers</strong> below to unlock{" "}
                <strong>{coachName}&apos;s AI Whiteboard</strong> &amp; 1-on-1
                voice review!
              </Reveal>
            )}

            {/* Quick 2-Choice Hint Card */}
            {activeChoiceHint && !isAnalyzingSheet && !isDoneWithAiHelper && (
              <Reveal
                key={activeChoiceHint.questionId}
                y={10}
                duration={0.25}
                className="rounded-2xl border-2 border-b-4 border-indigo-300 bg-white p-4 shadow-2xs"
              >
                <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-indigo-600 uppercase">
                  <HelpCircle className="h-3 w-3" />
                  Quick 2-Choice Hint (#{activeChoiceHint.number})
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
              </Reveal>
            )}
          </div>

          {/* Bottom Action Dock */}
          <div className="space-y-2 border-t border-slate-200 pt-4">
            {isDoneWithAiHelper ? (
              <div className="space-y-2">
                {spriteEnergy > 0 ? (
                  <button
                    type="button"
                    disabled={isRecharging}
                    onClick={() => void rechargeWithEnergy()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 px-4 py-3 text-xs sm:text-sm font-black text-slate-950 shadow-md transition hover:brightness-105 active:translate-y-0.5 disabled:opacity-50"
                  >
                    {isRecharging ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Zap className="h-4 w-4 fill-current" />
                    )}
                    <span>
                      {isRecharging
                        ? "Recharging..."
                        : `New 10m Session (1 ⚡ • ${spriteEnergy} left)`}
                    </span>
                  </button>
                ) : (
                  <a
                    href="/conversation"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-gradient-to-b from-indigo-500 to-purple-600 px-4 py-3 text-xs font-black text-white shadow-md transition hover:brightness-105"
                  >
                    <Zap className="h-4 w-4 text-amber-300" />
                    <span>0 ⚡ Left • Do 1 AI Chat to Refill 3 ⚡</span>
                  </a>
                )}

                <p className="text-center text-[11px] font-bold text-slate-400">
                  Free 10m allowance also resets automatically tomorrow.
                </p>

                <button
                  type="button"
                  onClick={() => setActiveTab("SUBMIT")}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-slate-700 transition hover:bg-slate-50"
                >
                  <Camera className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Upload Paper Photo (Optional)</span>
                </button>
              </div>
            ) : isAiUnlocked ? (
              <button
                type="button"
                onClick={() => void handleStart()}
                disabled={isConnecting || isAnalyzingSheet}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-3.5 text-xs sm:text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 disabled:opacity-40"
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
    </Reveal>
  );
}