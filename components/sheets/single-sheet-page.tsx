// components/sheets/single-sheet-page.tsx
"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Flame,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import {
  completeSpoonSheet,
  type UserSheet,
} from "@/app/actions/spoon-sheet-actions";
import { playSfx } from "@/lib/sfx";
import { useSpeak } from "@/hooks/use-speak";
import { toLanguageCode } from "@/lib/languages";
import { SheetPagesViewer } from "./sheet-pages-viewer";
import { SheetSubmitPanel } from "./sheet-submit-panel";
import { VerbSheetRenderer } from "./verb-sheet-renderer";
import {
  SheetAiSidebar,
  type PendingSheetCommand,
  type TwoChoiceHintCardData,
} from "./sheet-ai-sidebar";
import type {
  SheetQuestionItem,
  SheetTab,
  UploadedSheetFile,
} from "./sheet-types";
import type {
  VerbTable,
  VerbRow,
  SheetQuestionV2,
} from "@/lib/schema/sheet-generation";

interface SheetProps {
  sheet: UserSheet;
}

export function SingleSheetPage({ sheet }: SheetProps) {
  if (!sheet) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
        <h2 className="text-2xl font-black text-slate-800">
          Spoon Sheet not found
        </h2>
        <p className="mt-1 text-sm font-medium text-slate-500">
          This worksheet may not exist or is still being generated.
        </p>
        <Link
          href="/sheets"
          className="mt-5 inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-3 text-xs font-black text-white shadow-md"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Spoon Sheets</span>
        </Link>
      </div>
    );
  }

  return <SheetEngineWorkspace sheet={sheet} />;
}

