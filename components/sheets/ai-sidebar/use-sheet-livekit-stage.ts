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
import { useSheet } from "@/context/sheet-context";

export function useSheetLivekitStage({
  remainingOnJoin,
  onDisconnect,
}: {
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
  const [agentSubtitle, setAgentSubtitle] = useState("");
  const [agentTranslation, setAgentTranslation] = useState("");
  const [userLiveTranscript, setUserLiveTranscript] = useState("");
  const [typedInput, setTypedInput] = useState("");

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

  // Auto-end when all steps finish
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

  // Announce active step
  useEffect(() => {
    setPracticePicked(null);
    setIsStepSolved(false);
    setUserLiveTranscript("");
    if (!activeReviewStep) return;

    focusQuestionFromAgent(activeReviewStep.questionId);

    const defaultSpeech =
      activeReviewStep.coachSpeech ||
      `How do you say "${activeReviewStep.translation}"?`;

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

  // Forward pending commands from context
  useEffect(() => {
    if (!pendingCommand || pendingCommand.id === lastSentCmdIdRef.current) {
      return;
    }
    lastSentCmdIdRef.current = pendingCommand.id;
    void sendToAgent(pendingCommand.payload);
  }, [pendingCommand, sendToAgent]);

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

  // LiveKit DataChannel listener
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
          pronunciationTip: payload.pronunciationTip,
          meaning: payload.meaning,
          emoji: payload.emoji || "🗣️",
        });
      } else if (
        payload.type === "USER_TRANSCRIPT_STREAM" ||
        payload.type === "TURN_META"
      ) {
        const spokenRaw = String(
          payload.text || payload.originalText || "",
        ).trim();
        if (spokenRaw) setUserLiveTranscript(spokenRaw);

        if (activeReviewStep) {
          const targetAns = activeReviewStep.correctAnswer.toLowerCase();
          if (spokenRaw && targetAns && spokenRaw.toLowerCase().includes(targetAns)) {
            handleCorrectAnswer();
          }
        }
      } else if (payload.type === "SHEET_TIME_UP") {
        finishCall();
      }
    } catch {}
  });

  const handlePickOption = useCallback(
    (opt: string, isCorrect: boolean) => {
      setPracticePicked(opt);
      if (isCorrect) {
        handleCorrectAnswer();
      } else {
        playSfx("wrong");
        toast.info(
          `Use "${activeReviewStep?.correctAnswer}" for this subject!`,
        );
      }
    },
    [activeReviewStep, handleCorrectAnswer],
  );

  const handleTypedSubmit = useCallback(
    (e: React.FormEvent) => {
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
            `Not quite! Use "${activeReviewStep.correctAnswer}" for this subject.`,
          );
          return;
        }
      }

      void sendToAgent({
        action: "USER_TEXT_INPUT",
        text: cleaned,
        questionId: activeReviewStep?.questionId || "",
      });
    },
    [typedInput, activeReviewStep, handleCorrectAnswer, sendToAgent],
  );

  const replayCurrentStepSpeech = useCallback(() => {
    if (!activeReviewStep) return;
    void sendToAgent({
      action: "SPEAK_STEP",
      questionId: activeReviewStep.questionId,
      coachSpeech: agentSubtitle || activeReviewStep.coachSpeech,
      translation: activeReviewStep.translation,
    });
  }, [activeReviewStep, agentSubtitle, sendToAgent]);

  return {
    isSpeaking: agentState === "speaking",
    secondsLeft,
    stepNum: Math.min(Math.max(1, reviewSteps.length), currentReviewStepIdx + 1),
    totalSteps: Math.max(1, reviewSteps.length),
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
  };
}