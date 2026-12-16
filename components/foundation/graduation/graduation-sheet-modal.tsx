// components/foundation/graduation/graduation-sheet-modal.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Scroll,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createMilestoneSheet } from "@/app/actions/spoon-sheet-actions";
import { playSfx } from "@/lib/sfx";

interface GraduationSheetModalProps {
  isOpen: boolean;
  courseId: string;
  milestoneIndex: number;
  milestoneTheme: string;
  onClose: () => void;
  onSuccessRedirect: () => void;
}

const CONFIDENCE_OPTIONS = [
  { id: "nailed", emoji: "😎", label: "Locked In" },
  { id: "shaky", emoji: "😅", label: "A Little Shaky" },
  { id: "tough", emoji: "🤯", label: "Need More Practice" },
] as const;

const FOCUS_OPTIONS = [
  { id: "verbs", label: "Verb & Grammar Patterns" },
  { id: "phrases", label: "Remembering Key Phrases" },
  { id: "speaking", label: "Speaking Smoothly" },
] as const;

const SIZE_OPTIONS = [
  { id: "mini", label: "Quick Mini Sheet (6 Drills)" },
  { id: "full", label: "Full Practice Sheet (10 Drills)" },
] as const;

export function GraduationSheetModal({
  isOpen,
  courseId,
  milestoneIndex,
  milestoneTheme,
  onClose,
  onSuccessRedirect,
}: GraduationSheetModalProps) {
  const router = useRouter();
  const [confidence, setConfidence] =
    useState<(typeof CONFIDENCE_OPTIONS)[number]["id"]>("shaky");
  const [focusArea, setFocusArea] =
    useState<(typeof FOCUS_OPTIONS)[number]["id"]>("phrases");
  const [sheetSize, setSheetSize] =
    useState<(typeof SIZE_OPTIONS)[number]["id"]>("mini");
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    playSfx("spark");

    try {
      const res = await createMilestoneSheet({
        courseId,
        milestoneIndex,
        milestoneTheme,
        confidence,
        focusArea,
        sheetSize,
      });

      if (res.ok && res.sheetId) {
        toast.success("Building your custom Milestone Sheet! 📝", {
          description: "Opening your personalized worksheet now...",
        });
        onSuccessRedirect();
        router.push(`/sheets/${res.sheetId}`);
      } else {
        toast.error("Could not generate milestone sheet");
        setIsGenerating(false);
      }
    } catch (err: any) {
      toast.error(err?.message || "Could not generate milestone sheet");
      setIsGenerating(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-600 text-white shadow-sm">
              <Scroll className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-black tracking-wider text-emerald-600 uppercase">
                Custom Milestone {milestoneIndex} Sheet
              </span>
              <h3 className="text-lg font-black text-slate-900">
                Want a Quick Sheet for What Felt Shaky?
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* 1. Confidence Pulse */}
          <div>
            <p className="mb-2 text-xs font-black tracking-wide text-slate-500 uppercase">
              1. How did &ldquo;{milestoneTheme}&rdquo; feel?
            </p>
            <div className="grid grid-cols-3 gap-2">
              {CONFIDENCE_OPTIONS.map((opt) => {
                const active = confidence === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playSfx("tap");
                      setConfidence(opt.id);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-2xl border-2 border-b-4 p-2.5 text-center transition ${
                      active
                        ? "border-blue-600 bg-sky-50 text-blue-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-xl">{opt.emoji}</span>
                    <span className="text-[11px] font-black leading-tight">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Focus Area */}
          <div>
            <p className="mb-2 text-xs font-black tracking-wide text-slate-500 uppercase">
              2. What should this sheet target most?
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {FOCUS_OPTIONS.map((opt) => {
                const active = focusArea === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playSfx("tap");
                      setFocusArea(opt.id);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-b-[3px] px-3 py-2.5 text-xs font-black transition ${
                      active
                        ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {active && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Sheet Length */}
          <div>
            <p className="mb-2 text-xs font-black tracking-wide text-slate-500 uppercase">
              3. Sheet size
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SIZE_OPTIONS.map((opt) => {
                const active = sheetSize === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playSfx("tap");
                      setSheetSize(opt.id);
                    }}
                    className={`rounded-xl border-2 border-b-[3px] px-3 py-2.5 text-xs font-black transition ${
                      active
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Submit CTA */}
        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-xs font-black text-slate-500 hover:bg-slate-100"
          >
            Skip
          </button>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleGenerate()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-6 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:opacity-60 sm:flex-none"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Building Sheet...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-amber-200" />
                <span>Build My Milestone Sheet</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}