function SheetEngineWorkspace({ sheet }: { sheet: NonNullable<UserSheet> }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { speak } = useSpeak();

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

  const existingResultData = (sheet.userResult?.result ?? {}) as {
    answers?: Record<string, string>;
    uploadedFileNames?: string[];
    photoVerified?: boolean;
    photoScore?: number;
    photoTotal?: number;
    gradedItems?: Array<{
      questionId: string;
      written: string;
      expected: string;
      isCorrect: boolean;
      note?: string;
    }>;
    completedAt?: string;
    aiShared?: boolean;
    voiceSecondsUsed?: number;
  };

  const [activeTab, setActiveTab] = useState<SheetTab>("SCROLL");
  const [zoom] = useState<number>(100);
  const [answers, setAnswers] = useState<Record<string, string>>(
    existingResultData.answers || {},
  );
  const [rawFiles, setRawFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedSheetFile[]>([]);
  const [gradedItems, setGradedItems] = useState(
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

  const isAiUnlocked = isSharedWithAi || isCompleted;

  const [highlightedRowId, setHighlightedRowId] = useState<string | null>(null);
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(
    null,
  );
  const [activeChoiceHint, setActiveChoiceHint] =
    useState<TwoChoiceHintCardData | null>(null);
  const [pendingCommand, setPendingCommand] =
    useState<PendingSheetCommand | null>(null);

  const gradedByQuestionId = useMemo(() => {
    const map: Record<
      string,
      { written: string; expected: string; isCorrect: boolean; note?: string }
    > = {};
    for (const g of gradedItems) {
      if (g?.questionId) map[g.questionId] = g;
    }
    return map;
  }, [gradedItems]);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => Boolean(v?.trim())).length,
    [answers],
  );

  const handleSpeakText = (text: string) => {
    if (!text) return;
    void speak(text, targetLangCode, 0.92);
  };

  const handleAskCoachRow = (row: VerbRow, verb: string) => {
    setHighlightedRowId(row.id);
    const phrase =
      row.subject.trim().endsWith("'") || row.subject.trim().endsWith("’")
        ? `${row.subject.trim()}${row.conjugation.trim()}`
        : `${row.subject.split("/")[0].trim()} ${row.conjugation.trim()}`;

    setPendingCommand({
      id: Date.now(),
      payload: {
        action: "ASK_ROW",
        rowId: row.id,
        verb,
        phrase,
        meaning: row.translation,
        pronunciationTip: row.pronunciationTip || "",
      },
    });
  };

  const handleAskCoachQuestion = (q: SheetQuestionV2) => {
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
  };

  const openFilePicker = () => fileInputRef.current?.click();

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

  const removeUploadedFile = (idx: number) => {
    setRawFiles((prev) => prev.filter((_, i) => i !== idx));
    setUploadedFiles((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  // Phase 2 Unlock: Checks digital answers & unlocks Live Voice Coach
  const handleShareWithAi = async () => {
    if (isSharingAi) return;

    if (answeredCount === 0 && !isCompleted) {
      toast.info("Try answering the questions on Sheet 2 first!", {
        description:
          "Fill in your answers on Sheet 2 (or upload a photo of your handwritten page) to unlock your Live AI Coach.",
      });
      if (activeTab === "PAGE_1") setActiveTab("SCROLL");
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
            "Click 'Start Live Voice Review' in the right sidebar to go over your sheet, or upload your paper photo to finish!",
        },
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to check answers");
    } finally {
      setIsSharingAi(false);
    }
  };

  // Phase 3 Final Gate: Vision Photo Grader
  const handleFinalSubmit = async () => {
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
        await handleShareWithAi();
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to grade worksheet photo");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-[calc(100dvh-1rem)] flex-col overflow-hidden bg-slate-100/80 p-2.5 font-sans text-slate-900 sm:p-4 md:h-[100dvh]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col gap-3 md:flex-row md:gap-5">
        {/* LEFT / MAIN COLUMN: WORKSHEET VIEWER */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white shadow-sm">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 print:hidden">
            <div className="flex items-center gap-3">
              <Link
                href="/sheets"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                title="Back to All Spoon Sheets"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black tracking-wider text-indigo-600 uppercase">
                    {sheet.targetLanguage} • {sheet.type}
                  </span>
                  {sheet.targets?.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-900"
                    >
                      <Flame className="h-2.5 w-2.5 fill-amber-500 text-amber-600" />
                      {t}
                    </span>
                  ))}
                  {isCompleted && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      Verified
                    </span>
                  )}
                </div>
                <h1 className="truncate text-sm font-black text-slate-900 sm:text-base">
                  {sheet.title}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "SCROLL", label: "All Pages" },
                  { id: "PAGE_1", label: "Sheet 1: Tables" },
                  { id: "PAGE_2", label: "Sheet 2: Drills" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                    activeTab === tab.id
                      ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setActiveTab("SUBMIT")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                  activeTab === "SUBMIT"
                    ? "border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950"
                    : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Upload Photo</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-100"
                title="Print or Save as PDF"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Print</span>
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto bg-slate-100/60 p-4 sm:p-6">
            {activeTab === "SUBMIT" ? (
              <SheetSubmitPanel
                uploadedFiles={uploadedFiles}
                onUploadClick={openFilePicker}
                onRemoveFile={removeUploadedFile}
                isSharedWithAi={isSharedWithAi}
                isSharingAi={isSharingAi}
                onShareWithAi={handleShareWithAi}
                questions={questions}
                answers={answers}
                answeredCount={answeredCount}
                onAnswerChange={(id, value) =>
                  setAnswers((prev) => ({ ...prev, [id]: value }))
                }
                isSubmitting={isSubmitting}
                isCompleted={isCompleted}
                onSubmit={handleFinalSubmit}
              />
            ) : isJsonSheet ? (
              <VerbSheetRenderer
                title={sheet.title}
                targetLanguage={sheet.targetLanguage}
                nativeLanguage={sheet.nativeLanguage}
                tables={tables}
                questions={questions}
                activeTab={activeTab}
                answers={answers}
                onAnswerChange={(id, value) =>
                  setAnswers((prev) => ({ ...prev, [id]: value }))
                }
                isAiUnlocked={isAiUnlocked}
                isCheckingAnswers={isSharingAi}
                onCheckAndUnlockAi={handleShareWithAi}
                highlightedRowId={highlightedRowId}
                focusedQuestionId={focusedQuestionId}
                gradedByQuestionId={gradedByQuestionId}
                onSpeakText={handleSpeakText}
                onAskCoachRow={handleAskCoachRow}
                onAskCoachQuestion={handleAskCoachQuestion}
                onProceedToUpload={() => setActiveTab("SUBMIT")}
              />
            ) : (
              <SheetPagesViewer
                title={sheet.title}
                pageUrls={pageUrls}
                activeTab={activeTab}
                zoom={zoom}
                onProceedToSubmit={() => setActiveTab("SUBMIT")}
              />
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR: AI STUDY BUDDY */}
        <SheetAiSidebar
          sheetId={sheet.id}
          sheetTitle={sheet.title}
          nativeLanguage={sheet.nativeLanguage}
          targetLanguage={sheet.targetLanguage}
          initialSecondsUsed={Number(
            existingResultData.voiceSecondsUsed || 0,
          )}
          isAiUnlocked={isAiUnlocked}
          isSheetCompleted={isCompleted}
          onUnlockClick={handleShareWithAi}
          pendingCommand={pendingCommand}
          activeChoiceHint={activeChoiceHint}
          onSetChoiceHint={setActiveChoiceHint}
          onHighlightRow={(rowId) => {
            if (activeTab === "PAGE_2") setActiveTab("SCROLL");
            setHighlightedRowId(rowId);
          }}
          onFocusQuestion={(qId) => {
            if (activeTab === "PAGE_1") setActiveTab("SCROLL");
            setFocusedQuestionId(qId);
          }}
          onSpeakText={handleSpeakText}
        />
      </div>
    </div>
  );
}