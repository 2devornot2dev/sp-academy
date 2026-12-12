// components/sheets/ai-sidebar/use-sheet-livekit-stage.ts
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

  const [agentSubtitle, setAgentSubtitle] = useState("");
  const [agentTranslation, setAgentTranslation] = useState("");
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
    if (localParticipant) {
      void localParticipant.setMicrophoneEnabled(false);
    }
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );
    onDisconnect(elapsed);
  }, [localParticipant, onDisconnect]);

  useEffect(() => {
    if (agentState === "listening" || agentState === "speaking") {
      setAgentReady(true);
    }
  }, [agentState]);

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

  // Sync phase when activeReviewStep changes
  useEffect(() => {
    if (activeReviewStep) {
      setAiPhase(
        activeReviewStep.stepType === "MISTAKE_ENDING" ? "REVIEW" : "PRACTICE",
      );
    } else if (
      currentReviewStepIdx >= reviewSteps.length &&
      reviewSteps.length > 0 &&
      !qaStartedRef.current
    ) {
      qaStartedRef.current = true;
      setAiPhase("QA");
      const vLabel = (sheet.targets || ["these verbs"]).join(" and ");
      setAgentSubtitle(
        `Awesome job on those pronunciation rounds! Before we wrap up, do you have any questions about ${vLabel} on this worksheet?`,
      );
      setAgentTranslation(
        "Press Push-to-Talk or type below to ask a question, or tap 'No Questions — Finish'.",
      );
      void sendToAgent({
        action: "START_QA_PHASE",
        targets: sheet.targets || [],
      });
    }
  }, [
    activeReviewStep,
    currentReviewStepIdx,
    reviewSteps.length,
    sheet.targets,
    sendToAgent,
  ]);

  // Announce each step ONCE when agentReady is true
  useEffect(() => {
    setPracticePicked(null);
    setPracticeSubStep("PICK_VERB");
    setIsStepSolved(false);
    setIsGradingPtt(false);
    setUserLiveTranscript("");
    setLastSpokenScore(null);

    if (!activeReviewStep) return;

    focusQuestionFromAgent(activeReviewStep.questionId);

    const defaultSpeech =
      activeReviewStep.coachSpeech ||
      `How do you say "${activeReviewStep.translation}"?`;

    setAgentSubtitle(defaultSpeech);
    setAgentTranslation(activeReviewStep.translation);

    if (
      localParticipant &&
      agentReady &&
      announcedStepIdRef.current !== activeReviewStep.id
    ) {
      announcedStepIdRef.current = activeReviewStep.id;
      void sendToAgent({
        action: "SPEAK_STEP",
        stepId: activeReviewStep.id,
        questionId: activeReviewStep.questionId,
        coachSpeech: defaultSpeech,
        translation: activeReviewStep.translation,
        targetSentence: activeReviewStep.fullSentence,
        phase:
          activeReviewStep.stepType === "MISTAKE_ENDING"
            ? "REVIEW"
            : "PRACTICE",
      });
    }
  }, [
    activeReviewStep,
    localParticipant,
    agentReady,
    focusQuestionFromAgent,
    sendToAgent,
    setIsStepSolved,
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

  // Advance to next step (or QA phase after Round 4)
  const advanceAfterStepComplete = useCallback(
    (opts?: {
      spokenAttempt?: boolean;
      spokenScore?: number;
      tapped?: boolean;
    }) => {
      if (!activeReviewStep) return;
      if (stepCompletedRef.current === activeReviewStep.id) return;
      stepCompletedRef.current = activeReviewStep.id;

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
          setAiPhase("QA");
          const vLabel = (sheet.targets || ["these verbs"]).join(" and ");
          setAgentSubtitle(
            `Awesome job on those 4 pronunciation rounds! Before we wrap up, do you have any questions about ${vLabel} on this worksheet?`,
          );
          setAgentTranslation(
            "Press Push-to-Talk or type below to ask a question, or tap 'No Questions — Finish'.",
          );
          void sendToAgent({
            action: "START_QA_PHASE",
            targets: sheet.targets || [],
          });
        } else {
          void acknowledgeAndAdvanceStep();
        }
      }, 1100);
    },
    [
      activeReviewStep,
      saveRowScore,
      recordMatrixForStep,
      currentReviewStepIdx,
      reviewSteps.length,
      sheet.targets,
      sendToAgent,
      acknowledgeAndAdvanceStep,
    ],
  );

  // SUB-STEP 1: User picks the verb -> Reveal sentence & transition to SUB-STEP 2 (PRONOUNCE with Push-to-Talk!)
  const handlePickOption = useCallback(
    (opt: string, isCorrect: boolean) => {
      setPracticePicked(opt);
      if (isCorrect && activeReviewStep) {
        setIsStepSolved(true); // Reveals the verb inside the sentence on Whiteboard!
        playSfx("correct");
        recordMatrixForStep(activeReviewStep, { tappedCorrect: 1 });

        // Transition to Sub-Step 2: Push-to-Talk Pronunciation!
        setPracticeSubStep("PRONOUNCE");
        setAgentSubtitle(
          `Spot on! Now press the Push-to-Talk mic button and say "${activeReviewStep.fullSentence}" out loud once.`,
        );
        setAgentTranslation(activeReviewStep.translation);

        void sendToAgent({
          action: "VERB_PICKED",
          questionId: activeReviewStep.questionId,
          targetSentence: activeReviewStep.fullSentence,
          translation: activeReviewStep.translation,
        });
      } else {
        playSfx("wrong");
        if (activeReviewStep) {
          recordMatrixForStep(activeReviewStep, { tappedWrong: 1 });
        }
        toast.info(
          `Use "${activeReviewStep?.correctAnswer}" for this subject!`,
        );
      }
    },
    [activeReviewStep, setIsStepSolved, recordMatrixForStep, sendToAgent],
  );

  // PUSH-TO-TALK CONTROLS (True manual mic control — zero background noise triggers!)
  const startPushToTalk = useCallback(async () => {
    if (!localParticipant || isPttRecording) return;
    setIsPttRecording(true);
    setUserLiveTranscript("Listening...");
    try {
      await sendToAgent({
        action: "START_PTT",
        targetSentence: activeReviewStep?.fullSentence || "",
      });
      await localParticipant.setMicrophoneEnabled(true);
    } catch {}
  }, [localParticipant, isPttRecording, sendToAgent, activeReviewStep]);

  const stopPushToTalk = useCallback(async () => {
    if (!localParticipant || !isPttRecording) return;
    setIsPttRecording(false);
    if (aiPhase === "PRACTICE") {
      setIsGradingPtt(true);
    }
    try {
      // Wait 350ms so trailing phoneme frames flush before muting
      await new Promise((r) => setTimeout(r, 350));
      await localParticipant.setMicrophoneEnabled(false);
      await sendToAgent({
        action: "COMMIT_PTT",
        targetSentence: activeReviewStep?.fullSentence || "",
      });
    } catch {}

    // Safety fallback: if TURN_META doesn't return within 3.5s in PRACTICE, advance cleanly (no forced retry!)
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
    setAiPhase("OUTRO");

    const vLabel = (sheet.targets || ["your verbs"]).join(" and ");
    setAgentSubtitle(
      `Great work locking in ${vLabel} today! Keep practicing those endings out loud, and remember to write out your answers on your paper worksheet and upload a photo to complete the sheet!`,
    );
    setAgentTranslation(
      "Session complete! Write out your verbs on paper and upload your photo.",
    );

    void sendToAgent({
      action: "START_OUTRO_PHASE",
      targets: sheet.targets || [],
    });

    setTimeout(() => {
      finishCall();
    }, 9000);
  }, [sheet.targets, sendToAgent, finishCall]);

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
        setAgentSubtitle(String(payload.text));
        if (payload.translation !== undefined) {
          setAgentTranslation(String(payload.translation || ""));
        }
        if (
          payload.phase &&
          ["REVIEW", "PRACTICE", "QA", "OUTRO"].includes(payload.phase)
        ) {
          setAiPhase(payload.phase as AiSessionPhase);
        }
      } else if (
        payload.type === "SHEET_PHASE_CHANGE" &&
        payload.phase === "OUTRO"
      ) {
        outroStartedRef.current = true;
        setAiPhase("OUTRO");
        setTimeout(() => finishCall(), 7500);
      } else if (payload.type === "SHEET_OUTRO_DONE") {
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

        // Single pronunciation attempt in PRACTICE -> record score & advance (no forced retry!)
        if (aiPhase === "PRACTICE" && activeReviewStep) {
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
        targets: sheet.targets || [],
        questionId: activeReviewStep?.questionId || "",
      });
    },
    [
      typedInput,
      aiPhase,
      activeReviewStep,
      practiceSubStep,
      handlePickOption,
      setIsStepSolved,
      advanceAfterStepComplete,
      sendToAgent,
      sheet.targets,
    ],
  );

  const replayCurrentStepSpeech = useCallback(() => {
    void sendToAgent({
      action: "SPEAK_STEP",
      stepId: activeReviewStep?.id || "",
      forceReplay: true,
      questionId: activeReviewStep?.questionId || "",
      coachSpeech: agentSubtitle || activeReviewStep?.coachSpeech || "",
      translation: agentTranslation || activeReviewStep?.translation || "",
      phase: aiPhase,
    });
  }, [activeReviewStep, agentSubtitle, agentTranslation, aiPhase, sendToAgent]);

  return {
    aiPhase,
    practiceSubStep,
    isPttRecording,
    isGradingPtt,
    agentState,
    isSpeaking: agentState === "speaking",
    secondsLeft,
    stepNum: Math.min(
      Math.max(1, reviewSteps.length),
      currentReviewStepIdx + 1,
    ),
    totalSteps: Math.max(1, reviewSteps.length),
    activeReviewStep,
    isStepSolved,
    practicePicked,
    agentSubtitle,
    agentTranslation,
    userLiveTranscript,
    lastSpokenScore,
    typedInput,
    setTypedInput,
    targets: sheet.targets || ["avoir", "être"],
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