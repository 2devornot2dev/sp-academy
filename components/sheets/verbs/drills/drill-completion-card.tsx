"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";

interface PartialCompletionCardProps {
  isTouch1Complete: boolean;
  scopedCount: number;
  verbLabel: string;
  isCurrentTouchAlreadyDone: boolean;
  isFromHub: boolean;
  onEditAnswers: () => void;
  onSave: () => void;
}

export function PartialCompletionCard({
  isTouch1Complete,
  scopedCount,
  verbLabel,
  isCurrentTouchAlreadyDone,
  isFromHub,
  onEditAnswers,
  onSave,
}: PartialCompletionCardProps) {
  return (
    <Reveal
      key="touch-partial-complete"
      y={12}
      className="relative flex flex-col items-center justify-between gap-4 overflow-hidden rounded-3xl border-2 border-b-[5px] border-emerald-200 border-b-emerald-400 bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/50 px-5 py-5 text-center sm:px-6 lg:col-span-7"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-black tracking-wider text-emerald-800 uppercase">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        <span>
          {isTouch1Complete
            ? "Part 1 of 3 • Singulars Complete!"
            : "Part 2 of 3 • Plurals Complete!"}
        </span>
      </span>

      <div className="my-auto max-w-md space-y-1.5">
        <h3 className="text-lg font-black tracking-tight text-slate-900 sm:text-2xl">
          {isTouch1Complete
            ? `You nailed all ${scopedCount} Singular forms of ${verbLabel}!`
            : `You nailed all ${scopedCount} Plural forms of ${verbLabel}!`}
        </h3>
        <p className="text-xs font-semibold leading-relaxed text-slate-500 sm:text-sm">
          {isTouch1Complete
            ? "Save your Part 1 progress to return to the Learning Hub and continue your milestone!"
            : "Save your Part 2 progress to return to the Learning Hub — next up is Part 3 with Live AI Review!"}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onEditAnswers}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-slate-600 hover:bg-slate-50"
        >
          Edit Answers
        </button>

        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-2.5 text-xs font-black text-white shadow-md transition hover:brightness-105 sm:px-6 sm:text-sm"
        >
          <span>
            {isCurrentTouchAlreadyDone || isFromHub
              ? "Save & Return to Hub"
              : `Save ${isTouch1Complete ? "Singulars" : "Plurals"}`}
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </Reveal>
  );
}

interface FullCompletionCardProps {
  isPhotoStepDone: boolean;
  isAiStepDone: boolean;
  isAnalyzingSheet: boolean;
  isFromHub: boolean;
  totalQuestions: number;
  submittedFullCount: number;
  totalCorrectFull: number;
  mistakesToReview: number;
  s1Count: number;
  s1CorrectCount: number;
  s2Count: number;
  s2CorrectCount: number;
  onEditAnswers: () => void;
  onCheckAnswersAndUnlockAi: () => void;
  onOpenWhiteboard: () => void;
  onOpenSubmit: () => void;
}

