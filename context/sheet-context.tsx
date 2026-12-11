// context/sheet-context.tsx
"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  completeSpoonSheet,
  type UserSheet,
} from "@/app/actions/spoon-sheet-actions";
import { getPresignedUrls } from "@/app/actions/s3";
import { playSfx } from "@/lib/sfx";
import { useSpeak } from "@/hooks/use-speak";
import { toLanguageCode } from "@/lib/languages";
import type {
  SheetQuestionItem,
  UploadedSheetFile,
} from "@/components/sheets/sheet-types";
import type {
  VerbTable,
  VerbRow,
  SheetQuestionV2,
} from "@/lib/schema/sheet-generation";

export type ActiveSlideTab = "PAGE_1" | "PAGE_2" | "WHITEBOARD" | "SUBMIT";

export interface WhiteboardCoachCardData {
  targetPhrase: string;
  pronunciationTip?: string;
  meaning?: string;
  emoji?: string;
}

export interface TwoChoiceHintCardData {
  questionId: string;
  number?: number;
  sectionTitle?: string;
  promptCue: string;
  options: [string, string];
  correctAnswer: string;
  fullAnswerSentence?: string;
  emoji: string;
  pickedOption?: string | null;
}

export interface PendingSheetCommand {
  id: number;
  payload: Record<string, unknown>;
}

export interface GradedSheetItem {
  questionId: string;
  written: string;
  expected: string;
  isCorrect: boolean;
  note?: string;
}

export interface GuidedReviewStep {
  id: string;
  stepType: "MISTAKE_ENDING" | "PRACTICE_VERB";
  verbLabel: string;
  questionId: string;
  rowId?: string | null;
  number: number;
  sectionTitle: string;
  prompt: string;
  userTyped?: string;
  correctAnswer: string;
  distractorOption: string;
  fullSentence: string;
  translation: string;
  coachSpeech: string;
  endingTip: string;
}

interface TryModalTarget {
  row: VerbRow;
  verb: string;
  tense: string;
}

const MAX_VOICE_SECONDS = 600; // Hard 10-minute cap per sheet session

interface SheetContextValue {
  sheet: NonNullable<UserSheet>;
  targetLangCode: string;
  tables: VerbTable[];
  questions: Array<SheetQuestionV2 & SheetQuestionItem>;
  isJsonSheet: boolean;
  pageUrls: string[];

  activeTab: ActiveSlideTab;
  setActiveTab: (tab: ActiveSlideTab) => void;
  voiceGender: "male" | "female";
  setVoiceGender: (g: "male" | "female") => void;

  answers: Record<string, string>;
  setAnswer: (questionId: string, value: string) => void;
  answeredCount: number;

  uploadedFiles: UploadedSheetFile[];
  openFilePicker: () => void;
  removeUploadedFile: (idx: number) => void;

  gradedItems: GradedSheetItem[];
  gradedByQuestionId: Record<string, GradedSheetItem>;

  isAnalyzingSheet: boolean;
  analysisFeedLines: string[];
  reviewSteps: GuidedReviewStep[];
  currentReviewStepIdx: number;
  activeReviewStep: GuidedReviewStep | null;
  selectReviewStep: (idx: number) => void;
  acknowledgeAndAdvanceStep: () => Promise<void>;
  finishAiSessionOnTimeUp: (elapsedSec: number) => Promise<void>;

  // Live Whiteboard sync states
  isAiSessionLive: boolean;
  setIsAiSessionLive: (live: boolean) => void;
  isStepSolved: boolean;
  setIsStepSolved: (solved: boolean) => void;
  whiteboardCoachCard: WhiteboardCoachCardData | null;
  setWhiteboardCoachCard: (card: WhiteboardCoachCardData | null) => void;

  isSharedWithAi: boolean;
  isSharingAi: boolean;
  isSubmitting: boolean;
  isCompleted: boolean;
  isAiUnlocked: boolean;
  isAiTimeExhausted: boolean;
  isAiReviewFinished: boolean;
  remainingVoiceSeconds: number;

  spriteEnergy: number;
  isRecharging: boolean;
  rechargeWithEnergy: () => Promise<void>;

