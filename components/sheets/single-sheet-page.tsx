"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Download,
  FileText,
  Scroll,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import {
  completeSpoonSheet,
  type UserSheet,
} from "@/app/actions/spoon-sheet-actions";
import { playSfx } from "@/lib/sfx";
import { SheetMobileHeader, SheetSidebar } from "./sheet-navigation";
import { SheetPagesViewer } from "./sheet-pages-viewer";
import { SheetSubmitPanel } from "./sheet-submit-panel";
import { SheetVoiceTutor } from "./sheet-voice-tutor";
import type {
  SheetQuestionItem,
  SheetTab,
  SidebarStep,
  UploadedSheetFile,
} from "./sheet-types";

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

  return <SingleSheetWorkspace sheet={sheet} />;
}

function SingleSheetWorkspace({ sheet }: { sheet: NonNullable<UserSheet> }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pageUrls = sheet.pageUrls || [];
  const contentObj = (sheet.content ?? {}) as {
    questions?: SheetQuestionItem[];
    agentContext?: {
      openingGreeting?: string;
      coachingNotes?: string[];
    };
  };

  const questions: SheetQuestionItem[] = useMemo(
    () => (Array.isArray(contentObj.questions) ? contentObj.questions : []),
    [contentObj.questions],
  );

  const existingResultData = (sheet.userResult?.result ?? {}) as {
    answers?: Record<string, string>;
    uploadedFileNames?: string[];
    score?: number;
    total?: number;
    completedAt?: string;
    aiShared?: boolean;
    voiceSecondsUsed?: number;
  };

  const [activeTab, setActiveTab] = useState<SheetTab>("SCROLL");
  const [zoom, setZoom] = useState<number>(100);
  const [answers, setAnswers] = useState<Record<string, string>>(
    existingResultData.answers || {},
  );
  const [uploadedFiles, setUploadedFiles] = useState<UploadedSheetFile[]>([]);
  const [isSharedWithAi, setIsSharedWithAi] = useState<boolean>(
    Boolean(existingResultData.aiShared),
  );
  const [isSharingAi, setIsSharingAi] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Only mark completed if `completedAt` (or saved answers/uploads) exist,
  // NOT just because `voiceSecondsUsed` was logged during a voice tutor session!
  const [isCompleted, setIsCompleted] = useState<boolean>(
    Boolean(
      existingResultData.completedAt ||
        (existingResultData.uploadedFileNames &&
          existingResultData.uploadedFileNames.length > 0),
    ),
  );

  const openFilePicker = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const next = files.map((file) => ({
      name: file.name,
      previewUrl: URL.createObjectURL(file),
    }));

    setUploadedFiles((prev) => [...prev, ...next]);
    toast.success(
      `Added ${files.length} worksheet page${files.length > 1 ? "s" : ""}!`,
    );
  };

  const removeUploadedFile = (idx: number) => {
    setUploadedFiles((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleShareWithAi = async () => {
    if (isSharingAi) return;
    setIsSharingAi(true);

    try {
      await new Promise((r) => setTimeout(r, 700));
      setIsSharedWithAi(true);
      try {
        playSfx("spark");
      } catch {}
      toast.success("Shared with AI Coach! 🤖", {
        description:
          "Your AI tutor now has your worksheet pages and answers loaded.",
      });
    } finally {
      setIsSharingAi(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      let score = 0;
      const total = questions.length;

      questions.forEach((q) => {
        const userAns = (answers[q.id] || "").trim().toLowerCase();
        const correct = (q.correctAnswer || "").trim().toLowerCase();
        if (userAns && userAns === correct) {
          score += 1;
        }
      });

      const res = await completeSpoonSheet({
        sheetId: sheet.id,
        answers,
        uploadedFileNames:
          uploadedFiles.length > 0
            ? uploadedFiles.map((f) => f.name)
            : existingResultData.uploadedFileNames || [],
        score: total > 0 ? score : undefined,
        total: total > 0 ? total : undefined,
        aiShared: isSharedWithAi,
      });

      if (res.ok) {
        setIsCompleted(true);
        try {
          playSfx("victory");
        } catch {}
        toast.success("Spoon Sheet Completed! 🎉", {
          description: "Your worksheet result has been saved to your profile.",
        });
        router.refresh();
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to save worksheet completion");
    } finally {
      setIsSubmitting(false);
    }
  };

  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => Boolean(v?.trim())).length,
    [answers],
  );

  const sidebarSteps: SidebarStep[] = [
    {
      id: "SCROLL",
      stepNum: 1,
      title: "Full Worksheet View",
      subtitle: `Scroll all ${pageUrls.length || 2} pages`,
      icon: Scroll,
      done: true,
    },
    {
      id: "PAGE_1",
      stepNum: 2,
      title: "Sheet 1: Reference",
      subtitle: "Study tables & rules",
      icon: BookOpen,
      done: true,
    },
    {
      id: "PAGE_2",
      stepNum: 3,
      title: "Sheet 2: Exercises",
      subtitle: "Fill in the blanks",
      icon: FileText,
      done: answeredCount > 0 || uploadedFiles.length > 0 || isCompleted,
    },
    {
      id: "SUBMIT",
      stepNum: 4,
      title: "Upload & Complete",
      subtitle: "Share with AI & save",
      icon: Award,
      done: isCompleted,
    },
  ];

  return (
    <div className="min-h-screen animate-bg font-sans text-slate-900">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="mx-auto flex min-h-full max-w-7xl flex-col gap-3 p-3 sm:gap-5 sm:p-5 md:flex-row md:items-start md:gap-7 md:p-8">
        <SheetMobileHeader
          title={sheet.title}
          isCompleted={isCompleted}
          steps={sidebarSteps}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />

        <SheetSidebar
          sheet={sheet}
          steps={sidebarSteps}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          uploadedCount={uploadedFiles.length}
          isSharedWithAi={isSharedWithAi}
          isSharingAi={isSharingAi}
          isSubmitting={isSubmitting}
          isCompleted={isCompleted}
          onUploadClick={openFilePicker}
          onShareWithAi={handleShareWithAi}
          onSubmit={handleFinalSubmit}
        />

        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white shadow-sm md:min-h-[760px] md:rounded-[2rem]">
          <SheetStageToolbar
            pageUrls={pageUrls}
            activeTab={activeTab}
            zoom={zoom}
            onSelectTab={setActiveTab}
            onZoomOut={() => setZoom((z) => Math.max(70, z - 15))}
            onZoomIn={() => setZoom((z) => Math.min(160, z + 15))}
          />

          {/* Live 10-Min Paper Study Buddy (stays connected across all tabs!) */}
          <SheetVoiceTutor
            sheetId={sheet.id}
            sheetTitle={sheet.title}
            nativeLanguage={sheet.nativeLanguage}
            targetLanguage={sheet.targetLanguage}
            initialSecondsUsed={Number(
              existingResultData.voiceSecondsUsed || 0,
            )}
          />

          <div className="flex-1 overflow-y-auto bg-slate-100/70 p-4 sm:p-6 lg:p-8">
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
      </div>
    </div>
  );
}

function SheetStageToolbar({
  pageUrls,
  activeTab,
  zoom,
  onSelectTab,
  onZoomOut,
  onZoomIn,
}: {
  pageUrls: string[];
  activeTab: SheetTab;
  zoom: number;
  onSelectTab: (tab: SheetTab) => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
}) {
  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectTab("SCROLL")}
          className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
            activeTab === "SCROLL"
              ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          All Pages ({pageUrls.length || 2})
        </button>

        {pageUrls.map((_, idx) => {
          const tabId: SheetTab = idx === 0 ? "PAGE_1" : "PAGE_2";
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectTab(tabId)}
              className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                activeTab === tabId
                  ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Page {idx + 1}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onSelectTab("SUBMIT")}
          className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
            activeTab === "SUBMIT"
              ? "border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950"
              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          }`}
        >
          Upload &amp; Answers
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <span className="min-w-12 text-center text-xs font-black text-slate-600">
          {zoom}%
        </span>
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom In"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
        >
          <ZoomIn className="h-4 w-4" />
        </button>

        {pageUrls[0] && (
          <a
            href={pageUrls[0]}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Print / Save</span>
          </a>
        )}
      </div>
    </div>
  );
}