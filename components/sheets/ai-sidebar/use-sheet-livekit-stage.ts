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
    pendingCommand,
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
  const [agentSubtitle, setAgentSubtitle] = useState("");
  const [agentTranslation, setAgentTranslation] = useState("");
  const [userLiveTranscript, setUserLiveTranscript] = useState("");
  const [lastSpokenScore, setLastSpokenScore] = useState<number | null>(null);
  const [typedInput, setTypedInput] = useState("");
  const [agentReady, setAgentReady] = useState(false);

  // Explicit 4-phase state: REVIEW -> PRACTICE -> QA -> OUTRO
  const [aiPhase, setAiPhase] = useState<AiSessionPhase>(() =>
    reviewSteps[0]?.stepType === "MISTAKE_ENDING" ? "REVIEW" : "PRACTICE",
  );

  const startedAtRef = useRef(Date.now());
  const endedRef = useRef(false);
  const lastSentCmdIdRef = useRef<number | null>(null);
  const announcedStepIdRef = useRef<string | null>(null);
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
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );
    onDisconnect(elapsed);
  }, [onDisconnect]);

  // Mark agent ready when LiveKit voice assistant transitions to listening/speaking
  useEffect(() => {
    if (agentState === "listening" || agentState === "speaking") {
      setAgentReady(true);
    }
  }, [agentState]);

  // Record Word Matrix interactions (verb + phrase words) and flush cart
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

      // Also track subject + verb chunk & individual words from the full sentence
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

  // Sync phase when activeReviewStep changes, OR transition to Phase 3 (QA) when steps finish!
  useEffect(() => {
    if (activeReviewStep) {
      const nextPhase: AiSessionPhase =
        activeReviewStep.stepType === "MISTAKE_ENDING" ? "REVIEW" : "PRACTICE";
      setAiPhase(nextPhase);
    } else if (
      currentReviewStepIdx >= reviewSteps.length &&
      reviewSteps.length > 0 &&
      !qaStartedRef.current
    ) {
      // All review & practice steps finished -> Enter Phase 3: Worksheet Q&A!
      qaStartedRef.current = true;
      setAiPhase("QA");
      const vLabel = (sheet.targets || ["these verbs"]).join(" and ");
      setAgentSubtitle(
        `Awesome job on those pronunciation rounds! Before we wrap up, do you have any questions about ${vLabel} on this worksheet?`,
      );
      setAgentTranslation(
        "Ask Vox any question about the worksheet, or tap 'No Questions — Finish'.",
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

  // Announce active step to agent ONLY once agentReady is true so Step 1 speech NEVER drops!
  useEffect(() => {
    setPracticePicked(null);
    setIsStepSolved(false);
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

  // Forward pending commands from context (only when not transitioning into QA/OUTRO)
  useEffect(() => {
    if (!pendingCommand || pendingCommand.id === lastSentCmdIdRef.current) {
      return;
    }
    lastSentCmdIdRef.current = pendingCommand.id;
    if (agentReady) {
      void sendToAgent(pendingCommand.payload);
    }
  }, [pendingCommand, agentReady, sendToAgent]);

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

  // Complete a Practice / Review step (Single attempt — no forced retry!)
  const completeCurrentStep = useCallback(
    (opts?: { spokenAttempt?: boolean; spokenScore?: number; tapped?: boolean }) => {
      if (!activeReviewStep || isStepSolved) return;
      setIsStepSolved(true);
      playSfx("correct");

      if (opts?.spokenScore !== undefined) {
        setLastSpokenScore(opts.spokenScore);
        if (activeReviewStep.rowId) {
          saveRowScore(activeReviewStep.rowId, opts.spokenScore);
        }
      }

      // Sync to Word Matrix
      recordMatrixForStep(activeReviewStep, {
        tappedCorrect: opts?.tapped ? 1 : 0,
        spokenAttempt: Boolean(opts?.spokenAttempt),
        spokenScore: opts?.spokenScore,
      });

      speakText(activeReviewStep.fullSentence);

      const isFinalStep = currentReviewStepIdx + 1 >= reviewSteps.length;
      setTimeout(() => {
        if (isFinalStep) {
          // Move into Phase 3 (QA) instead of ending the call immediately!
          qaStartedRef.current = true;
          setAiPhase("QA");
          const vLabel = (sheet.targets || ["these verbs"]).join(" and ");
          setAgentSubtitle(
            `Awesome job on those 4 pronunciation rounds! Before we wrap up, do you have any questions about ${vLabel} on this worksheet?`,
          );
          setAgentTranslation(
            "Ask Vox any worksheet question, or tap 'No Questions — Finish'.",
          );
          void sendToAgent({
            action: "START_QA_PHASE",
            targets: sheet.targets || [],
          });
        } else {
          void acknowledgeAndAdvanceStep();
        }
      }, 1050);
    },
    [
      activeReviewStep,
      isStepSolved,
      setIsStepSolved,
      saveRowScore,
      recordMatrixForStep,
      speakText,
      currentReviewStepIdx,
      reviewSteps.length,
      sheet.targets,
      sendToAgent,
      acknowledgeAndAdvanceStep,
    ],
  );

  // Trigger Phase 4 (OUTRO) -> encouragement + paper reminder -> finish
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

    // Fallback auto-close after 9s in case SHEET_OUTRO_DONE packet is delayed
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
        setAgentSubtitle(String(payload.text));
        if (payload.translation) {
          setAgentTranslation(String(payload.translation));
        }
        if (payload.phase && ["REVIEW", "PRACTICE", "QA", "OUTRO"].includes(payload.phase)) {
          setAiPhase(payload.phase as AiSessionPhase);
        }
      } else if (payload.type === "SHEET_PHASE_CHANGE" && payload.phase === "OUTRO") {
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
      } else if (
        payload.type === "USER_TRANSCRIPT_STREAM" ||
        payload.type === "TURN_META"
      ) {
        const spokenRaw = String(
          payload.text || payload.originalText || "",
        ).trim();
        if (spokenRaw) setUserLiveTranscript(spokenRaw);

        const pronScore =
          typeof payload.pronunciation?.accuracyScore === "number"
            ? Math.round(payload.pronunciation.accuracyScore)
            : typeof payload.pronunciation?.overallScore === "number"
              ? Math.round(payload.pronunciation.overallScore)
              : undefined;

        // In Phase 1 (REVIEW) or Phase 2 (PRACTICE): Single spoken attempt advances immediately (NO forced retry!)
        if (
          (aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
          activeReviewStep &&
          spokenRaw
        ) {
          if (activeReviewStep.stepType === "MISTAKE_ENDING") {
            const low = spokenRaw.toLowerCase();
            if (
              low.includes("got it") ||
              low.includes("ok") ||
              low.includes("next") ||
              foldAccents(low).includes(foldAccents(activeReviewStep.correctAnswer))
            ) {
              completeCurrentStep({ spokenAttempt: true, spokenScore: pronScore ?? 90 });
            }
          } else if (
            payload.type === "TURN_META" ||
            foldAccents(spokenRaw).includes(
              foldAccents(activeReviewStep.correctAnswer),
            )
          ) {
            // Single pronunciation attempt -> record score to Word Matrix & advance!
            completeCurrentStep({
              spokenAttempt: true,
              spokenScore: pronScore ?? 88,
            });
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
        completeCurrentStep({ tapped: true });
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
    [activeReviewStep, completeCurrentStep, recordMatrixForStep],
  );

  const askWorksheetQuestion = useCallback(
    (questionText: string) => {
      const cleaned = questionText.trim();
      if (!cleaned) return;
      setUserLiveTranscript(cleaned);
      void sendToAgent({
        action: "USER_TEXT_INPUT",
        text: cleaned,
        phase: aiPhase,
        targets: sheet.targets || [],
        questionId: activeReviewStep?.questionId || "",
      });
    },
    [aiPhase, sheet.targets, activeReviewStep, sendToAgent],
  );

  const handleTypedSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const cleaned = typedInput.trim();
      if (!cleaned) return;

      setUserLiveTranscript(cleaned);
      setTypedInput("");

      if (
        (aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
        activeReviewStep
      ) {
        const target = foldAccents(activeReviewStep.correctAnswer);
        const fullSent = foldAccents(activeReviewStep.fullSentence);
        const inputFolded = foldAccents(cleaned);

        if (
          inputFolded === target ||
          inputFolded === fullSent ||
          inputFolded.split(/\s+/).includes(target)
        ) {
          completeCurrentStep({ tapped: true });
          return;
        }
      }

      askWorksheetQuestion(cleaned);
    },
    [
      typedInput,
      aiPhase,
      activeReviewStep,
      completeCurrentStep,
      askWorksheetQuestion,
    ],
  );

  const replayCurrentStepSpeech = useCallback(() => {
    void sendToAgent({
      action: "SPEAK_STEP",
      questionId: activeReviewStep?.questionId || "",
      coachSpeech: agentSubtitle || activeReviewStep?.coachSpeech || "",
      translation: agentTranslation || activeReviewStep?.translation || "",
      phase: aiPhase,
    });
  }, [activeReviewStep, agentSubtitle, agentTranslation, aiPhase, sendToAgent]);

  return {
    aiPhase,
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
    handleTypedSubmit,
    askWorksheetQuestion,
    triggerOutroPhase,
    replayCurrentStepSpeech,
    acknowledgeAndAdvanceStep: () => completeCurrentStep({ tapped: true }),
    speakText,
    finishCall,
  };
}