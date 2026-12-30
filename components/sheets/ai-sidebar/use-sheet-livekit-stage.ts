// components/sheets/ai-sidebar/use-sheet-livekit-stage.ts
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useDataChannel,
  useLocalParticipant,
  useVoiceAssistant,
} from "@livekit/components-react";
import { toast } from "sonner";
import { playSfx } from "@/lib/sfx";
import { useSheet, foldAccents } from "@/context/sheet-context";
import { useMatrix } from "@/context/matrix-context";

export type AiSessionPhase = "REVIEW" | "PRACTICE" | "QA" | "OUTRO";
export type PracticeSubStep = "PICK_VERB" | "PRONOUNCE";

export type CoachTurnTone = "default" | "success" | "warning" | "qa";

export interface CoachTurn {
  kicker?: string;
  tone?: CoachTurnTone;
  message: string;
  focusPhrase?: string;
  subtext?: string;
}

function cleanTargetLabels(rawTargets?: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of rawTargets || []) {
    const cleaned = String(raw)
      .replace(/\s*\((?:Singulier|Pluriel)\)/gi, "")
      .trim();
    if (cleaned && !seen.has(cleaned.toLowerCase())) {
      seen.add(cleaned.toLowerCase());
      out.push(cleaned);
    }
  }
  return out;
}

const CORRECT_PRAISES = [
  "Nice one!",
  "You got it!",
  "Nailed it!",
  "Exactly right!",
  "Great pick!",
  "Yes, that's the one!",
  "Spot on!",
  "Awesome!",
];

const PRONOUNCE_PROMPTS: Array<{
  ui: string;
  spoken: (sentence: string) => string;
}> = [
  {
    ui: "Now tap the mic and say it out loud!",
    spoken: (s) => `Now tap the mic and say ${s}!`,
  },
  {
    ui: "Tap the mic and try saying the full sentence.",
    spoken: (s) => `Tap the mic and try saying ${s}.`,
  },
  {
    ui: "Your turn — hit the mic and say it once.",
    spoken: (s) => `Your turn — hit the mic and say ${s}.`,
  },
  {
    ui: "Lock it in! Tap the mic and read it out loud.",
    spoken: (s) => `Lock it in! Tap the mic and say ${s}.`,
  },
];

function drawNonRepeating<T>(pool: readonly T[], deckRef: { current: T[] }): T {
  if (deckRef.current.length === 0) {
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    deckRef.current = shuffled;
  }
  return deckRef.current.pop()!;
}

function buildStepCoachTurn(
  rawSpeech: string,
  opts: {
    translation?: string;
    fullSentence?: string;
    isMistake?: boolean;
  },
): CoachTurn {
  let text = rawSpeech
    .trim()
    .replace(/^[“"]|[”"]$/g, "")
    .replace(/\s*\(Singulier\)\s*and\s+[^\s!.?,]+\s*\(Pluriel\)/gi, "");

  let kicker: string | undefined;

  const roundMatch = text.match(/^(.*?)\s*Round\s+\d+\s+of\s+\d+:\s*(.+)$/i);
  if (roundMatch) {
    const lead = roundMatch[1].trim();
    const body = roundMatch[2].trim();
    if (lead) {
      const leadSentences = lead.split(/(?<=[!.])\s+/).filter(Boolean);
      kicker = leadSentences[0];
    }
    text = body;
  } else {
    text = text.replace(/^Round\s+\d+\s+of\s+\d+:\s*/i, "").trim();
  }

  const translation = (opts.translation || "").trim();
  const subtext =
    translation && !text.toLowerCase().includes(translation.toLowerCase())
      ? translation
      : undefined;

  return {
    kicker,
    tone: opts.isMistake ? "warning" : kicker ? "success" : "default",
    message: text,
    focusPhrase: opts.isMistake ? opts.fullSentence : undefined,
    subtext,
  };
}

