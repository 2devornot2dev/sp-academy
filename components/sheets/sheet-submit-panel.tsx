"use client";

import React from "react";
import {
  Award,
  Check,
  CheckCircle2,
  FileText,
  ImagePlus,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type { SheetQuestionItem, UploadedSheetFile } from "./sheet-types";

interface SheetSubmitPanelProps {
  uploadedFiles: UploadedSheetFile[];
  onUploadClick: () => void;
  onRemoveFile: (idx: number) => void;
  isSharedWithAi: boolean;
  isSharingAi: boolean;
  onShareWithAi: () => void;
  questions: SheetQuestionItem[];
  answers: Record<string, string>;
  answeredCount: number;
  onAnswerChange: (questionId: string, value: string) => void;
  isSubmitting: boolean;
  isCompleted: boolean;
  onSubmit: () => void;
}

export function SheetSubmitPanel({
  uploadedFiles,
  onUploadClick,
  onRemoveFile,
  isSharedWithAi,
  isSharingAi,
  onShareWithAi,
  questions,
  answers,
  answeredCount,
  onAnswerChange,
  isSubmitting,
  isCompleted,
  onSubmit,
}: SheetSubmitPanelProps) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* 1. UPLOAD COMPLETED WORKSHEET PHOTO / SCAN FOR AI */}
      <div className="rounded-3xl border-2 border-b-[5px] border-slate-200 bg-white p-5 shadow-xs sm:p-7">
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
              Printed or wrote on your iPad? Upload your completed sheet so the
              AI Coach can review your handwriting and answers.
            </p>
          </div>

          <button
            type="button"
            onClick={onUploadClick}
            className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-600 px-5 py-3 text-xs font-black text-white shadow-md transition hover:-translate-y-0.5"
          >
            <ImagePlus className="h-4 w-4" />
            <span>Select Image / PDF</span>
          </button>
        </div>

        {uploadedFiles.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {uploadedFiles.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                className="relative overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-50 p-2"
              >
                <button
                  type="button"
                  onClick={() => onRemoveFile(idx)}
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
            onClick={onShareWithAi}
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

      {/* 2. INTERACTIVE DIGITAL FILL-IN-THE-BLANKS */}
      {questions.length > 0 && (
        <div className="rounded-3xl border-2 border-b-[5px] border-slate-200 bg-white p-5 shadow-xs sm:p-7">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-[11px] font-black text-sky-700 uppercase">
            <FileText className="h-3.5 w-3.5" />
            Step 2 • Digital Answer Check ({answeredCount}/{questions.length})
          </span>
          <h3 className="mt-2 text-lg font-black text-slate-900 sm:text-xl">
            Fill In Your Answers Online
          </h3>
          <p className="mt-0.5 text-xs font-semibold text-slate-500">
            Type your answers for Sheet 2 directly below to check your score
            before submitting.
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
                        onChange={(e) => onAnswerChange(q.id, e.target.value)}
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
            Saves your completion and answers to the database so it shows as
            Completed on your Spoon Sheets hub.
          </p>
        </div>

        <button
          type="button"
          onClick={onSubmit}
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
  );
}