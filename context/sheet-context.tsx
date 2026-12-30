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
  useSyncExternalStore,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  completeSpoonSheet,
  type UserSheet,
} from "@/app/actions/spoon-sheet-actions";
import { getPresignedUrls } from "@/app/actions/s3";
import { playSfx } from "@/lib/sfx";
import { useSpeak } from "@/hooks/use-speak";
import { toLanguageCode } from "@/lib/languages";
import type { UploadedSheetFile } from "@/components/sheets/sheet-types";
import type {
  VerbIntroItem,
  VerbTable,
  VerbRow,
  SheetQuestionV2,
} from "@/lib/schema/sheet-generation";
import {
  MAX_VOICE_SECONDS,
  slugUnicode,
  foldAccents,
  collectAllS3KeysToPresign,
  resolveVerbIntroImageUrls,
  buildGuidedReviewQueue,
  type ActiveSlideTab,
  type WhiteboardCoachCardData,
  type TwoChoiceHintCardData,
  type PendingSheetCommand,
  type GradedSheetItem,
  type GuidedReviewStep,
  type TryModalTarget,
  type SheetContentPayload,
  type SheetContextValue,
} from "./sheet-context-config";

export {
  foldAccents,
  slugUnicode,
  type ActiveSlideTab,
  type WhiteboardCoachCardData,
  type TwoChoiceHintCardData,
  type PendingSheetCommand,
  type GradedSheetItem,
  type GuidedReviewStep,
};

const EMPTY_HEARD: Record<string, boolean> = {};
const heardRowsBySheet = new Map<string, Record<string, boolean>>();
const heardListeners = new Set<() => void>();

export function markSheetRowHeard(sheetId: string, rowId: string) {
  const prev = heardRowsBySheet.get(sheetId) ?? EMPTY_HEARD;
  if (prev[rowId]) return;
  heardRowsBySheet.set(sheetId, { ...prev, [rowId]: true });
  heardListeners.forEach((fn) => fn());
}

export function useSheetHeardRows(sheetId: string): Record<string, boolean> {
  return useSyncExternalStore(
    (listener) => {
      heardListeners.add(listener);
      return () => {
        heardListeners.delete(listener);
      };
    },
    () => heardRowsBySheet.get(sheetId) ?? EMPTY_HEARD,
    () => EMPTY_HEARD,
  );
}

const SheetContext = createContext<SheetContextValue | null>(null);

