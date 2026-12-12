// components/sheets/ai-sidebar/sidebar-idle-panel.tsx
"use client";

import React from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Headphones,
  HelpCircle,
  Loader2,
  Lock,
  Sparkles,
  Zap,
} from "lucide-react";
import { playSfx } from "@/lib/sfx";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import Link from "next/link";

export function SidebarIdlePanel({
  coachName,
  coachAvatarUrl,
  isConnecting,
  onStartSession,
}: {
  coachName: string;
  coachAvatarUrl: string;
  isConnecting: boolean;
  onStartSession: () => void;
}) {
  const {
    sheet,
    setActiveTab,
    isAnalyzingSheet,
    analysisFeedLines,
    reviewSteps,
    isAiUnlocked,
    isAiTimeExhausted,
    isAiReviewFinished,
    remainingVoiceSeconds,
    spriteEnergy,
    isRecharging,
    rechargeWithEnergy,
    checkAnswersAndUnlockAi,
    activeChoiceHint,
    setActiveChoiceHint,
    speakText,
  } = useSheet();

  const remainingMins = Math.max(1, Math.ceil(remainingVoiceSeconds / 60));
  const mistakesCount = reviewSteps.filter(
    (s) => s.stepType === "MISTAKE_ENDING",
  ).length;
  const isDoneWithAiHelper = isAiTimeExhausted || isAiReviewFinished;

  return (
    <div className="flex h-full flex-col justify-between p-5">
      <div className="space-y-4">
        {/* Coach Header */}
        <Reveal
          y={16}
          delay={0.08}
          className="flex items-center gap-3 border-b border-slate-200 pb-4"
        >
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-b-4 border-sky-400 bg-white shadow-sm">
            <img
              src={coachAvatarUrl}
              alt={coachName}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-blue-600 uppercase">
              <Sparkles className="h-3 w-3" />
              1-on-1 Guided Coach
            </span>
            <h3 className="text-base font-black text-slate-900">
              {coachName} • Worksheet Review
            </h3>
          </div>
        </Reveal>

        {/* Status Card */}
        {isAnalyzingSheet ? (
          <Reveal
            key="analyzing"
            y={18}
            delay={0.14}
            className="space-y-2.5 rounded-2xl border-2 border-indigo-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center gap-2 text-xs font-black text-indigo-700">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Analyzing Your Worksheet...</span>
            </div>
            <div className="space-y-1.5 pt-1">
              {analysisFeedLines.map((line, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 text-xs font-bold text-slate-600"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </Reveal>
        ) : isDoneWithAiHelper ? (
          <Reveal
            key="done"
            y={18}
            delay={0.14}
            className="space-y-3 rounded-2xl border-2 border-b-4 border-emerald-300 bg-emerald-50/80 p-5 text-center"
          >
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <div>
              <span className="inline-block rounded-full bg-emerald-200/80 px-2.5 py-0.5 text-[10px] font-black text-emerald-900 uppercase">
                {isAiTimeExhausted
                  ? "10m AI Session Limit Reached"
                  : "AI Coaching Complete"}
              </span>
              <h4 className="mt-1.5 text-base font-black text-emerald-950">
                AI Review Complete! 🎉
              </h4>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-emerald-800">
                Now write down your answers on your physical worksheet and{" "}
                <strong>upload your paper photo below</strong> to fully complete
                this sheet!
              </p>
            </div>
          </Reveal>
        ) : isAiUnlocked ? (
          <Reveal
            key="unlocked"
            y={18}
            delay={0.14}
            className="space-y-2.5 rounded-2xl border-2 border-emerald-200 bg-white p-4 shadow-2xs"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 uppercase">
              <CheckCircle2 className="h-3 w-3" />
              Analysis Ready • {reviewSteps.length} Guided Steps
            </span>
            <h4 className="text-sm font-black text-slate-900">
              {mistakesCount > 0
                ? `${mistakesCount} Ending${mistakesCount > 1 ? "s" : ""} to Review + 2 Verb Rounds`
                : "12/12 Correct! 2 Quick Verb Rounds"}
            </h4>
            <p className="text-xs font-semibold leading-relaxed text-slate-500">
              Start your 1-on-1 session below. {coachName} will open the{" "}
              <strong>AI Whiteboard</strong> and practice{" "}
              <strong>{sheet.targets?.[0] || "avoir"}</strong> &amp;{" "}
              <strong>{sheet.targets?.[1] || "être"}</strong> with live
              subtitles!
            </p>
          </Reveal>
        ) : (
          <Reveal
            key="locked"
            y={18}
            delay={0.14}
            className="rounded-2xl border border-slate-200 bg-white p-4 text-xs font-semibold leading-relaxed text-slate-500"
          >
            1. Study the tables on <strong>Page 1</strong>.<br />
            2. Fill in the 12 blanks on <strong>Page 2</strong> (or write them on
            your printed sheet).<br />
            3. Review with <strong>{coachName}</strong> and{" "}
            <strong>upload your handwritten paper photo</strong> to complete the
            sheet!
          </Reveal>
        )}

        {/* Quick 2-Choice Hint Card */}
        {activeChoiceHint && !isAnalyzingSheet && !isDoneWithAiHelper && (
          <Reveal
            key={activeChoiceHint.questionId}
            y={16}
            delay={0.18}
            className="rounded-2xl border-2 border-b-4 border-indigo-300 bg-white p-4 shadow-2xs"
          >
            <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-indigo-600 uppercase">
              <HelpCircle className="h-3 w-3" />
              Quick 2-Choice Hint (#{activeChoiceHint.number})
            </span>
            <p className="mt-1 text-xs font-bold text-slate-700">
              {activeChoiceHint.promptCue}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {activeChoiceHint.options.map((opt, idx) => {
                const picked = activeChoiceHint.pickedOption;
                const isRight =
                  opt.trim().toLowerCase() ===
                  activeChoiceHint.correctAnswer.trim().toLowerCase();
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      playSfx(isRight ? "correct" : "wrong");
                      setActiveChoiceHint({
                        ...activeChoiceHint,
                        pickedOption: opt,
                      });
                      speakText(
                        activeChoiceHint.fullAnswerSentence ||
                          activeChoiceHint.correctAnswer,
                      );
                    }}
                    className={`rounded-xl border-2 border-b-4 py-2 text-xs font-black transition ${
                      picked
                        ? isRight
                          ? "border-emerald-700 bg-emerald-500 text-white"
                          : "border-slate-200 bg-slate-100 text-slate-400"
                        : idx === 0
                          ? "border-amber-500 bg-amber-300 text-slate-950"
                          : "border-indigo-700 bg-indigo-600 text-white"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </Reveal>
        )}
      </div>

      {/* Bottom Action Dock */}
      <Reveal
        y={18}
        delay={0.22}
        className="space-y-2 border-t border-slate-200 pt-4"
      >
        {isDoneWithAiHelper ? (
          <div className="space-y-2.5">
            {/* Primary Required Completion Step: Upload Paper Photo */}

            {/* Back to All Spoon Sheets Button */}
            <Link
              href="/sheets"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-4 py-2.5 text-xs font-black text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to All Spoon Sheets</span>
            </Link>

            <button
              type="button"
              onClick={() => setActiveTab("SUBMIT")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-4 py-3.5 text-xs sm:text-sm font-black text-white shadow-md transition hover:brightness-105"
            >
              <Camera className="h-4 w-4" />
              <span>Upload Paper Photo to Complete Sheet</span>
            </button>

            {spriteEnergy > 0 ? (
              <button
                type="button"
                disabled={isRecharging}
                onClick={() => void rechargeWithEnergy()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                {isRecharging ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4 fill-current" />
                )}
                <span>
                  {isRecharging
                    ? "Recharging..."
                    : `New 10m AI Session (1 ⚡ • ${spriteEnergy} left)`}
                </span>
              </button>
            ) : (
              <a
                href="/conversation"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-gradient-to-b from-indigo-500 to-purple-600 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105"
              >
                <Zap className="h-4 w-4 text-amber-300" />
                <span>0 ⚡ Left • Do 1 AI Chat to Refill 3 ⚡</span>
              </a>
            )}

            <p className="text-center text-[11px] font-bold text-slate-400">
              Free 10m AI allowance also resets automatically tomorrow.
            </p>
          </div>
        ) : isAiUnlocked ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={onStartSession}
              disabled={isConnecting || isAnalyzingSheet}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-3.5 text-xs sm:text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-40"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Connecting {coachName}...</span>
                </>
              ) : (
                <>
                  <Headphones className="h-4 w-4" />
                  <span>
                    Start 1-on-1 Review with {coachName} ({remainingMins}m)
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("SUBMIT")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-black text-emerald-800 transition hover:bg-emerald-100"
            >
              <Camera className="h-3.5 w-3.5 text-emerald-600" />
              <span>Upload Paper Photo to Complete Sheet</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              disabled={isAnalyzingSheet}
              onClick={() => void checkAnswersAndUnlockAi()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-300 bg-slate-100 px-4 py-3.5 text-xs font-black text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Check Answers First to Unlock AI</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("SUBMIT")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-black text-emerald-800 transition hover:bg-emerald-100"
            >
              <Camera className="h-3.5 w-3.5 text-emerald-600" />
              <span>Upload Paper Photo to Complete Sheet</span>
            </button>
          </div>
        )}
      </Reveal>
    </div>
  );
}