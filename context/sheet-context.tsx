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
import {
  WordAudioProvider,
  useWordAudio,
} from "@/context/word-audio-context";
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

export type ActiveSlideTab = "PAGE_1" | "PAGE_2" | "SUBMIT";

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

interface TryModalTarget {
  row: VerbRow;
  verb: string;
  tense: string;
}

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

  isSharedWithAi: boolean;
  isSharingAi: boolean;
  isSubmitting: boolean;
  isCompleted: boolean;
  isAiUnlocked: boolean;
  initialVoiceSecondsUsed: number;

  // LiveKit Two-Way UI Spotlights & Hint Cards
  highlightedRowId: string | null;
  setHighlightedRowId: (id: string | null) => void;
  highlightRowFromAgent: (rowId: string) => void;

  focusedQuestionId: string | null;
  setFocusedQuestionId: (id: string | null) => void;
  focusQuestionFromAgent: (questionId: string) => void;

  activeChoiceHint: TwoChoiceHintCardData | null;
  setActiveChoiceHint: (hint: TwoChoiceHintCardData | null) => void;
  pendingCommand: PendingSheetCommand | null;

  // "Try Me" Pronunciation Modal
  tryModalTarget: TryModalTarget | null;
  openTryModal: (row: VerbRow, verb: string, tense: string) => void;
  closeTryModal: () => void;
  rowScores: Record<string, number>;
  saveRowScore: (rowId: string, score: number) => void;

  // Actions
  speakText: (text: string, speed?: number) => void;
  playRowAudio: (row: VerbRow, phrase: string, speed?: number) => Promise<void>;
  askCoachQuestion: (q: SheetQuestionV2) => void;
  checkAnswersAndUnlockAi: () => Promise<void>;
  submitPhotoAndGrade: () => Promise<void>;
}

const SheetContext = createContext<SheetContextValue | null>(null);

const ensurePeriod = (raw: string) => {
  const t = (raw || "").trim();
  if (!t) return "";
  return /[.!?]$/.test(t) ? t : `${t}.`;
};