export function SheetProvider({
  sheet,
  children,
}: {
  sheet: NonNullable<UserSheet>;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const { speak } = useSpeak();

  const existingResultData = (sheet.userResult?.result ?? {}) as {
    answers?: Record<string, string>;
    photoVerified?: boolean;
    gradedItems?: GradedSheetItem[];
    aiShared?: boolean;
    voiceSecondsUsed?: number;
    voiceBudgetDate?: string;
    aiReviewFinished?: boolean;
    touch1Done?: boolean;
    touch2Done?: boolean;
  };

  const isFromHub = searchParams.get("from") === "hub";
  const rawTouch = searchParams.get("touch");
  const requestedTouch: 1 | 2 | 3 | null =
    rawTouch === "1" ? 1 : rawTouch === "2" ? 2 : rawTouch === "3" ? 3 : null;

  const sheetAccess = (sheet as any).sheetAccess as
    | {
        isPathLocked: boolean;
        maxUnlockedTouch: 0 | 1 | 2 | 3;
        touch1Done: boolean;
        touch2Done: boolean;
        isFullyCompleted: boolean;
        currentRequiredTouch: 1 | 2 | 3 | null;
        milestoneIndex: number;
      }
    | undefined;

  const isVerbSheet = sheet.type === "VERBS";
  const isFullyCompletedFromServer = Boolean(
    sheetAccess?.isFullyCompleted ||
      (sheet.userResult as any)?.isCompleted ||
      existingResultData.photoVerified,
  );
  const isPathLocked = Boolean(isVerbSheet && sheetAccess?.isPathLocked);
  const maxUnlockedTouch: 0 | 1 | 2 | 3 = sheetAccess?.maxUnlockedTouch ?? 3;
  const isFullSheetUnlocked =
    !isVerbSheet || isFullyCompletedFromServer || maxUnlockedTouch === 3;

  // Clamp requested ?touch= so users cannot bypass Touch 1 or Touch 2 via URL
  const activeTouch: 1 | 2 | 3 | null = useMemo(() => {
    if (!isVerbSheet) return null;
    if (isFullyCompletedFromServer) {
      return requestedTouch;
    }
    if (sheetAccess) {
      if (maxUnlockedTouch === 0) return null;
      if (requestedTouch && requestedTouch <= maxUnlockedTouch) {
        return requestedTouch;
      }
      return (sheetAccess.currentRequiredTouch ?? maxUnlockedTouch) as
        | 1
        | 2
        | 3;
    }
    return requestedTouch;
  }, [
    isVerbSheet,
    isFullyCompletedFromServer,
    sheetAccess,
    maxUnlockedTouch,
    requestedTouch,
  ]);

  const isTouch1Only =
    isVerbSheet && !isFullyCompletedFromServer && activeTouch === 1;
  const isTouch2Only =
    isVerbSheet && !isFullyCompletedFromServer && activeTouch === 2;
  const isCurrentTouchAlreadyDone = Boolean(
    isFullyCompletedFromServer ||
      (activeTouch === 1 &&
        Boolean(sheetAccess?.touch1Done || existingResultData.touch1Done)) ||
      (activeTouch === 2 &&
        Boolean(sheetAccess?.touch2Done || existingResultData.touch2Done)),
  );

  const [voiceGender, setVoiceGender] = useState<"male" | "female">("male");
  const targetLangCode = toLanguageCode(sheet.targetLanguage || "French");
  const pageUrls = sheet.pageUrls || [];

  const contentObj = (sheet.content ?? {}) as SheetContentPayload;

  const verbIntros: VerbIntroItem[] = useMemo(
    () => (Array.isArray(contentObj.verbIntros) ? contentObj.verbIntros : []),
    [contentObj.verbIntros],
  );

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

  const [signedS3Urls, setSignedS3Urls] = useState<Record<string, string>>({});

  useEffect(() => {
    const keys = collectAllS3KeysToPresign(
      tables,
      wordAudioMap,
      verbIntros,
      contentObj.verbImages,
    );
    if (keys.length === 0) return;

    let cancelled = false;
    getPresignedUrls(keys)
      .then((res) => {
        if (!cancelled && res) setSignedS3Urls(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [tables, wordAudioMap, verbIntros, contentObj.verbImages]);

  const verbIntroImageUrls = useMemo(
    () =>
      resolveVerbIntroImageUrls(
        verbIntros,
        contentObj.verbImages,
        signedS3Urls,
      ),
    [verbIntros, contentObj.verbImages, signedS3Urls],
  );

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
  const [isRecharging, setIsRecharging] = useState(false);
  const [usedVoiceSeconds, setUsedVoiceSeconds] = useState<number>(
    Math.min(MAX_VOICE_SECONDS, initialUsedToday),
  );

  const remainingVoiceSeconds = Math.max(
    0,
    MAX_VOICE_SECONDS - usedVoiceSeconds,
  );
  const isAiTimeExhausted = remainingVoiceSeconds < 10;

  const initialAiReviewDone = Boolean(
    existingResultData.aiReviewFinished ||
      (sheet.userResult as any)?.isCompleted ||
      existingResultData.photoVerified ||
      isAiTimeExhausted,
  );

  const isFreshFullTouch =
    isVerbSheet &&
    activeTouch === 3 &&
    !isFullyCompletedFromServer &&
    !initialAiReviewDone &&
    !existingResultData.aiShared;

  const normalizedInitialAnswers = useMemo(() => {
    if (isFreshFullTouch) return {};

    const raw = existingResultData.answers || {};
    const out: Record<string, string> = { ...raw };
    questions.forEach((q) => {
      const val = (raw[q.id] || "").trim();
      const corr = (q.correctAnswer || "").trim();
      if (
        val &&
        (foldAccents(val) === foldAccents(corr) || initialAiReviewDone)
      ) {
        out[q.id] = corr;
      }
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, isFreshFullTouch]);

  const [activeTabState, setActiveTabState] =
    useState<ActiveSlideTab>("PAGE_1");
  const [answers, setAnswers] = useState<Record<string, string>>(
    normalizedInitialAnswers,
  );
  const [rawFiles, setRawFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedSheetFile[]>([]);
  const [gradedItems, setGradedItems] = useState<GradedSheetItem[]>(
    existingResultData.gradedItems || [],
  );
  const [isSharedWithAi, setIsSharedWithAi] = useState<boolean>(
    Boolean(
      existingResultData.aiShared ||
        existingResultData.aiReviewFinished ||
        (sheet.userResult as any)?.isCompleted ||
        existingResultData.photoVerified,
    ),
  );
  const [isSharingAi, setIsSharingAi] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(
    Boolean(
      (sheet.userResult as any)?.isCompleted ||
        existingResultData.photoVerified ||
        isAiTimeExhausted,
    ),
  );
  const [isAiReviewFinished, setIsAiReviewFinished] =
    useState<boolean>(initialAiReviewDone);

  const [isAnalyzingSheet, setIsAnalyzingSheet] = useState(false);
  const [analysisFeedLines, setAnalysisFeedLines] = useState<string[]>([]);
  const [reviewSteps, setReviewSteps] = useState<GuidedReviewStep[]>([]);
  const [currentReviewStepIdx, setCurrentReviewStepIdx] = useState(0);

  const [isAiSessionLive, setIsAiSessionLive] = useState(false);
  const [isStepSolved, setIsStepSolved] = useState(false);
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
  const [pendingCommand] = useState<PendingSheetCommand | null>(null);

  // Page 1 audio gate (Touch 1 = Singulars, Touch 2 = Plurals, Touch 3 = Both)
  const heardRows = useSheetHeardRows(sheet.id);

  const scopedPage1Rows = useMemo(() => {
    const scopedTables = isTouch1Only
      ? [tables[0]].filter(Boolean)
      : isTouch2Only
        ? [tables[Math.min(1, Math.max(0, tables.length - 1))]].filter(Boolean)
        : tables;
    return scopedTables.flatMap((t) => t.rows || []);
  }, [isTouch1Only, isTouch2Only, tables]);

  const page1TotalCount = scopedPage1Rows.length;

  const heardPage1Count = useMemo(
    () =>
      scopedPage1Rows.filter((r) =>
        Boolean(heardRows[r.id] || typeof rowScores[r.id] === "number"),
      ).length,
    [scopedPage1Rows, heardRows, rowScores],
  );

  const allPage1Heard =
    page1TotalCount === 0 || heardPage1Count >= page1TotalCount;

  const isDrillsLocked = Boolean(
    isJsonSheet &&
      page1TotalCount > 0 &&
      !isCurrentTouchAlreadyDone &&
      !isCompleted &&
      !isSharedWithAi &&
      !allPage1Heard,
  );

  const setActiveTab = useCallback(
    (next: ActiveSlideTab) => {
      if (
        (isTouch1Only || isTouch2Only) &&
        (next === "WHITEBOARD" || next === "SUBMIT")
      ) {
        return;
      }
      if (next === "PAGE_2" && isDrillsLocked) {
        const remaining = Math.max(1, page1TotalCount - heardPage1Count);
        toast.info(
          `Listen to ${remaining} more word${remaining === 1 ? "" : "s"} on Page 1 first!`,
          {
            description: isTouch1Only
              ? "Tap all Singular words on Page 1 to unlock Drills."
              : isTouch2Only
                ? "Tap all Plural words on Page 1 to unlock Drills."
                : "Tap all Singular & Plural words on Page 1 to unlock Drills.",
          },
        );
        return;
      }
      setActiveTabState(next);
    },
    [
      isTouch1Only,
      isTouch2Only,
      isDrillsLocked,
      page1TotalCount,
      heardPage1Count,
    ],
  );

  const activeTab = activeTabState;
  const isAiUnlocked = isSharedWithAi || isCompleted;

  const setAnswer = useCallback((questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => Boolean(v?.trim())).length,
    [answers],
  );

  const singularsAnsweredCount = useMemo(
    () =>
      questions
        .filter((q) => (q.tableId || "t1") === "t1")
        .filter((q) => Boolean(answers[q.id]?.trim())).length,
    [questions, answers],
  );

  const pluralsAnsweredCount = useMemo(
    () =>
      questions
        .filter((q) => q.tableId === "t2")
        .filter((q) => Boolean(answers[q.id]?.trim())).length,
    [questions, answers],
  );

  useEffect(() => {
    if (activeTouch === 1) {
      const firstS1 = questions.find((q) => (q.tableId || "t1") === "t1");
      if (firstS1) setFocusedQuestionId(firstS1.id);
    } else if (activeTouch === 2) {
      const firstS2 = questions.find((q) => q.tableId === "t2");
      if (firstS2) setFocusedQuestionId(firstS2.id);
    } else if (
      (activeTouch === 3 || initialAiReviewDone) &&
      isAiUnlocked &&
      !isTouch1Only &&
      !isTouch2Only
    ) {
      setActiveTabState("WHITEBOARD");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTouch]);

  const saveTouchAndReturnToHub = useCallback(
    async (touch: 1 | 2) => {
      const targetTableId = touch === 1 ? "t1" : "t2";
      const scopedAnswers: Record<string, string> = {};

      questions
        .filter((q) => (q.tableId || "t1") === targetTableId)
        .forEach((q) => {
          const val = (answers[q.id] || "").trim();
          const corr = (q.correctAnswer || "").trim();
          scopedAnswers[q.id] =
            val && foldAccents(val) === foldAccents(corr) ? corr : val;
        });

      setAnswers((prev) => ({ ...prev, ...scopedAnswers }));
      playSfx("victory");

      await completeSpoonSheet({
        sheetId: sheet.id,
        answers: scopedAnswers,
        ...(touch === 1 ? { touch1Done: true } : { touch2Done: true }),
      });

      toast.success(
        touch === 1
          ? "Part 1 (Singulars) Locked In! 🎉"
          : "Part 2 (Plurals) Locked In! 🎉",
      );
      router.push(isFromHub ? "/learning-hub" : "/sheets");
      router.refresh();
    },
    [answers, questions, sheet.id, isFromHub, router],
  );

  const gradedByQuestionId = useMemo(() => {
    const map: Record<string, GradedSheetItem> = {};
    for (const g of gradedItems) {
      if (g?.questionId) map[g.questionId] = g;
    }
    return map;
  }, [gradedItems]);

  const makeQueue = useCallback(
    (currentAnswers: Record<string, string>) =>
      buildGuidedReviewQueue({
        questions,
        tables,
        targets: sheet.targets,
        currentAnswers,
      }),
    [questions, tables, sheet.targets],
  );

  useEffect(() => {
    if (isAiUnlocked && reviewSteps.length === 0 && questions.length > 0) {
      setReviewSteps(makeQueue(answers));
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
      const signedUrl = s3Key ? signedS3Urls[s3Key] : null;
      if (signedUrl) {
        try {
          if (audioPlayerRef.current) audioPlayerRef.current.pause();
          const audio = new Audio(signedUrl);
          audio.playbackRate = speed;
          audioPlayerRef.current = audio;
          await audio.play();
          return;
        } catch {}
      }
      void speak(fallbackText, targetLangCode, speed, voiceGender);
    },
    [signedS3Urls, speak, targetLangCode, voiceGender],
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
      const audioKeys = row.audioKeys as Record<string, string> | undefined;
      const slug = slugUnicode(phrase);
      const mapEntry =
        wordAudioMap[slug] || wordAudioMap[phrase.trim().toLowerCase()];
      const s3Key =
        audioKeys?.[gKey] || audioKeys?.m || mapEntry?.[gKey] || mapEntry?.m;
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
    setActiveTabState((prev) =>
      prev === "WHITEBOARD" ? "WHITEBOARD" : "PAGE_1",
    );
    setHighlightedRowId(rowId);
  }, []);

  const focusQuestionFromAgent = useCallback((questionId: string) => {
    setActiveTabState((prev) =>
      prev === "WHITEBOARD" ? "WHITEBOARD" : "PAGE_2",
    );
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
        aiReviewFinished: true,
        markCompleted: true,
        touch1Done: true,
        touch2Done: true,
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
      setActiveTabState((prev) =>
        prev === "WHITEBOARD" ? "WHITEBOARD" : "PAGE_2",
      );
      setFocusedQuestionId(nextStep.questionId);
      if (nextStep.rowId) setHighlightedRowId(nextStep.rowId);
    } else {
      setCurrentReviewStepIdx(nextIdx);
      await finalizeSheetCompletion(updatedAnswers);
    }
  }, [reviewSteps, currentReviewStepIdx, answers, finalizeSheetCompletion]);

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

  const resetForFreeReplay = useCallback(() => {
    setIsAiReviewFinished(false);
    setCurrentReviewStepIdx(0);
    setIsStepSolved(false);
    setReviewSteps(makeQueue(answers));
    setActiveTabState("WHITEBOARD");
  }, [makeQueue, answers]);

  const rechargeWithEnergy = useCallback(async (): Promise<boolean> => {
    if (isRecharging) return false;
    setIsRecharging(true);
    try {
      const res = await fetch("/api/livekit/sheets-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sheetId: sheet.id, action: "RECHARGE" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not recharge session");

      setUsedVoiceSeconds(0);
      setIsAiReviewFinished(false);
      setCurrentReviewStepIdx(0);
      setIsStepSolved(false);
      setActiveTabState("WHITEBOARD");
      setSpriteEnergy(
        typeof data.spriteEnergy === "number"
          ? data.spriteEnergy
          : (prev) => Math.max(0, prev - 1),
      );
      setReviewSteps(makeQueue(answers));
      playSfx("spark");
      toast.success("Recharged +10m AI Session! ⚡", {
        description: "1 Sprite Energy used. Ready to review with Vox!",
      });
      return true;
    } catch (err: any) {
      toast.error(err?.message || "Failed to recharge session");
      return false;
    } finally {
      setIsRecharging(false);
    }
  }, [isRecharging, sheet.id, makeQueue, answers]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setRawFiles((prev) => [...prev, ...files]);
    setUploadedFiles((prev) => [
      ...prev,
      ...files.map((file) => ({
        name: file.name,
        previewUrl: URL.createObjectURL(file),
      })),
    ]);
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
    if (isTouch1Only || isTouch2Only) {
      toast.info("Live AI Review unlocks on Part 3!");
      return;
    }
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
      await new Promise((r) => setTimeout(r, 500));
      setAnalysisFeedLines((prev) => [
        ...prev,
        `Checking Section 2 (${sheet.targets?.[1] || "Plural"}) agreement...`,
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

      await new Promise((r) => setTimeout(r, 500));
      const queue = makeQueue(normalizedAnswers);
      const mistakesCount = queue.filter(
        (s) => s.stepType === "MISTAKE_ENDING",
      ).length;

      setAnalysisFeedLines((prev) => [
        ...prev,
        mistakesCount > 0
          ? `Found ${mistakesCount} ending${mistakesCount > 1 ? "s" : ""} to review + 4 practice rounds!`
          : `12/12 endings spot-on! Prepared 4 pronunciation rounds with Vox.`,
      ]);

      await new Promise((r) => setTimeout(r, 400));

      await completeSpoonSheet({
        sheetId: sheet.id,
        answers: normalizedAnswers,
        score: questions.length - mistakesCount,
        total: questions.length,
        aiShared: true,
        touch1Done: true,
        touch2Done: true,
        markCompleted: isAiTimeExhausted,
        ...(isAiTimeExhausted ? { aiReviewFinished: true } : {}),
      });

      setReviewSteps(queue);
      setCurrentReviewStepIdx(0);
      if (queue[0]) setFocusedQuestionId(queue[0].questionId);
      setIsSharedWithAi(true);
      setActiveTabState("WHITEBOARD");
      playSfx("spark");
    } catch (err: any) {
      toast.error(err?.message || "Failed to analyze answers");
    } finally {
      setIsAnalyzingSheet(false);
      setIsSharingAi(false);
    }
  }, [
    isTouch1Only,
    isTouch2Only,
    isSharingAi,
    isAnalyzingSheet,
    answeredCount,
    isCompleted,
    setActiveTab,
    sheet.targets,
    sheet.id,
    answers,
    questions,
    makeQueue,
    isAiTimeExhausted,
  ]);

  const submitPhotoAndGrade = useCallback(async () => {
    if (isTouch1Only || isTouch2Only) {
      toast.info("Photo verification unlocks on Part 3!");
      return;
    }
    if (isSubmitting) return;
    if (rawFiles.length === 0) {
      fileInputRef.current?.click();
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      rawFiles.forEach((f) => formData.append("files", f));

      const res = await fetch(
        `/api/users/${sheet.currentUserId}/sheets/${sheet.id}/grade`,
        { method: "POST", body: formData },
      );
      const data = await res.json();

      if (!res.ok || !data.verified) {
        throw new Error(
          data.error || "Could not verify handwritten worksheet photo.",
        );
      }

      setIsCompleted(true);
      setIsSharedWithAi(true);
      if (Array.isArray(data.gradedItems)) setGradedItems(data.gradedItems);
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
    isTouch1Only,
    isTouch2Only,
    isSubmitting,
    rawFiles,
    sheet.currentUserId,
    sheet.id,
    router,
  ]);

  const value = useMemo<SheetContextValue>(
    () => ({
      sheet,
      targetLangCode,
      verbIntros,
      verbIntroImageUrls,
      tables,
      questions,
      isJsonSheet,
      pageUrls,
      activeTab,
      setActiveTab,
      voiceGender,
      setVoiceGender,
      activeTouch,
      isFromHub,
      isPathLocked,
      maxUnlockedTouch,
      isFullSheetUnlocked,
      isTouch1Only,
      isTouch2Only,
      isCurrentTouchAlreadyDone,
      singularsAnsweredCount,
      pluralsAnsweredCount,
      saveTouchAndReturnToHub,
      answers,
      setAnswer,
      answeredCount,
      uploadedFiles,
      openFilePicker: () => fileInputRef.current?.click(),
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
      resetForFreeReplay,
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
      openTryModal: (row, verb, tense) =>
        setTryModalTarget({ row, verb, tense }),
      closeTryModal: () => setTryModalTarget(null),
      rowScores,
      saveRowScore: (rowId, score) =>
        setRowScores((prev) => ({ ...prev, [rowId]: score })),
      speakText,
      playRowAudio,
      askCoachQuestion,
      checkAnswersAndUnlockAi,
      submitPhotoAndGrade,
      heardPage1Count,
      page1TotalCount,
      allPage1Heard,
      isDrillsLocked,
    }),
    [
      sheet,
      targetLangCode,
      verbIntros,
      verbIntroImageUrls,
      tables,
      questions,
      isJsonSheet,
      pageUrls,
      activeTab,
      setActiveTab,
      voiceGender,
      activeTouch,
      isFromHub,
      isPathLocked,
      maxUnlockedTouch,
      isFullSheetUnlocked,
      isTouch1Only,
      isTouch2Only,
      isCurrentTouchAlreadyDone,
      singularsAnsweredCount,
      pluralsAnsweredCount,
      saveTouchAndReturnToHub,
      answers,
      setAnswer,
      answeredCount,
      uploadedFiles,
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
      resetForFreeReplay,
      highlightedRowId,
      highlightRowFromAgent,
      focusedQuestionId,
      focusQuestionFromAgent,
      activeChoiceHint,
      pendingCommand,
      tryModalTarget,
      rowScores,
      speakText,
      playRowAudio,
      askCoachQuestion,
      checkAnswersAndUnlockAi,
      submitPhotoAndGrade,
      heardPage1Count,
      page1TotalCount,
      allPage1Heard,
      isDrillsLocked,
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