export function FullCompletionCard({
  isPhotoStepDone,
  isAiStepDone,
  isAnalyzingSheet,
  isFromHub,
  totalQuestions,
  submittedFullCount,
  totalCorrectFull,
  mistakesToReview,
  s1Count,
  s1CorrectCount,
  s2Count,
  s2CorrectCount,
  onEditAnswers,
  onCheckAnswersAndUnlockAi,
  onOpenWhiteboard,
  onOpenSubmit,
}: FullCompletionCardProps) {
  const steps = [
    {
      key: "drills",
      rowClass: "border-emerald-200 bg-emerald-50/75",
      iconClass: "bg-emerald-500 text-white",
      icon: <Check className="h-4 w-4 stroke-[3]" />,
      title: `1. Written Drills (${submittedFullCount}/${totalQuestions})`,
      subtitle: "All blanks completed & saved",
      subtitleClass: "text-emerald-700",
      badge: "Done",
      badgeClass: "bg-emerald-100 text-emerald-800",
    },
    {
      key: "ai",
      rowClass: isAiStepDone
        ? "border-emerald-200 bg-emerald-50/75 hover:bg-emerald-50"
        : "border-indigo-300 bg-indigo-50/90 ring-2 ring-indigo-400/30 hover:bg-indigo-100/80",
      iconClass: isAiStepDone
        ? "bg-emerald-500 text-white"
        : "bg-gradient-to-b from-indigo-500 to-purple-600 text-white",
      icon: isAiStepDone ? (
        <Check className="h-4 w-4 stroke-[3]" />
      ) : (
        <Sparkles className="h-4 w-4" />
      ),
      title: "2. Live 1-on-1 AI Coach Review",
      subtitle: isAiStepDone
        ? "Speaking rounds completed with Vox"
        : "4 quick speaking & ending rounds with Vox",
      subtitleClass: isAiStepDone ? "text-emerald-700" : "text-indigo-700",
      badge: isAiStepDone ? "Done" : "Up Next",
      badgeClass: isAiStepDone
        ? "bg-emerald-100 text-emerald-800"
        : "bg-indigo-600 text-white",
      disabled: isAnalyzingSheet,
      onClick: isAiStepDone ? onOpenWhiteboard : onCheckAnswersAndUnlockAi,
    },
    {
      key: "photo",
      rowClass: isPhotoStepDone
        ? "border-emerald-200 bg-emerald-50/75"
        : isAiStepDone
          ? "border-amber-300 bg-amber-50/90 hover:bg-amber-100/70"
          : "border-slate-200 bg-slate-50/80 hover:bg-slate-100/70",
      iconClass: isPhotoStepDone
        ? "bg-emerald-500 text-white"
        : isAiStepDone
          ? "bg-amber-400 text-slate-950"
          : "bg-slate-200 text-slate-500",
      icon: isPhotoStepDone ? (
        <Check className="h-4 w-4 stroke-[3]" />
      ) : (
        <Camera className="h-4 w-4" />
      ),
      title: "3. Handwritten Paper Photo",
      subtitle: isPhotoStepDone
        ? "Handwriting verified by AI Vision"
        : "Optional bonus — write on paper & snap a photo",
      subtitleClass: isPhotoStepDone
        ? "text-emerald-700"
        : isAiStepDone
          ? "text-amber-800"
          : "text-slate-500",
      badge: isPhotoStepDone ? "Verified" : "Optional",
      badgeClass: isPhotoStepDone
        ? "bg-emerald-100 text-emerald-800"
        : isAiStepDone
          ? "bg-amber-200 text-amber-900"
          : "bg-slate-200/80 text-slate-500",
      onClick: onOpenSubmit,
    },
  ];

  return (
    <Reveal
      key="completion-spotlight"
      y={12}
      className="relative flex flex-col justify-between gap-3.5 overflow-hidden rounded-3xl border-2 border-b-[5px] border-emerald-200 border-b-emerald-400 bg-gradient-to-br from-emerald-50/55 via-white to-indigo-50/40 px-4 py-4 sm:px-6 sm:py-5 lg:col-span-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-black tracking-wider text-emerald-800 uppercase sm:text-[11px]">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              {isPhotoStepDone
                ? "Worksheet Verified"
                : isAiStepDone
                  ? "AI Review Done"
                  : "Drills Complete"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-black text-slate-700 ring-1 ring-slate-200/80 sm:text-[11px]">
            {totalCorrectFull}/{totalQuestions} Spot-On
          </span>
        </div>

        <button
          type="button"
          onClick={onEditAnswers}
          className="text-xs font-bold text-slate-500 underline hover:text-slate-800"
        >
          Edit Answers
        </button>
      </div>

      <div className="space-y-2">
        <div>
          <h3 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
            {isPhotoStepDone
              ? "All Steps Verified & Locked In! 🏆"
              : isAiStepDone
                ? "Optional: Upload Your Handwritten Sheet"
                : mistakesToReview > 0
                  ? `Ready for Vox to Coach ${mistakesToReview} Ending${mistakesToReview === 1 ? "" : "s"}`
                  : "Perfect Drills! Ready for Live Speaking with Vox"}
          </h3>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            {isPhotoStepDone
              ? "Your written answers, AI coaching, and paper photo are all complete."
              : isAiStepDone
                ? "Snap a quick photo of your paper sheet for bonus verification, or head straight back to the hub."
                : "Lock these forms into spoken memory with 4 rapid rounds on the AI Whiteboard."}
          </p>
        </div>

        {s1Count > 0 && s2Count > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-2.5 py-1 text-[11px] font-black text-blue-700 ring-1 ring-sky-200/80">
              <Check className="h-3 w-3 stroke-[3]" />
              <span>
                Singulier: {s1CorrectCount}/{s1Count}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-purple-50 px-2.5 py-1 text-[11px] font-black text-purple-700 ring-1 ring-purple-200/80">
              <Check className="h-3 w-3 stroke-[3]" />
              <span>
                Pluriel: {s2CorrectCount}/{s2Count}
              </span>
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-center gap-2">
        {steps.map((step) => {
          const content = (
            <>
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl shadow-2xs ${step.iconClass}`}
                >
                  {step.icon}
                </span>
                <div className="min-w-0">
                  <span className="block text-xs font-black text-slate-900">
                    {step.title}
                  </span>
                  <span
                    className={`block truncate text-[11px] font-semibold ${step.subtitleClass}`}
                  >
                    {step.subtitle}
                  </span>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${step.badgeClass}`}
              >
                {step.badge}
              </span>
            </>
          );

          return step.onClick ? (
            <button
              key={step.key}
              type="button"
              disabled={step.disabled}
              onClick={step.onClick}
              className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${step.rowClass}`}
            >
              {content}
            </button>
          ) : (
            <div
              key={step.key}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 ${step.rowClass}`}
            >
              {content}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        {isPhotoStepDone ? (
          <Link
            href={isFromHub ? "/learning-hub" : "/sheets"}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-6 py-2.5 text-xs font-black text-white shadow-md transition hover:brightness-105 sm:text-sm"
          >
            <span>
              {isFromHub
                ? "Return to Learning Hub"
                : "Back to All Spoon Sheets"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : isAiStepDone ? (
          <>
            <Link
              href={isFromHub ? "/learning-hub" : "/sheets"}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-slate-600 transition hover:bg-slate-50"
            >
              Upload Later · {isFromHub ? "Hub" : "Sheets"}
            </Link>
            <button
              type="button"
              onClick={onOpenSubmit}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-2.5 text-xs font-black text-white shadow-md transition hover:brightness-105 sm:text-sm"
            >
              <Camera className="h-4 w-4" />
              <span>Upload Paper Photo</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={isAnalyzingSheet}
            onClick={onCheckAnswersAndUnlockAi}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-900 bg-gradient-to-b from-indigo-500 to-purple-600 px-6 py-2.5 text-xs font-black text-white shadow-md transition hover:brightness-105 disabled:opacity-50 sm:text-sm"
          >
            {isAnalyzingSheet ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing Sheet...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Check Answers &amp; Start AI Review</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        )}
      </div>
    </Reveal>
  );
}