function SheetProviderInner({
  sheet,
  children,
}: {
  sheet: NonNullable<UserSheet>;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const { playWord } = useWordAudio();
  const { speak } = useSpeak();

  const [voiceGender, setVoiceGender] = useState<"male" | "female">("male");
  const targetLangCode = toLanguageCode(sheet.targetLanguage || "French");
  const pageUrls = sheet.pageUrls || [];

  const contentObj = (sheet.content ?? {}) as {
    tables?: VerbTable[];
    questions?: Array<SheetQuestionV2 & SheetQuestionItem>;
  };

  const tables: VerbTable[] = useMemo(
    () => (Array.isArray(contentObj.tables) ? contentObj.tables : []),
    [contentObj.tables],
  );

  const questions = useMemo(
    () => (Array.isArray(contentObj.questions) ? contentObj.questions : []),
    [contentObj.questions],
  );

  const isJsonSheet =
    tables.length > 0 || (questions.length > 0 && pageUrls.length === 0);

  // Also presign any direct row.audioKeys from S3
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
  }, [tables]);

  const existingResultData = (sheet.userResult?.result ?? {}) as {
    answers?: Record<string, string>;
    photoVerified?: boolean;
    gradedItems?: GradedSheetItem[];
    aiShared?: boolean;
    voiceSecondsUsed?: number;
  };

  const [activeTab, setActiveTab] = useState<ActiveSlideTab>("PAGE_1");
  const [answers, setAnswers] = useState<Record<string, string>>(
    existingResultData.answers || {},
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
        existingResultData.photoVerified,
    ),
  );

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
  const initialVoiceSecondsUsed = Number(
    existingResultData.voiceSecondsUsed || 0,
  );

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

  // Plays short words/verbs via WordAudioProvider S3 MP3s, and longer sentences via period-terminated speak()
  const speakText = useCallback(
    (text: string, speed = 0.92) => {
      if (!text) return;
      const g = voiceGender === "female" ? "f" : "m";
      if (text.trim().split(/\s+/).length <= 3) {
        void playWord(text.trim(), g);
      } else {
        void speak(ensurePeriod(text), targetLangCode, speed, voiceGender);
      }
    },
    [playWord, speak, targetLangCode, voiceGender],
  );

  // Plays pre-recorded S3 MP3 for each verb row (checks row.audioKeys first, then WordAudioProvider)
  const playRowAudio = useCallback(
    async (row: VerbRow, phrase: string, speed = 0.95) => {
      setHighlightedRowId(row.id);
      const g = voiceGender === "female" ? "f" : "m";
      const audioKeys = (row as any).audioKeys as
        | Record<string, string>
        | undefined;
      const s3Key =
        audioKeys?.[g] ||
        audioKeys?.[voiceGender === "female" ? "vivi" : "vox"] ||
        audioKeys?.m ||
        audioKeys?.vox;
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
        } catch {
          // Fall through to WordAudioProvider
        }
      }

      await playWord(phrase, g);
    },
    [voiceGender, signedAudioUrls, playWord],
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

    setPendingCommand({
      id: Date.now(),
      payload: {
        action: "ASK_QUESTION",
        questionId: q.id,
        prompt: q.prompt,
      },
    });
  }, []);

  const highlightRowFromAgent = useCallback((rowId: string) => {
    setActiveTab("PAGE_1");
    setHighlightedRowId(rowId);
  }, []);

  const focusQuestionFromAgent = useCallback((questionId: string) => {
    setActiveTab("PAGE_2");
    setFocusedQuestionId(questionId);
  }, []);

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
    if (isSharingAi) return;

    if (answeredCount === 0 && !isCompleted) {
      toast.info("Try answering the questions on Page 2 first!", {
        description:
          "Fill in your answers on Page 2 (or upload a photo of your handwritten page) to unlock your Live AI Coach.",
      });
      setActiveTab("PAGE_2");
      return;
    }

    setIsSharingAi(true);
    try {
      let score = 0;
      questions.forEach((q) => {
        const userAns = (answers[q.id] || "").trim().toLowerCase();
        const correct = (q.correctAnswer || "").trim().toLowerCase();
        if (userAns && userAns === correct) score += 1;
      });

      await completeSpoonSheet({
        sheetId: sheet.id,
        answers,
        score,
        total: questions.length,
        aiShared: true,
      });

      setIsSharedWithAi(true);
      playSfx("spark");
      toast.success(
        `Score: ${score}/${questions.length} • Live AI Coach Unlocked! 🎙️`,
        {
          description:
            "Click 'Start Live Voice Review' in the right sidebar to go over your sheet!",
        },
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to check answers");
    } finally {
      setIsSharingAi(false);
    }
  }, [isSharingAi, answeredCount, isCompleted, questions, answers, sheet.id]);

  const submitPhotoAndGrade = useCallback(async () => {
    if (isSubmitting) return;

    if (rawFiles.length === 0 && !isCompleted) {
      toast.error("Handwritten Photo Required!", {
        description:
          "Please select a photo of your handwritten worksheet or notebook page to verify and complete this sheet.",
      });
      openFilePicker();
      return;
    }

    setIsSubmitting(true);
    try {
      if (rawFiles.length > 0) {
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
          `Worksheet Verified! Score: ${data.score}/${data.total} 🎉`,
          {
            description: data.summary,
          },
        );
        router.refresh();
      } else {
        await checkAnswersAndUnlockAi();
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to grade worksheet photo");
    } finally {
      setIsSubmitting(false);
    }
  }, [
    isSubmitting,
    rawFiles,
    isCompleted,
    openFilePicker,
    sheet.currentUserId,
    sheet.id,
    router,
    checkAnswersAndUnlockAi,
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
      isSharedWithAi,
      isSharingAi,
      isSubmitting,
      isCompleted,
      isAiUnlocked,
      initialVoiceSecondsUsed,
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
      isSharedWithAi,
      isSharingAi,
      isSubmitting,
      isCompleted,
      isAiUnlocked,
      initialVoiceSecondsUsed,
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

export function SheetProvider({
  sheet,
  children,
}: {
  sheet: NonNullable<UserSheet>;
  children: React.ReactNode;
}) {
  const contentObj = (sheet.content ?? {}) as Record<string, any>;

  return (
    <WordAudioProvider
      wordAudio={contentObj.wordAudio}
      targetLang={sheet.targetLanguage || "fr-FR"}
    >
      <SheetProviderInner sheet={sheet}>{children}</SheetProviderInner>
    </WordAudioProvider>
  );
}

export function useSheet() {
  const ctx = useContext(SheetContext);
  if (!ctx) {
    throw new Error("useSheet must be used inside a SheetProvider");
  }
  return ctx;
}