export function useSheetLivekitStage({
  remainingOnJoin,
  onDisconnect,
}: {
  remainingOnJoin: number;
  onDisconnect: (elapsedSec: number) => void;
}) {
  const {
    sheet,
    targetLangCode,
    reviewSteps,
    currentReviewStepIdx,
    activeReviewStep,
    acknowledgeAndAdvanceStep,
    focusQuestionFromAgent,
    isStepSolved,
    setIsStepSolved,
    setWhiteboardCoachCard,
    saveRowScore,
    speakText,
  } = useSheet();

  const { trackInteraction, syncCart } = useMatrix();
  const { state: agentState } = useVoiceAssistant();
  const { localParticipant } = useLocalParticipant();

  const [secondsLeft, setSecondsLeft] = useState(remainingOnJoin);
  const [practicePicked, setPracticePicked] = useState<string | null>(null);
  const [practiceSubStep, setPracticeSubStep] =
    useState<PracticeSubStep>("PICK_VERB");
  const [isPttRecording, setIsPttRecording] = useState(false);
  const [isGradingPtt, setIsGradingPtt] = useState(false);

  const [coachTurn, setCoachTurn] = useState<CoachTurn>({
    message: "Let's practice together on the whiteboard!",
  });
  const [userLiveTranscript, setUserLiveTranscript] = useState("");
  const [lastSpokenScore, setLastSpokenScore] = useState<number | null>(null);
  const [typedInput, setTypedInput] = useState("");
  const [agentReady, setAgentReady] = useState(false);

  const [aiPhase, setAiPhase] = useState<AiSessionPhase>(() =>
    reviewSteps[0]?.stepType === "MISTAKE_ENDING" ? "REVIEW" : "PRACTICE",
  );

  const startedAtRef = useRef(Date.now());
  const endedRef = useRef(false);
  const announcedStepIdRef = useRef<string | null>(null);
  const stepCompletedRef = useRef<string | null>(null);
  const qaStartedRef = useRef(false);
  const outroStartedRef = useRef(false);
  const hasAgentSpokenRef = useRef(false);
  const prevAgentStateRef = useRef(agentState);

  const praiseDeckRef = useRef<string[]>([]);
  const promptDeckRef = useRef<typeof PRONOUNCE_PROMPTS>([]);

  const isSpeaking = agentState === "speaking";
  const cleanedTargets = useMemo(
    () => cleanTargetLabels(sheet.targets),
    [sheet.targets],
  );

  const stopAndMuteMic = useCallback(() => {
    setIsPttRecording(false);
    if (localParticipant) {
      void localParticipant.setMicrophoneEnabled(false);
    }
  }, [localParticipant]);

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
    stopAndMuteMic();
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );
    onDisconnect(elapsed);
  }, [stopAndMuteMic, onDisconnect]);

  useEffect(() => {
    if (localParticipant) {
      void localParticipant.setMicrophoneEnabled(false);
    }
  }, [localParticipant]);

  useEffect(() => {
    if (
      agentState === "listening" ||
      agentState === "speaking" ||
      agentState === "thinking"
    ) {
      setAgentReady(true);
    }
    if (agentState === "speaking") {
      hasAgentSpokenRef.current = true;
      if (prevAgentStateRef.current !== "speaking") {
        stopAndMuteMic();
      }
    }
    prevAgentStateRef.current = agentState;
  }, [agentState, stopAndMuteMic]);

  const recordMatrixForStep = useCallback(
    (
      step: NonNullable<typeof activeReviewStep>,
      opts: {
        tappedCorrect?: number;
        tappedWrong?: number;
        spokenAttempt?: boolean;
        spokenScore?: number;
      },
    ) => {
      const targetVerb = step.correctAnswer.trim().toLowerCase();
      if (targetVerb) {
        trackInteraction(targetVerb, {
          seen: 1,
          heard: 1,
          ...opts,
        });
      }

      const cleanWords = (step.fullSentence || "")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s']/gu, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 2);

      cleanWords.slice(0, 6).forEach((w) => {
        if (w !== targetVerb) {
          trackInteraction(w, {
            seen: 1,
            heard: 1,
            ...(opts.spokenAttempt
              ? { spokenAttempt: true, spokenScore: opts.spokenScore }
              : {}),
          });
        }
      });

      if (sheet.currentUserId) {
        void syncCart(sheet.currentUserId, targetLangCode);
      }
    },
    [trackInteraction, syncCart, sheet.currentUserId, targetLangCode],
  );

  // Sync phase when activeReviewStep changes — NEVER overwrite QA or OUTRO
  useEffect(() => {
    if (qaStartedRef.current || outroStartedRef.current) return;

    if (activeReviewStep) {
      setAiPhase(
        activeReviewStep.stepType === "MISTAKE_ENDING" ? "REVIEW" : "PRACTICE",
      );
    } else if (
      currentReviewStepIdx >= reviewSteps.length &&
      reviewSteps.length > 0
    ) {
      qaStartedRef.current = true;
      stopAndMuteMic();
      setAiPhase("QA");
      const vLabel =
        cleanedTargets.length > 0
          ? cleanedTargets.map((t) => `\`${t}\``).join(" and ")
          : "these verbs";
      setCoachTurn({
        kicker: "Awesome job on those pronunciation rounds!",
        tone: "qa",
        message: `Before we wrap up, do you have any questions about ${vLabel} on this worksheet?`,
        subtext: "Ask by voice, type below, or tap No Questions.",
      });
      void sendToAgent({
        action: "START_QA_PHASE",
        targets: cleanedTargets,
      });
    }
  }, [
    activeReviewStep,
    currentReviewStepIdx,
    reviewSteps.length,
    cleanedTargets,
    sendToAgent,
    stopAndMuteMic,
  ]);

  // 1) Reset per-step UI ONLY when activeReviewStep.id changes
  useEffect(() => {
    stopAndMuteMic();
    setPracticePicked(null);
    setPracticeSubStep("PICK_VERB");
    setIsStepSolved(false);
    setIsGradingPtt(false);
    setUserLiveTranscript("");
    setLastSpokenScore(null);

    if (!activeReviewStep) return;

    focusQuestionFromAgent(activeReviewStep.questionId);

    const rawSpeech =
      activeReviewStep.coachSpeech ||
      `How do you say "${activeReviewStep.translation}"?`;

    setCoachTurn(
      buildStepCoachTurn(rawSpeech, {
        translation: activeReviewStep.translation,
        fullSentence: activeReviewStep.fullSentence,
        isMistake: activeReviewStep.stepType === "MISTAKE_ENDING",
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeReviewStep?.id]);

  // 2) Announce each step ONCE when agentReady + localParticipant are live
  useEffect(() => {
    if (!activeReviewStep || !localParticipant || !agentReady) return;
    if (announcedStepIdRef.current === activeReviewStep.id) return;

    const rawSpeech =
      activeReviewStep.coachSpeech ||
      `How do you say "${activeReviewStep.translation}"?`;

    const turn = buildStepCoachTurn(rawSpeech, {
      translation: activeReviewStep.translation,
      fullSentence: activeReviewStep.fullSentence,
      isMistake: activeReviewStep.stepType === "MISTAKE_ENDING",
    });

    const payload = {
      action: "SPEAK_STEP",
      stepId: activeReviewStep.id,
      questionId: activeReviewStep.questionId,
      kicker: turn.kicker || "",
      coachSpeech: turn.message,
      focusPhrase: turn.focusPhrase || "",
      translation: turn.subtext || "",
      targetSentence: activeReviewStep.fullSentence,
      phase:
        activeReviewStep.stepType === "MISTAKE_ENDING" ? "REVIEW" : "PRACTICE",
    };

    announcedStepIdRef.current = activeReviewStep.id;
    void sendToAgent(payload);

    if (currentReviewStepIdx === 0 && !hasAgentSpokenRef.current) {
      const retryTimer = setTimeout(() => {
        if (
          !hasAgentSpokenRef.current &&
          !endedRef.current &&
          announcedStepIdRef.current === activeReviewStep.id
        ) {
          void sendToAgent({ ...payload, forceReplay: true });
        }
      }, 1800);
      return () => clearTimeout(retryTimer);
    }
  }, [
    activeReviewStep,
    currentReviewStepIdx,
    localParticipant,
    agentReady,
    sendToAgent,
  ]);

  // 10m countdown timer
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

  // Advance to next step (or QA phase after final round)
  const advanceAfterStepComplete = useCallback(
    (opts?: {
      spokenAttempt?: boolean;
      spokenScore?: number;
      tapped?: boolean;
    }) => {
      if (!activeReviewStep) return;
      if (stepCompletedRef.current === activeReviewStep.id) return;
      stepCompletedRef.current = activeReviewStep.id;

      stopAndMuteMic();
      setIsGradingPtt(false);
      playSfx("correct");

      if (opts?.spokenScore !== undefined) {
        setLastSpokenScore(opts.spokenScore);
        if (activeReviewStep.rowId) {
          saveRowScore(activeReviewStep.rowId, opts.spokenScore);
        }
      }

      recordMatrixForStep(activeReviewStep, {
        tappedCorrect: opts?.tapped ? 1 : 0,
        spokenAttempt: Boolean(opts?.spokenAttempt),
        spokenScore: opts?.spokenScore,
      });

      const isFinalStep = currentReviewStepIdx + 1 >= reviewSteps.length;
      setTimeout(() => {
        if (isFinalStep) {
          qaStartedRef.current = true;
          stopAndMuteMic();
          setAiPhase("QA");
          const vLabel =
            cleanedTargets.length > 0
              ? cleanedTargets.map((t) => `\`${t}\``).join(" and ")
              : "these verbs";
          setCoachTurn({
            kicker: "Awesome job on those pronunciation rounds!",
            tone: "qa",
            message: `Before we wrap up, do you have any questions about ${vLabel} on this worksheet?`,
            subtext: "Ask by voice, type below, or tap No Questions.",
          });
          void sendToAgent({
            action: "START_QA_PHASE",
            targets: cleanedTargets,
          });
        } else {
          void acknowledgeAndAdvanceStep();
        }
      }, 1100);
    },
    [
      activeReviewStep,
      stopAndMuteMic,
      saveRowScore,
      recordMatrixForStep,
      currentReviewStepIdx,
      reviewSteps.length,
      cleanedTargets,
      sendToAgent,
      acknowledgeAndAdvanceStep,
    ],
  );

  // SUB-STEP 1: User picks the verb -> Reveal sentence & transition to PRONOUNCE
  const handlePickOption = useCallback(
    (opt: string, isCorrect: boolean) => {
      setPracticePicked(opt);
      if (isCorrect && activeReviewStep) {
        stopAndMuteMic();
        setIsStepSolved(true);
        playSfx("correct");
        recordMatrixForStep(activeReviewStep, { tappedCorrect: 1 });

        const praise = drawNonRepeating(CORRECT_PRAISES, praiseDeckRef);
        const prompt = drawNonRepeating(PRONOUNCE_PROMPTS, promptDeckRef);
        const spokenOverride = `${praise} ${prompt.spoken(activeReviewStep.fullSentence)}`;

        setPracticeSubStep("PRONOUNCE");
        setCoachTurn({
          kicker: praise,
          tone: "success",
          message: prompt.ui,
          focusPhrase: activeReviewStep.fullSentence,
          subtext: activeReviewStep.translation,
        });

        void sendToAgent({
          action: "VERB_PICKED",
          questionId: activeReviewStep.questionId,
          targetSentence: activeReviewStep.fullSentence,
          translation: activeReviewStep.translation,
          kicker: praise,
          coachSpeech: prompt.ui,
          spokenOverride,
        });
      } else {
        playSfx("wrong");
        if (activeReviewStep) {
          recordMatrixForStep(activeReviewStep, { tappedWrong: 1 });
          setCoachTurn((prev) => ({
            ...prev,
            kicker: `Not quite "${opt}" — try the other option!`,
            tone: "warning",
          }));
        }
        toast.info(
          `Use "${activeReviewStep?.correctAnswer}" for this subject!`,
        );
      }
    },
    [
      activeReviewStep,
      stopAndMuteMic,
      setIsStepSolved,
      recordMatrixForStep,
      sendToAgent,
    ],
  );

  const canUseMicNow =
    !isSpeaking &&
    !isGradingPtt &&
    aiPhase !== "OUTRO" &&
    (aiPhase === "QA" ||
      (aiPhase === "PRACTICE" && practiceSubStep === "PRONOUNCE"));

  const startPushToTalk = useCallback(async () => {
    if (!localParticipant || isPttRecording || !canUseMicNow) return;
    setIsPttRecording(true);
    setUserLiveTranscript("");
    try {
      await sendToAgent({
        action: "START_PTT",
        targetSentence: activeReviewStep?.fullSentence || "",
      });
      await localParticipant.setMicrophoneEnabled(true);
    } catch {
      setIsPttRecording(false);
    }
  }, [
    localParticipant,
    isPttRecording,
    canUseMicNow,
    sendToAgent,
    activeReviewStep,
  ]);

  const stopPushToTalk = useCallback(async () => {
    if (!localParticipant || !isPttRecording) return;
    setIsPttRecording(false);
    if (aiPhase === "PRACTICE") {
      setIsGradingPtt(true);
    }
    try {
      await new Promise((r) => setTimeout(r, 350));
      await localParticipant.setMicrophoneEnabled(false);
      await sendToAgent({
        action: "COMMIT_PTT",
        targetSentence: activeReviewStep?.fullSentence || "",
      });
    } catch {}

    if (aiPhase === "PRACTICE" && activeReviewStep) {
      const stepIdAtCommit = activeReviewStep.id;
      setTimeout(() => {
        if (stepCompletedRef.current !== stepIdAtCommit) {
          advanceAfterStepComplete({ spokenAttempt: true, spokenScore: 86 });
        }
      }, 3500);
    }
  }, [
    localParticipant,
    isPttRecording,
    aiPhase,
    sendToAgent,
    activeReviewStep,
    advanceAfterStepComplete,
  ]);

  const togglePushToTalk = useCallback(() => {
    if (isPttRecording) {
      void stopPushToTalk();
    } else {
      void startPushToTalk();
    }
  }, [isPttRecording, stopPushToTalk, startPushToTalk]);

  const triggerOutroPhase = useCallback(() => {
    if (outroStartedRef.current) return;
    outroStartedRef.current = true;
    stopAndMuteMic();
    setIsGradingPtt(false);
    setAiPhase("OUTRO");

    if (currentReviewStepIdx === reviewSteps.length - 1) {
      void acknowledgeAndAdvanceStep();
    }

    const vLabel =
      cleanedTargets.length > 0
        ? cleanedTargets.map((t) => `\`${t}\``).join(" and ")
        : "your verbs";
    setCoachTurn({
      kicker: "Session Complete",
      tone: "success",
      message: `Great work locking in ${vLabel} today! Keep practicing those endings out loud, and write your answers on your paper sheet to upload a photo whenever you're ready.`,
    });

    void sendToAgent({
      action: "START_OUTRO_PHASE",
      targets: cleanedTargets,
    });

    setTimeout(() => {
      finishCall();
    }, 9000);
  }, [
    stopAndMuteMic,
    currentReviewStepIdx,
    reviewSteps.length,
    acknowledgeAndAdvanceStep,
    cleanedTargets,
    sendToAgent,
    finishCall,
  ]);

  // LiveKit DataChannel listener
  useDataChannel("spoon-meta", (msg) => {
    try {
      const payload = JSON.parse(new TextDecoder().decode(msg.payload));

      if (payload.type === "SHEET_AGENT_READY") {
        setAgentReady(true);
      } else if (payload.type === "AGENT_TURN" && payload.text) {
        if (
          (qaStartedRef.current || outroStartedRef.current) &&
          (payload.phase === "PRACTICE" || payload.phase === "REVIEW")
        ) {
          return;
        }
        hasAgentSpokenRef.current = true;

        const nextPhase =
          payload.phase &&
          ["REVIEW", "PRACTICE", "QA", "OUTRO"].includes(payload.phase)
            ? (payload.phase as AiSessionPhase)
            : aiPhase;

        if (nextPhase === "QA") qaStartedRef.current = true;
        if (nextPhase === "OUTRO") {
          outroStartedRef.current = true;
          stopAndMuteMic();
        }
        if (payload.phase && nextPhase !== aiPhase) {
          setAiPhase(nextPhase);
        }

        const kicker = String(payload.kicker || "").trim() || undefined;
        const message = String(payload.text || "").trim();
        const focusPhrase =
          String(payload.focusPhrase || "").trim() || undefined;
        const rawTranslation = String(payload.translation || "").trim();
        const subtext =
          rawTranslation &&
          !message.toLowerCase().includes(rawTranslation.toLowerCase())
            ? rawTranslation
            : undefined;

        const tone: CoachTurnTone =
          nextPhase === "OUTRO"
            ? "success"
            : nextPhase === "QA"
              ? "qa"
              : kicker
                ? "success"
                : "default";

        setCoachTurn({
          kicker: kicker || (nextPhase === "QA" ? "Worksheet Q&A" : undefined),
          tone,
          message,
          focusPhrase,
          subtext,
        });
      } else if (
        payload.type === "SHEET_PHASE_CHANGE" &&
        payload.phase === "OUTRO"
      ) {
        outroStartedRef.current = true;
        stopAndMuteMic();
        setIsGradingPtt(false);
        setAiPhase("OUTRO");
        if (currentReviewStepIdx === reviewSteps.length - 1) {
          void acknowledgeAndAdvanceStep();
        }
        setTimeout(() => finishCall(), 7500);
      } else if (payload.type === "SHEET_OUTRO_DONE") {
        stopAndMuteMic();
        setTimeout(() => finishCall(), 800);
      } else if (
        payload.type === "SHEET_COACH_CARD" &&
        payload.targetPhrase
      ) {
        setWhiteboardCoachCard({
          targetPhrase: String(payload.targetPhrase),
          pronunciationTip: payload.pronunciationTip,
          meaning: payload.meaning,
          emoji: payload.emoji || "🗣️",
        });
      } else if (payload.type === "USER_TRANSCRIPT_STREAM") {
        const spokenRaw = String(payload.text || "").trim();
        if (spokenRaw) setUserLiveTranscript(spokenRaw);
      } else if (payload.type === "TURN_META") {
        const spokenRaw = String(
          payload.originalText || payload.text || "",
        ).trim();
        if (spokenRaw) setUserLiveTranscript(spokenRaw);

        const pronScore =
          typeof payload.pronunciation?.accuracyScore === "number"
            ? Math.round(payload.pronunciation.accuracyScore)
            : typeof payload.pronunciation?.overallScore === "number"
              ? Math.round(payload.pronunciation.overallScore)
              : 88;

        if (aiPhase === "PRACTICE" && activeReviewStep) {
          stopAndMuteMic();
          setIsStepSolved(true);
          advanceAfterStepComplete({
            spokenAttempt: true,
            spokenScore: pronScore,
          });
        }
      } else if (payload.type === "SHEET_TIME_UP") {
        finishCall();
      }
    } catch {}
  });

  const handleTypedSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const cleaned = typedInput.trim();
      if (!cleaned) return;

      stopAndMuteMic();
      setUserLiveTranscript(cleaned);
      setTypedInput("");

      if (aiPhase === "PRACTICE" && activeReviewStep) {
        const target = foldAccents(activeReviewStep.correctAnswer);
        const fullSent = foldAccents(activeReviewStep.fullSentence);
        const inputFolded = foldAccents(cleaned);

        if (inputFolded === target && practiceSubStep === "PICK_VERB") {
          handlePickOption(activeReviewStep.correctAnswer, true);
          return;
        }
        if (inputFolded === fullSent) {
          setIsStepSolved(true);
          advanceAfterStepComplete({ tapped: true });
          return;
        }
      }

      void sendToAgent({
        action: "USER_TEXT_INPUT",
        text: cleaned,
        phase: aiPhase,
        targets: cleanedTargets,
        questionId: activeReviewStep?.questionId || "",
      });
    },
    [
      typedInput,
      stopAndMuteMic,
      aiPhase,
      activeReviewStep,
      practiceSubStep,
      handlePickOption,
      setIsStepSolved,
      advanceAfterStepComplete,
      sendToAgent,
      cleanedTargets,
    ],
  );

  const replayCurrentStepSpeech = useCallback(() => {
    stopAndMuteMic();
    void sendToAgent({
      action: "SPEAK_STEP",
      stepId: activeReviewStep?.id || "",
      forceReplay: true,
      questionId: activeReviewStep?.questionId || "",
      kicker: coachTurn.kicker || "",
      coachSpeech: coachTurn.message || activeReviewStep?.coachSpeech || "",
      focusPhrase: coachTurn.focusPhrase || "",
      translation: coachTurn.subtext || activeReviewStep?.translation || "",
      phase: aiPhase,
    });
  }, [stopAndMuteMic, activeReviewStep, coachTurn, aiPhase, sendToAgent]);

  const isListening = Boolean(
    isPttRecording &&
      !isSpeaking &&
      aiPhase !== "OUTRO" &&
      (aiPhase === "QA" ||
        (aiPhase === "PRACTICE" && practiceSubStep === "PRONOUNCE")),
  );

  return {
    aiPhase,
    practiceSubStep,
    isPttRecording: isListening,
    isListening,
    isGradingPtt,
    agentState,
    isSpeaking,
    secondsLeft,
    stepNum: Math.min(
      Math.max(1, reviewSteps.length),
      currentReviewStepIdx + 1,
    ),
    totalSteps: Math.max(1, reviewSteps.length),
    activeReviewStep,
    isStepSolved,
    practicePicked,
    coachTurn,
    agentSubtitle: coachTurn.message,
    agentTranslation: coachTurn.subtext || "",
    userLiveTranscript,
    lastSpokenScore,
    typedInput,
    setTypedInput,
    targets: cleanedTargets.length > 0 ? cleanedTargets : ["avoir", "être"],
    handlePickOption,
    togglePushToTalk,
    skipPronunciationStep: () => advanceAfterStepComplete({ tapped: true }),
    handleTypedSubmit,
    triggerOutroPhase,
    replayCurrentStepSpeech,
    acknowledgeAndAdvanceStep: () => advanceAfterStepComplete({ tapped: true }),
    speakText,
    finishCall,
  };
}