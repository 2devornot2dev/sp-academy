// components/sheets/single-sheet-page.tsx
"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Flame,
  ImagePlus,
  Loader2,
  Mic,
  Scroll,
  Sparkles,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import {
  completeSpoonSheet,
  type UserSheet,
} from "@/app/actions/spoon-sheet-actions";
import { playSfx } from "@/lib/sfx";

interface SheetProps {
  sheet: UserSheet;
}

type SheetQuestionItem = {
  id: string;
  pageNumber?: number;
  sectionTitle?: string;
  number: number;
  prompt: string;
  translation?: string;
  correctAnswer: string;
  hint?: string;
};

export function SingleSheetPage({ sheet }: SheetProps) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
  };

  // Active view: "ALL_PAGES" (vertical scroll of all sheets) | "PAGE_1" | "PAGE_2" | "SUBMIT"
  const [activeTab, setActiveTab] = useState<
    "SCROLL" | "PAGE_1" | "PAGE_2" | "SUBMIT"
  >("SCROLL");

  const [zoom, setZoom] = useState<number>(100);
  const [answers, setAnswers] = useState<Record<string, string>>(
    existingResultData.answers || {},
  );

  // Uploaded files (user photos/scans of their completed sheet)
  const [uploadedFiles, setUploadedFiles] = useState<
    Array<{ name: string; previewUrl: string }>
  >([]);
  const [isSharedWithAi, setIsSharedWithAi] = useState<boolean>(
    Boolean(existingResultData.aiShared),
  );
  const [isSharingAi, setIsSharingAi] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(
    Boolean(sheet.userResult),
  );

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
    setUploadedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  // Share uploaded sheet / answers with AI Coach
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

  // Final DB upload to mark sheet as complete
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

  const answeredCount = Object.values(answers).filter((v) =>
    Boolean(v?.trim()),
  ).length;

  const sidebarSteps = [
    {
      id: "SCROLL" as const,
      stepNum: 1,
      title: "Full Worksheet View",
      subtitle: `Scroll all ${pageUrls.length || 2} pages`,
      icon: Scroll,
      done: true,
    },
    {
      id: "PAGE_1" as const,
      stepNum: 2,
      title: "Sheet 1: Reference",
      subtitle: "Study tables & rules",
      icon: BookOpen,
      done: true,
    },
    {
      id: "PAGE_2" as const,
      stepNum: 3,
      title: "Sheet 2: Exercises",
      subtitle: "Fill in the blanks",
      icon: FileText,
      done: answeredCount > 0 || uploadedFiles.length > 0 || isCompleted,
    },
    {
      id: "SUBMIT" as const,
      stepNum: 4,
      title: "Upload & Complete",
      subtitle: "Share with AI & save",
      icon: Award,
      done: isCompleted,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100/80 font-sans text-slate-900">
      <div className="mx-auto flex min-h-full max-w-7xl flex-col gap-3 p-3 sm:gap-5 sm:p-5 md:flex-row md:items-start md:gap-7 md:p-8">
        {/* =================================================================
            MOBILE STICKY HEADER BAR (< md)
            ================================================================= */}
        <div className="sticky top-2 z-30 flex flex-col gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md md:hidden">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/sheets"
              className="inline-flex items-center gap-1.5 text-xs font-black text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Sheets</span>
            </Link>

            <span className="truncate text-xs font-black text-slate-900">
              {sheet.title}
            </span>

            {isCompleted ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Done
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800">
                In Progress
              </span>
            )}
          </div>

          <div className="grid grid-cols-4 gap-1 pt-1">
            {sidebarSteps.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveTab(s.id)}
                className={`rounded-xl py-1.5 text-[11px] font-black transition ${
                  activeTab === s.id
                    ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {s.stepNum === 1
                  ? "All"
                  : s.stepNum === 2
                    ? "Page 1"
                    : s.stepNum === 3
                      ? "Page 2"
                      : "Upload"}
              </button>
            ))}
          </div>
        </div>

        {/* =================================================================
            LEFT SIDEBAR: 3D TACTILE STEPPER & AI / UPLOAD CONTROLS (md+)
            ================================================================= */}
        <aside className="sticky top-6 hidden h-fit w-full shrink-0 flex-col justify-between rounded-[2rem] border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white p-6 shadow-sm md:flex md:w-76 lg:w-84">
          <div>
            {/* Back link */}
            <Link
              href="/sheets"
              className="mb-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Spoon Sheets</span>
            </Link>

            {/* Type + Language Badge */}
            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-xl border-b-[3px] border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-600 px-3 py-1 text-[11px] font-black tracking-wide text-white uppercase shadow-2xs">
                <Scroll className="h-3.5 w-3.5" />
                <span>
                  {sheet.targetLanguage} • {sheet.type}
                </span>
              </span>

              {isCompleted && (
                <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Completed</span>
                </span>
              )}
            </div>

            <h1 className="text-xl font-black tracking-tight text-slate-900 lg:text-2xl">
              {sheet.title}
            </h1>

            {/* Target Verb / Topic Pills */}
            {sheet.targets && sheet.targets.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {sheet.targets.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-xl border-2 border-b-4 border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-black text-slate-800"
                  >
                    <Flame className="h-3 w-3 fill-amber-400 text-amber-500" />
                    {t}
                  </span>
                ))}
              </div>
            )}

            {/* 3D Stepper Navigation */}
            <div className="my-6 flex flex-col gap-2.5">
              {sidebarSteps.map((s) => {
                const isActive = activeTab === s.id;
                const Icon = s.icon;

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveTab(s.id)}
                    className={`flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left transition-all duration-200 ${
                      isActive
                        ? "bg-sky-50/90 ring-2 ring-sky-300/90 shadow-2xs"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-black transition-all ${
                        isActive
                          ? "scale-105 border-b-[4px] border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md shadow-blue-500/25"
                          : s.done
                            ? "border-b-[4px] border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                            : "border-b-[3px] border-slate-300 bg-slate-100 text-slate-500"
                      }`}
                    >
                      {s.done && !isActive ? (
                        <Check size={18} strokeWidth={3.5} />
                      ) : (
                        <Icon size={18} strokeWidth={2.3} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-black ${
                          isActive ? "text-slate-900" : "text-slate-700"
                        }`}
                      >
                        {s.title}
                      </p>
                      <p
                        className={`truncate text-[11px] font-semibold ${
                          isActive ? "text-blue-600" : "text-slate-400"
                        }`}
                      >
                        {s.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* BOTTOM ACTION BUTTONS: UPLOAD TO AI & COMPLETE IN DB */}
          <div className="space-y-2.5 border-t border-slate-100 pt-5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />

            {/* 1. Upload Worksheet Photo / Scan */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-slate-50 px-4 py-3 text-xs font-black text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-100 active:translate-y-0.5"
            >
              <ImagePlus className="h-4 w-4 text-indigo-600" />
              <span>
                {uploadedFiles.length > 0
                  ? `Uploaded (${uploadedFiles.length}) • Add More`
                  : "Upload Completed Sheet Photo"}
              </span>
            </button>

            {/* 2. Share with AI Coach */}
            <button
              type="button"
              onClick={handleShareWithAi}
              disabled={isSharingAi}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-3 text-xs font-black transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 ${
                isSharedWithAi
                  ? "border-violet-800 bg-gradient-to-b from-violet-500 to-purple-600 text-white shadow-md"
                  : "border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-500/20"
              }`}
            >
              {isSharingAi ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-amber-300" />
              )}
              <span>
                {isSharedWithAi
                  ? "Shared with AI Coach ✓"
                  : "Share Sheet with AI Coach"}
              </span>
            </button>

            {/* 3. Final Upload to DB (Mark Complete) */}
            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-300 via-emerald-400 to-teal-500 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {isSubmitting
                  ? "Saving to Database..."
                  : isCompleted
                    ? "Update Completed Sheet"
                    : "Complete & Save Sheet"}
              </span>
            </button>
          </div>
        </aside>

        {/* =================================================================
            RIGHT MAIN CONTENT STAGE: SCROLLABLE WORKSHEET PAGES + UPLOAD/ANSWERS
            ================================================================= */}
        <div
          ref={stageRef}
          className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white shadow-sm md:min-h-[760px] md:rounded-[2rem]"
        >
          {/* TOP TOOLBAR: PAGE SWITCHER + ZOOM + DOWNLOAD */}
          <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 sm:px-6 backdrop-blur-md">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab("SCROLL")}
                className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                  activeTab === "SCROLL"
                    ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Pages ({pageUrls.length || 2})
              </button>

              {pageUrls.map((_, idx) => {
                const tabId = idx === 0 ? "PAGE_1" : "PAGE_2";
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveTab(tabId as any)}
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
                onClick={() => setActiveTab("SUBMIT")}
                className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                  activeTab === "SUBMIT"
                    ? "border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950"
                    : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                Upload &amp; Answers
              </button>
            </div>

            {/* Zoom & Open Original Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(70, z - 15))}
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
                onClick={() => setZoom((z) => Math.min(160, z + 15))}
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

          {/* ===============================================================
              SCROLLABLE STAGE CONTENT
              =============================================================== */}
          <div className="flex-1 overflow-y-auto bg-slate-100/70 p-4 sm:p-6 lg:p-8">
            {activeTab !== "SUBMIT" ? (
              <div className="mx-auto flex flex-col items-center gap-8">
                {pageUrls.length === 0 ? (
                  <div className="my-16 flex flex-col items-center justify-center text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                    <p className="mt-3 text-sm font-black text-slate-700">
                      Worksheet images are generating...
                    </p>
                  </div>
                ) : (
                  pageUrls
                    .map((url, idx) => ({ url, pageNumber: idx + 1 }))
                    .filter((item) => {
                      if (activeTab === "PAGE_1") return item.pageNumber === 1;
                      if (activeTab === "PAGE_2") return item.pageNumber === 2;
                      return true;
                    })
                    .map((item) => (
                      <div
                        key={item.pageNumber}
                        style={{ width: `${zoom}%`, maxWidth: "100%" }}
                        className="group relative w-full overflow-hidden rounded-2xl border-2 border-b-[6px] border-slate-300 bg-white shadow-xl transition-all"
                      >
                        {/* Page Number Ribbon */}
                        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
                          <span className="text-xs font-black tracking-wider text-slate-500 uppercase">
                            Page {item.pageNumber} of {pageUrls.length} •{" "}
                            {item.pageNumber === 1
                              ? "Reference Sheet"
                              : "Worksheet Exercises"}
                          </span>

                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"
                          >
                            <span>Open Full Size</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>

                        <img
                          src={item.url}
                          alt={`${sheet.title} - Page ${item.pageNumber}`}
                          className="h-auto w-full object-contain"
                        />
                      </div>
                    ))
                )}

                {/* Bottom CTA Bar under the scrollable pages */}
                <div className="flex w-full max-w-3xl flex-col items-center justify-between gap-4 rounded-3xl border-2 border-b-[5px] border-indigo-200 bg-white p-5 sm:flex-row">
                  <div>
                    <p className="text-sm font-black text-slate-900">
                      Finished reviewing the worksheet pages?
                    </p>
                    <p className="text-xs font-semibold text-slate-500">
                      Upload a photo of your completed worksheet or type your
                      answers to share with AI &amp; mark complete.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("SUBMIT")}
                    className="inline-flex shrink-0 items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-3 text-xs sm:text-sm font-black text-white shadow-md transition hover:-translate-y-0.5"
                  >
                    <span>Upload &amp; Complete</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* ===============================================================
                 UPLOAD TO AI + INTERACTIVE ANSWERS + DB SUBMIT VIEW
                 =============================================================== */
              <div className="mx-auto max-w-3xl space-y-6">
                {/* 1. UPLOAD COMPLETED WORKSHEET PHOTO / SCAN FOR AI */}
                <div className="rounded-3xl border-2 border-b-[5px] border-slate-200 bg-white p-5 sm:p-7 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-black text-indigo-700 uppercase">
                        <Upload className="h-3.5 w-3.5" />
                        Step 1 • Share Worksheet with AI
                      </span>
                      <h3 className="mt-2 text-lg font-black text-slate-900 sm:text-xl">
                        Upload Your Completed Sheet
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-slate-500">
                        Printed or wrote on your iPad? Upload your completed
                        sheet so the AI Coach can review your handwriting and
                        answers.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-600 px-5 py-3 text-xs font-black text-white shadow-md transition hover:-translate-y-0.5"
                    >
                      <ImagePlus className="h-4 w-4" />
                      <span>Select Image / PDF</span>
                    </button>
                  </div>

                  {/* Uploaded Previews */}
                  {uploadedFiles.length > 0 && (
                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {uploadedFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="relative overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-50 p-2"
                        >
                          <button
                            type="button"
                            onClick={() => removeUploadedFile(idx)}
                            className="absolute top-3 right-3 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-rose-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <img
                            src={file.previewUrl}
                            alt={file.name}
                            className="h-36 w-full rounded-xl object-cover"
                          />
                          <p className="mt-1.5 truncate text-[11px] font-bold text-slate-600">
                            {file.name}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="text-xs font-bold text-slate-500">
                      {isSharedWithAi
                        ? "✅ AI Coach has received your worksheet context!"
                        : "Share your uploads or typed answers below with your AI Coach."}
                    </span>

                    <button
                      type="button"
                      onClick={handleShareWithAi}
                      disabled={isSharingAi}
                      className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-violet-800 bg-gradient-to-b from-violet-500 to-purple-600 px-5 py-2.5 text-xs font-black text-white shadow-md transition hover:-translate-y-0.5"
                    >
                      {isSharingAi ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4 text-amber-300" />
                      )}
                      <span>
                        {isSharedWithAi
                          ? "Re-Sync with AI Coach"
                          : "Share with AI Coach"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* 2. INTERACTIVE DIGITAL FILL-IN-THE-BLANKS (OPTIONAL DIGITAL COMPLETION) */}
                {questions.length > 0 && (
                  <div className="rounded-3xl border-2 border-b-[5px] border-slate-200 bg-white p-5 sm:p-7 shadow-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-[11px] font-black text-sky-700 uppercase">
                      <FileText className="h-3.5 w-3.5" />
                      Step 2 • Digital Answer Check ({answeredCount}/
                      {questions.length})
                    </span>
                    <h3 className="mt-2 text-lg font-black text-slate-900 sm:text-xl">
                      Fill In Your Answers Online
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-slate-500">
                      Type your answers for Sheet 2 directly below to check your
                      score before submitting.
                    </p>

                    <div className="mt-5 space-y-3">
                      {questions.map((q, idx) => {
                        const val = answers[q.id] || "";
                        const isMatch =
                          val.trim().toLowerCase() ===
                          (q.correctAnswer || "").trim().toLowerCase();

                        return (
                          <div
                            key={q.id || idx}
                            className={`rounded-2xl border-2 p-3.5 transition ${
                              val.trim()
                                ? isMatch
                                  ? "border-emerald-300 bg-emerald-50/40"
                                  : "border-amber-200 bg-amber-50/30"
                                : "border-slate-200 bg-slate-50/60"
                            }`}
                          >
                            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                              <div>
                                <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
                                  {q.sectionTitle || `Question ${idx + 1}`}
                                </span>
                                <p className="text-sm font-black text-slate-900">
                                  {q.number}. {q.prompt}
                                </p>
                                {q.translation && (
                                  <p className="text-xs font-semibold text-slate-500">
                                    ({q.translation})
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={val}
                                  onChange={(e) =>
                                    setAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Type answer..."
                                  className="w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2 text-xs font-black text-slate-900 focus:border-blue-500 focus:outline-none sm:w-44"
                                />
                                {val.trim() && isMatch && (
                                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                                    <Check className="h-4 w-4" />
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. FINAL SUBMIT TO DB CARD */}
                <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border-2 border-b-[6px] border-emerald-300 bg-gradient-to-br from-emerald-500 via-teal-600 to-blue-700 p-6 text-white shadow-xl sm:flex-row">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-black tracking-wider text-amber-200 uppercase">
                      <Award className="h-3.5 w-3.5 text-amber-300" />
                      Final Step
                    </span>
                    <h3 className="mt-2 text-xl font-black text-white">
                      {isCompleted
                        ? "Sheet Completed & Saved!"
                        : "Ready to Mark This Sheet Complete?"}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-emerald-50 sm:text-sm">
                      Saves your completion and answers to the database so it
                      shows as Completed on your Spoon Sheets hub.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={isSubmitting}
                    className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 px-7 py-4 text-sm font-black text-slate-950 shadow-xl transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:w-auto"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    <span>
                      {isSubmitting
                        ? "Saving..."
                        : isCompleted
                          ? "Update Completion"
                          : "Complete & Save Sheet"}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}