  highlightedRowId: string | null;
  setHighlightedRowId: (id: string | null) => void;
  highlightRowFromAgent: (rowId: string) => void;

  focusedQuestionId: string | null;
  setFocusedQuestionId: (id: string | null) => void;
  focusQuestionFromAgent: (questionId: string) => void;

  activeChoiceHint: TwoChoiceHintCardData | null;
  setActiveChoiceHint: (hint: TwoChoiceHintCardData | null) => void;
  pendingCommand: PendingSheetCommand | null;

  tryModalTarget: TryModalTarget | null;
  openTryModal: (row: VerbRow, verb: string, tense: string) => void;
  closeTryModal: () => void;
  rowScores: Record<string, number>;
  saveRowScore: (rowId: string, score: number) => void;

  speakText: (text: string, speed?: number) => void;
  playRowAudio: (row: VerbRow, phrase: string, speed?: number) => Promise<void>;
  askCoachQuestion: (q: SheetQuestionV2) => void;
  checkAnswersAndUnlockAi: () => Promise<void>;
  submitPhotoAndGrade: () => Promise<void>;
}

const SheetContext = createContext<SheetContextValue | null>(null);

function slugUnicode(text: string): string {
  return (text || "")
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function foldAccents(s: string): string {
  return (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function buildEndingMemoryTrick(
  prompt: string,
  correct: string,
  hint?: string | null,
): { endingTip: string; coachSpeech: string } {
  const c = correct.trim();
  const full = prompt.replace(/_{2,}/, c);
  const pLow = prompt.trim().toLowerCase();

  if (pLow.startsWith("nous")) {
    return {
      endingTip: `With "Nous" (we), French verbs almost always end in "-ons" → ${c}.`,
      coachSpeech: `Quick ending rule: with "Nous", look for the O-N-S ending: "${full}". Tap Got It below to move on!`,
    };
  }
  if (pLow.startsWith("vous")) {
    return {
      endingTip: `With "Vous" (you), match the "-ez" or "-êtes" ending → ${c}.`,
      coachSpeech: `With "Vous", we use "${c}", so the sentence is "${full}". Tap Got It below to continue!`,
    };
  }
  if (pLow.startsWith("tu")) {
    return {
      endingTip: `With "Tu" (you), French verbs end in a silent "-s" → ${c}.`,
      coachSpeech: `Memory trick for "Tu": it always takes a silent S at the end: "${full}". Tap Got It below!`,
    };
  }
  if (pLow.startsWith("ils") || pLow.startsWith("elles")) {
    return {
      endingTip: `With "Ils / Elles" (they), use the "-ont" nasal ending → ${c}.`,
      coachSpeech: `For plural "Ils" or "Elles", use the O-N-T ending: "${full}". Tap Got It below!`,
    };
  }
  return {
    endingTip: hint || `Match the subject pronoun to "${c}" → ${full}.`,
    coachSpeech: `Here the subject takes "${c}": "${full}". Tap Got It below to continue!`,
  };
}

export function SheetProvider({
  sheet,
  children,
}: {
  sheet: NonNullable<UserSheet>;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const { speak } = useSpeak();

  const [voiceGender, setVoiceGender] = useState<"male" | "female">("male");
  const targetLangCode = toLanguageCode(sheet.targetLanguage || "French");
  const pageUrls = sheet.pageUrls || [];

  const contentObj = (sheet.content ?? {}) as {
    tables?: VerbTable[];
    questions?: Array<SheetQuestionV2 & SheetQuestionItem>;
    wordAudio?: Record<string, Record<string, string>>;
  };

  const tables: VerbTable[] = useMemo(
    () => (Array.isArray(contentObj.tables) ? contentObj.tables : []),
    [contentObj.tables],
  );

  const questions = useMemo(
    () => (Array.isArray(contentObj.questions) ? contentObj.questions : []),
    [contentObj.questions],
  );

  const wordAudioMap = useMemo(
    () => contentObj.wordAudio || {},
    [contentObj.wordAudio],
  );

  const isJsonSheet =
    tables.length > 0 || (questions.length > 0 && pageUrls.length === 0);

  const [signedAudioUrls, setSignedAudioUrls] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    const keys: string[] = [];
    for (const t of tables) {
      for (const r of t.rows || []) {
        const map = (r as any).audioKeys as Record<string, string> | undefined;
        if (map) {
          Object.values(map).forEach((k) => {
            if (k && !k.startsWith("http")) keys.push(k);
          });
        }
      }
    }
    for (const genderMap of Object.values(wordAudioMap)) {
      if (genderMap && typeof genderMap === "object") {
        Object.values(genderMap).forEach((k) => {
          if (k && typeof k === "string" && !k.startsWith("http")) {
            keys.push(k);
          }
        });
      }
    }
    if (keys.length === 0) return;
    let cancelled = false;
    getPresignedUrls(Array.from(new Set(keys)))
      .then((res) => {
        if (!cancelled && res) setSignedAudioUrls(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [tables, wordAudioMap]);

  const existingResultData = (sheet.userResult?.result ?? {}) as {
    answers?: Record<string, string>;
    photoVerified?: boolean;
    gradedItems?: GradedSheetItem[];
    aiShared?: boolean;
    voiceSecondsUsed?: number;
    voiceBudgetDate?: string;
    aiReviewFinished?: boolean;
  };

  const todayKey = new Date().toISOString().slice(0, 10);
  const initialUsedToday =
    typeof (sheet as any).voiceSecondsUsedToday === "number"
      ? Number((sheet as any).voiceSecondsUsedToday)
      : existingResultData.voiceBudgetDate === todayKey
        ? Math.max(0, Number(existingResultData.voiceSecondsUsed || 0))
        : 0;

  const [spriteEnergy, setSpriteEnergy] = useState<number>(
    Number((sheet as any).spriteEnergy ?? 0),
  );
  const [isRecharging, setIsRecharging] = useState<boolean>(false);

  const [usedVoiceSeconds, setUsedVoiceSeconds] = useState<number>(
    Math.min(MAX_VOICE_SECONDS, initialUsedToday),
  );

  const remainingVoiceSeconds = Math.max(
    0,
    MAX_VOICE_SECONDS - usedVoiceSeconds,
  );
  const isAiTimeExhausted = remainingVoiceSeconds < 10;

  const normalizedInitialAnswers = useMemo(() => {
    const raw = existingResultData.answers || {};
    const out: Record<string, string> = { ...raw };
    questions.forEach((q) => {
      const val = (raw[q.id] || "").trim();
      const corr = (q.correctAnswer || "").trim();
      if (
        val &&
        (foldAccents(val) === foldAccents(corr) ||
          isAiTimeExhausted ||
          existingResultData.aiReviewFinished)
      ) {
        out[q.id] = corr;
      }
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  const [activeTab, setActiveTab] = useState<ActiveSlideTab>("PAGE_1");
  const [answers, setAnswers] = useState<Record<string, string>>(
    normalizedInitialAnswers,
  );
  const [rawFiles, setRawFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedSheetFile[]>([]);
  const [gradedItems, setGradedItems] = useState<GradedSheetItem[]>(
    existingResultData.gradedItems || [],
  );
  const [isSharedWithAi, setIsSharedWithAi] = useState<boolean>(
    Boolean(existingResultData.aiShared || existingResultData.photoVerified),
  );
  const [isSharingAi, setIsSharingAi] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(
    Boolean(
      (sheet.userResult as any)?.isCompleted ||
        existingResultData.photoVerified ||
        isAiTimeExhausted,
    ),
  );
  const [isAiReviewFinished, setIsAiReviewFinished] = useState<boolean>(
    Boolean(existingResultData.aiReviewFinished || isAiTimeExhausted),
  );

  const [isAnalyzingSheet, setIsAnalyzingSheet] = useState<boolean>(false);
  const [analysisFeedLines, setAnalysisFeedLines] = useState<string[]>([]);
  const [reviewSteps, setReviewSteps] = useState<GuidedReviewStep[]>([]);
  const [currentReviewStepIdx, setCurrentReviewStepIdx] = useState<number>(0);

  // Live Whiteboard states
  const [isAiSessionLive, setIsAiSessionLive] = useState<boolean>(false);
  const [isStepSolved, setIsStepSolved] = useState<boolean>(false);
  const [whiteboardCoachCard, setWhiteboardCoachCard] =
    useState<WhiteboardCoachCardData | null>(null);

  const [tryModalTarget, setTryModalTarget] = useState<TryModalTarget | null>(
    null,
  );
  const [rowScores, setRowScores] = useState<Record<string, number>>({});

  const [highlightedRowId, setHighlightedRowId] = useState<string | null>(null);
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(
    null,
  );
  const [activeChoiceHint, setActiveChoiceHint] =
    useState<TwoChoiceHintCardData | null>(null);
  const [pendingCommand, setPendingCommand] =
    useState<PendingSheetCommand | null>(null);

  const isAiUnlocked = isSharedWithAi || isCompleted;

  const setAnswer = useCallback((questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => Boolean(v?.trim())).length,
    [answers],
  );

  const gradedByQuestionId = useMemo(() => {
    const map: Record<string, GradedSheetItem> = {};
    for (const g of gradedItems) {
      if (g?.questionId) map[g.questionId] = g;
    }
    return map;
  }, [gradedItems]);

  const buildGuidedQueue = useCallback(
    (currentAnswers: Record<string, string>): GuidedReviewStep[] => {
      const steps: GuidedReviewStep[] = [];

      questions.forEach((q) => {
        const typed = (currentAnswers[q.id] || "").trim();
        const correct = (q.correctAnswer || "").trim();
        if (foldAccents(typed) !== foldAccents(correct)) {
          const full =
            q.fullAnswerSentence || q.prompt.replace(/_{2,}/, correct);
          const { endingTip, coachSpeech } = buildEndingMemoryTrick(
            q.prompt,
            correct,
            q.hint,
          );
          steps.push({
            id: `repair-${q.id}`,
            stepType: "MISTAKE_ENDING",
            verbLabel: q.sectionTitle || "Verb Ending Rule",
            questionId: q.id,
            rowId: q.rowId,
            number: q.number,
            sectionTitle: q.sectionTitle || "Exercise",
            prompt: q.prompt,
            userTyped: typed || "blank",
            correctAnswer: correct,
            distractorOption:
              q.distractorOption ||
              (correct.toLowerCase() === "suis" ? "ai" : "suis"),
            fullSentence: full,
            translation: q.translation || "",
            coachSpeech,
            endingTip,
          });
        }
      });

      const section1Q =
        questions.find((q) => (q.tableId || "t1") === "t1") || questions[0];
      const section2Q =
        questions.find((q) => q.tableId === "t2") ||
        questions[questions.length - 1];

      [section1Q, section2Q]
        .filter((q): q is SheetQuestionV2 & SheetQuestionItem => Boolean(q))
        .forEach((q, idx) => {
          const correct = (q.correctAnswer || "").trim();
          const distractor =
            q.distractorOption ||
            (correct.toLowerCase() === "suis" ? "sont" : "suis");
          const full =
            q.fullAnswerSentence || q.prompt.replace(/_{2,}/, correct);
          const subjectWord =
            (q.prompt || "").split(/_{2,}/)[0]?.trim() || "this subject";
          const targetVerb =
            tables[idx]?.verb?.toUpperCase() ||
            sheet.targets?.[idx]?.toUpperCase() ||
            `VERB ${idx + 1}`;
          const { endingTip } = buildEndingMemoryTrick(
            q.prompt,
            correct,
            q.hint,
          );

          steps.push({
            id: `practice-${q.id}-${idx}`,
            stepType: "PRACTICE_VERB",
            verbLabel: `Practice ${targetVerb}`,
            questionId: q.id,
            rowId: q.rowId,
            number: q.number,
            sectionTitle: q.sectionTitle || targetVerb,
            prompt: q.prompt,
            correctAnswer: correct,
            distractorOption: distractor,
            fullSentence: full,
            translation: q.translation || "",
            endingTip,
            coachSpeech: `Let's practice ${targetVerb}! To say "${
              q.translation || full
            }", which form goes with "${subjectWord}": "${correct}" or "${distractor}"?`,
          });
        });

      return steps;
    },
    [questions, tables, sheet.targets],
  );

  useEffect(() => {
    if (isAiUnlocked && reviewSteps.length === 0 && questions.length > 0) {
      setReviewSteps(buildGuidedQueue(answers));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAiUnlocked, questions.length]);

  const activeReviewStep = isAiReviewFinished
    ? null
    : reviewSteps[currentReviewStepIdx] || null;

  const selectReviewStep = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= reviewSteps.length) return;
      setCurrentReviewStepIdx(idx);
      setIsStepSolved(false);
      const step = reviewSteps[idx];
      if (step) {
        setFocusedQuestionId(step.questionId);
        if (step.rowId) setHighlightedRowId(step.rowId);
      }
    },
    [reviewSteps],
  );

  const playS3KeyOrFallback = useCallback(
    async (s3Key: string | undefined, fallbackText: string, speed = 0.95) => {
      const signedUrl = s3Key ? signedAudioUrls[s3Key] : null;
      if (signedUrl) {
        try {
          if (audioPlayerRef.current) {
            audioPlayerRef.current.pause();
          }
          const audio = new Audio(signedUrl);
          audio.playbackRate = speed;
          audioPlayerRef.current = audio;
          await audio.play();
          return;
        } catch {}
      }
      void speak(fallbackText, targetLangCode, speed, voiceGender);
    },
    [signedAudioUrls, speak, targetLangCode, voiceGender],
  );

  const speakText = useCallback(
    (text: string, speed = 0.95) => {
      if (!text) return;
      const gKey = voiceGender === "female" ? "f" : "m";
      const slug = slugUnicode(text);
      const entry =
        wordAudioMap[slug] || wordAudioMap[text.trim().toLowerCase()];
      const s3Key = entry?.[gKey] || entry?.m || entry?.f;
      void playS3KeyOrFallback(s3Key, text, speed);
    },
    [voiceGender, wordAudioMap, playS3KeyOrFallback],
  );

  const playRowAudio = useCallback(
    async (row: VerbRow, phrase: string, speed = 0.95) => {
      setHighlightedRowId(row.id);
      const gKey = voiceGender === "female" ? "f" : "m";
      const audioKeys = (row as any).audioKeys as
        | Record<string, string>
        | undefined;
      const slug = slugUnicode(phrase);
      const mapEntry =
        wordAudioMap[slug] || wordAudioMap[phrase.trim().toLowerCase()];

      const s3Key =
        audioKeys?.[gKey] ||
        audioKeys?.m ||
        mapEntry?.[gKey] ||
        mapEntry?.m;

      await playS3KeyOrFallback(s3Key, phrase, speed);
    },
    [voiceGender, wordAudioMap, playS3KeyOrFallback],
  );

  const askCoachQuestion = useCallback((q: SheetQuestionV2) => {
    setFocusedQuestionId(q.id);
    if (q.rowId) setHighlightedRowId(q.rowId);

    const correct = (q.correctAnswer || "").trim();
    const distractor =
      (q.distractorOption || "").trim() ||
      (correct.toLowerCase() === "suis" ? "ai" : "suis");
    const opts: [string, string] =
      Math.random() > 0.5 ? [correct, distractor] : [distractor, correct];

    setActiveChoiceHint({
      questionId: q.id,
      number: q.number,
      sectionTitle: q.sectionTitle,
      promptCue: `Question #${q.number}: "${q.prompt}" — Which one fits?`,
      options: opts,
      correctAnswer: correct,
      fullAnswerSentence: q.fullAnswerSentence || "",
      emoji: "⚡",
      pickedOption: null,
    });
  }, []);

  const highlightRowFromAgent = useCallback((rowId: string) => {
    setActiveTab((prev) => (prev === "WHITEBOARD" ? "WHITEBOARD" : "PAGE_1"));
    setHighlightedRowId(rowId);
  }, []);

  const focusQuestionFromAgent = useCallback((questionId: string) => {
    setActiveTab((prev) => (prev === "WHITEBOARD" ? "WHITEBOARD" : "PAGE_2"));
    setFocusedQuestionId(questionId);
  }, []);

  const finalizeSheetCompletion = useCallback(
    async (currentAns: Record<string, string>) => {
      const perfected: Record<string, string> = { ...currentAns };
      questions.forEach((q) => {
        perfected[q.id] = q.correctAnswer;
      });
      setAnswers(perfected);
      setIsAiReviewFinished(true);
      setIsCompleted(true);
      playSfx("victory");

      await completeSpoonSheet({
        sheetId: sheet.id,
        answers: perfected,
        score: questions.length,
        total: questions.length,
        aiShared: true,
        markCompleted: true,
      });

      router.refresh();
    },
    [questions, sheet.id, router],
  );

  const acknowledgeAndAdvanceStep = useCallback(async () => {
    const step = reviewSteps[currentReviewStepIdx];
    if (!step) return;

    playSfx("correct");

    const updatedAnswers = {
      ...answers,
      [step.questionId]: step.correctAnswer,
    };
    setAnswers(updatedAnswers);
    setIsStepSolved(false);

    const nextIdx = currentReviewStepIdx + 1;
    if (nextIdx < reviewSteps.length) {
      const nextStep = reviewSteps[nextIdx];
      setCurrentReviewStepIdx(nextIdx);
      setActiveTab((prev) => (prev === "WHITEBOARD" ? "WHITEBOARD" : "PAGE_2"));
      setFocusedQuestionId(nextStep.questionId);
      if (nextStep.rowId) setHighlightedRowId(nextStep.rowId);

      setPendingCommand({
        id: Date.now(),
        payload: {
          action: "SPEAK_STEP",
          questionId: nextStep.questionId,
          coachSpeech: nextStep.coachSpeech,
          translation: nextStep.translation,
        },
      });
    } else {
      setCurrentReviewStepIdx(nextIdx);
      await finalizeSheetCompletion(updatedAnswers);
      toast.success("AI Coaching Session Complete! 🎉", {
        description: "All verb endings locked in and sheet marked Completed!",
      });
    }
  }, [
    reviewSteps,
    currentReviewStepIdx,
    answers,
    finalizeSheetCompletion,
  ]);

  const finishAiSessionOnTimeUp = useCallback(
    async (elapsedSec: number) => {
      setIsAiSessionLive(false);
      const nextUsed = Math.min(
        MAX_VOICE_SECONDS,
        usedVoiceSeconds + elapsedSec,
      );
      setUsedVoiceSeconds(nextUsed);

      try {
        await fetch("/api/livekit/sheets-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sheetId: sheet.id,
            action: "LOG_USAGE",
            elapsedSeconds: elapsedSec,
          }),
        });
      } catch {}

      if (MAX_VOICE_SECONDS - nextUsed < 10) {
        await finalizeSheetCompletion(answers);
        toast.success("10-Minute AI Session Complete! 🎉", {
          description:
            "Your AI coaching session is finished and your sheet is marked Complete.",
        });
      }
    },
    [usedVoiceSeconds, sheet.id, finalizeSheetCompletion, answers],
  );

  const rechargeWithEnergy = useCallback(async () => {
    if (isRecharging) return;
    setIsRecharging(true);
    try {
      const res = await fetch("/api/livekit/sheets-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetId: sheet.id,
          action: "RECHARGE",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not recharge AI session");
      }

      setUsedVoiceSeconds(0);
      setIsAiReviewFinished(false);
      setCurrentReviewStepIdx(0);
      setIsStepSolved(false);
      if (typeof data.spriteEnergy === "number") {
        setSpriteEnergy(data.spriteEnergy);
      } else {
        setSpriteEnergy((prev) => Math.max(0, prev - 1));
      }

      const freshQueue = buildGuidedQueue(answers);
      setReviewSteps(freshQueue);
      playSfx("spark");
      toast.success("Recharged +10m AI Session! ⚡", {
        description: "1 Sprite Energy used. Ready to review with Vox!",
      });
    } catch (err: any) {
      toast.error(err?.message || "Failed to recharge session");
    } finally {
      setIsRecharging(false);
    }
  }, [isRecharging, sheet.id, buildGuidedQueue, answers]);

  const openTryModal = useCallback(
    (row: VerbRow, verb: string, tense: string) => {
      setTryModalTarget({ row, verb, tense });
    },
    [],
  );

  const closeTryModal = useCallback(() => {
    setTryModalTarget(null);
  }, []);

  const saveRowScore = useCallback((rowId: string, score: number) => {
    setRowScores((prev) => ({ ...prev, [rowId]: score }));
  }, []);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setRawFiles((prev) => [...prev, ...files]);
    const next = files.map((file) => ({
      name: file.name,
      previewUrl: URL.createObjectURL(file),
    }));

    setUploadedFiles((prev) => [...prev, ...next]);
    toast.success(
      `Added ${files.length} handwritten photo${files.length > 1 ? "s" : ""}!`,
    );
  };

  const removeUploadedFile = useCallback((idx: number) => {
    setRawFiles((prev) => prev.filter((_, i) => i !== idx));
    setUploadedFiles((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  }, []);

  const checkAnswersAndUnlockAi = useCallback(async () => {
    if (isSharingAi || isAnalyzingSheet) return;

    if (answeredCount === 0 && !isCompleted) {
      toast.info("Try answering the questions on Page 2 first!", {
        description:
          "Fill in your answers on Page 2 to run the AI sheet analyzer.",
      });
      setActiveTab("PAGE_2");
      return;
    }

    setIsSharingAi(true);
    setIsAnalyzingSheet(true);
    setAnalysisFeedLines([
      `Scanning Section 1 (${sheet.targets?.[0] || "Verb 1"}) endings...`,
    ]);

    try {
      await new Promise((r) => setTimeout(r, 550));
      setAnalysisFeedLines((prev) => [
        ...prev,
        `Checking Section 2 (${sheet.targets?.[1] || "Verb 2"}) agreement...`,
      ]);

      const normalizedAnswers = { ...answers };
      questions.forEach((q) => {
        const val = (normalizedAnswers[q.id] || "").trim();
        const corr = (q.correctAnswer || "").trim();
        if (val && foldAccents(val) === foldAccents(corr)) {
          normalizedAnswers[q.id] = corr;
        }
      });
      setAnswers(normalizedAnswers);

      await new Promise((r) => setTimeout(r, 550));
      const queue = buildGuidedQueue(normalizedAnswers);
      const mistakesCount = queue.filter(
        (s) => s.stepType === "MISTAKE_ENDING",
      ).length;

      setAnalysisFeedLines((prev) => [
        ...prev,
        mistakesCount > 0
          ? `Found ${mistakesCount} ending${mistakesCount > 1 ? "s" : ""} to review + 2 verb practice rounds!`
          : `12/12 endings spot-on! Prepared 2 quick verb rounds with Vox.`,
      ]);

      await new Promise((r) => setTimeout(r, 450));

      const score = questions.length - mistakesCount;
      await completeSpoonSheet({
        sheetId: sheet.id,
        answers: normalizedAnswers,
        score,
        total: questions.length,
        aiShared: true,
        markCompleted: isAiTimeExhausted,
      });

      setReviewSteps(queue);
      setCurrentReviewStepIdx(0);
      if (queue[0]) {
        setFocusedQuestionId(queue[0].questionId);
      }
      setIsSharedWithAi(true);
      setActiveTab("WHITEBOARD");
      playSfx("spark");
    } catch (err: any) {
      toast.error(err?.message || "Failed to analyze answers");
    } finally {
      setIsAnalyzingSheet(false);
      setIsSharingAi(false);
    }
  }, [
    isSharingAi,
    isAnalyzingSheet,
    answeredCount,
    isCompleted,
    sheet.targets,
    sheet.id,
    answers,
    questions,
    buildGuidedQueue,
    isAiTimeExhausted,
  ]);

  const submitPhotoAndGrade = useCallback(async () => {
    if (isSubmitting) return;

    if (rawFiles.length === 0) {
      openFilePicker();
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      rawFiles.forEach((f) => formData.append("files", f));

      const res = await fetch(
        `/api/users/${sheet.currentUserId}/sheets/${sheet.id}/grade`,
        {
          method: "POST",
          body: formData,
        },
      );
      const data = await res.json();

      if (!res.ok || !data.verified) {
        throw new Error(
          data.error || "Could not verify handwritten worksheet photo.",
        );
      }

      setIsCompleted(true);
      setIsSharedWithAi(true);
      if (Array.isArray(data.gradedItems)) {
        setGradedItems(data.gradedItems);
      }
      playSfx("victory");
      toast.success(
        `Handwritten Photo Verified! Score: ${data.score}/${data.total} 🎉`,
        { description: data.summary },
      );
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to grade worksheet photo");
    } finally {
      setIsSubmitting(false);
    }
  }, [
    isSubmitting,
    rawFiles,
    openFilePicker,
    sheet.currentUserId,
    sheet.id,
    router,
  ]);

  const value = useMemo<SheetContextValue>(
    () => ({
      sheet,
      targetLangCode,
      tables,
      questions,
      isJsonSheet,
      pageUrls,
      activeTab,
      setActiveTab,
      voiceGender,
      setVoiceGender,
      answers,
      setAnswer,
      answeredCount,
      uploadedFiles,
      openFilePicker,
      removeUploadedFile,
      gradedItems,
      gradedByQuestionId,
      isAnalyzingSheet,
      analysisFeedLines,
      reviewSteps,
      currentReviewStepIdx,
      activeReviewStep,
      selectReviewStep,
      acknowledgeAndAdvanceStep,
      finishAiSessionOnTimeUp,
      isAiSessionLive,
      setIsAiSessionLive,
      isStepSolved,
      setIsStepSolved,
      whiteboardCoachCard,
      setWhiteboardCoachCard,
      isSharedWithAi,
      isSharingAi,
      isSubmitting,
      isCompleted,
      isAiUnlocked,
      isAiTimeExhausted,
      isAiReviewFinished,
      remainingVoiceSeconds,
      spriteEnergy,
      isRecharging,
      rechargeWithEnergy,
      highlightedRowId,
      setHighlightedRowId,
      highlightRowFromAgent,
      focusedQuestionId,
      setFocusedQuestionId,
      focusQuestionFromAgent,
      activeChoiceHint,
      setActiveChoiceHint,
      pendingCommand,
      tryModalTarget,
      openTryModal,
      closeTryModal,
      rowScores,
      saveRowScore,
      speakText,
      playRowAudio,
      askCoachQuestion,
      checkAnswersAndUnlockAi,
      submitPhotoAndGrade,
    }),
    [
      sheet,
      targetLangCode,
      tables,
      questions,
      isJsonSheet,
      pageUrls,
      activeTab,
      voiceGender,
      answers,
      setAnswer,
      answeredCount,
      uploadedFiles,
      openFilePicker,
      removeUploadedFile,
      gradedItems,
      gradedByQuestionId,
      isAnalyzingSheet,
      analysisFeedLines,
      reviewSteps,
      currentReviewStepIdx,
      activeReviewStep,
      selectReviewStep,
      acknowledgeAndAdvanceStep,
      finishAiSessionOnTimeUp,
      isAiSessionLive,
      isStepSolved,
      whiteboardCoachCard,
      isSharedWithAi,
      isSharingAi,
      isSubmitting,
      isCompleted,
      isAiUnlocked,
      isAiTimeExhausted,
      isAiReviewFinished,
      remainingVoiceSeconds,
      spriteEnergy,
      isRecharging,
      rechargeWithEnergy,
      highlightedRowId,
      highlightRowFromAgent,
      focusedQuestionId,
      focusQuestionFromAgent,
      activeChoiceHint,
      pendingCommand,
      tryModalTarget,
      openTryModal,
      closeTryModal,
      rowScores,
      saveRowScore,
      speakText,
      playRowAudio,
      askCoachQuestion,
      checkAnswersAndUnlockAi,
      submitPhotoAndGrade,
    ],
  );

  return (
    <SheetContext.Provider value={value}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />
      {children}
    </SheetContext.Provider>
  );
}

export function useSheet() {
  const ctx = useContext(SheetContext);
  if (!ctx) {
    throw new Error("useSheet must be used inside a SheetProvider");
  }
  return ctx;
}