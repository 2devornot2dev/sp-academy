// components/sheets/ai-sidebar/sidebar-idle-panel.tsx
"use client";

import React from "react";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Headphones,
  HelpCircle,
  Loader2,
  RotateCcw,
  Sparkles,
  Zap,
} from "lucide-react";
import { playSfx } from "@/lib/sfx";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";

export function SidebarIdlePanel({
  coachName,
  coachAvatarUrl,
  isConnecting,
  onStartSession,
  onPracticeAgain,
  onRechargeAndStart,
}: {
  coachName: string;
  coachAvatarUrl: string;
  isConnecting: boolean;
  onStartSession: () => void;
  onPracticeAgain: () => void;
  onRechargeAndStart: () => void;
}) {
  const {
    sheet,
    activeTab,
    setActiveTab,
    questions,
    answeredCount,
    isTouch1Only,
    isTouch2Only,
    isCurrentTouchAlreadyDone,
    singularsAnsweredCount,
    pluralsAnsweredCount,
    saveTouchAndReturnToHub,
    isAnalyzingSheet,
    analysisFeedLines,
    reviewSteps,
    isAiUnlocked,
    isAiTimeExhausted,
    isAiReviewFinished,
    remainingVoiceSeconds,
    spriteEnergy,
    isRecharging,
    activeChoiceHint,
    setActiveChoiceHint,
    speakText,
  } = useSheet();

  const isPartialTouch = isTouch1Only || isTouch2Only;
  const s1Total =
    questions.filter((q) => (q.tableId || "t1") === "t1").length || 6;
  const s2Total = questions.filter((q) => q.tableId === "t2").length || 6;
  const partCount = isTouch1Only
    ? singularsAnsweredCount
    : pluralsAnsweredCount;
  const partTotal = isTouch1Only ? s1Total : s2Total;
  const isPartReadyToSave = partCount >= partTotal;

  const remainingMins = Math.max(1, Math.ceil(remainingVoiceSeconds / 60));
  const mistakesCount = reviewSteps.filter(
    (s) => s.stepType === "MISTAKE_ENDING",
  ).length;
  const isDoneWithAiHelper = isAiTimeExhausted || isAiReviewFinished;

  const primaryVerb = sheet.targets?.[0] || "this verb";
  const secondaryVerb = sheet.targets?.[1] || null;

  return (
    <div className="flex flex-col justify-between gap-4 p-4 sm:p-5 md:h-full">
      <div className="space-y-4">
        {/* Coach Header */}
        <Reveal
          y={16}
          delay={0.08}
          className="flex items-center gap-3 border-b border-slate-200 pb-3.5 sm:pb-4"
        >
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-b-4 border-sky-400 bg-white shadow-sm">
            <img
              src={coachAvatarUrl}
              alt={coachName}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-blue-600 uppercase">
              <Sparkles className="h-3 w-3" />
              1-on-1 Guided Coach
            </span>
            <h3 className="truncate text-base font-black text-slate-900">
              {coachName} • Worksheet Review
            </h3>
          </div>
        </Reveal>

        {/* Status Card */}
        {isPartialTouch ? (
          <Reveal
            key={isTouch1Only ? "touch1-card" : "touch2-card"}
            y={18}
            delay={0.14}
            className="space-y-2.5 rounded-2xl border-2 border-emerald-200 bg-white p-4 text-xs font-semibold leading-relaxed text-slate-600 shadow-2xs"
          >
            <div className="flex items-center justify-between text-[11px] font-black uppercase">
              <span className="text-emerald-700">
                {isTouch1Only
                  ? "Part 1 of 3 • Singulars"
                  : "Part 2 of 3 • Plurals"}
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">
                {partCount}/{partTotal} Filled
              </span>
            </div>
            <p>
              {isTouch1Only ? (
                <>
                  1. Tap each <strong>Singular</strong> word on{" "}
                  <strong>Page 1</strong>.<br />
                  2. Fill in the{" "}
                  <strong>{partTotal} Singular blanks</strong> on{" "}
                  <strong>Page 2</strong>.<br />
                  3. Save to return to the Learning Hub! Live AI review with{" "}
                  <strong>{coachName}</strong> unlocks on{" "}
                  <strong>Part 3</strong>.
                </>
              ) : (
                <>
                  1. Tap each <strong>Plural</strong> word on{" "}
                  <strong>Page 1</strong>.<br />
                  2. Fill in the{" "}
                  <strong>{partTotal} Plural blanks</strong> on{" "}
                  <strong>Page 2</strong>.<br />
                  3. Save to return to the Learning Hub—then we&apos;ll do our
                  live AI Whiteboard review &amp; optional paper photo on{" "}
                  <strong>Part 3</strong>!
                </>
              )}
            </p>
          </Reveal>
        ) : isAnalyzingSheet ? (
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
                Upload a photo of your handwritten sheet for bonus verification,
                or head straight back to the hub!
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
              Analysis Ready • 4-Phase Guided Review
            </span>
            <h4 className="text-sm font-black text-slate-900">
              {mistakesCount > 0
                ? `${mistakesCount} Ending${mistakesCount > 1 ? "s" : ""} to Fix + Pronunciation Rounds`
                : "12/12 Correct! Ready for Pronunciation & Q&A"}
            </h4>
            <p className="text-xs font-semibold leading-relaxed text-slate-500">
              Start your 1-on-1 session below. {coachName} will review your
              sheet, practice{" "}
              <strong className="text-blue-600">{primaryVerb}</strong>
              {secondaryVerb ? (
                <>
                  {" "}
                  &amp;{" "}
                  <strong className="text-purple-600">{secondaryVerb}</strong>
                </>
              ) : null}{" "}
              pronunciation, and answer your worksheet questions!
            </p>
          </Reveal>
        ) : (
          <Reveal
            key="locked"
            y={18}
            delay={0.14}
            className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 text-xs font-semibold leading-relaxed text-slate-500"
          >
            <div className="flex items-center justify-between text-[11px] font-black text-slate-400 uppercase">
              <span>How to Unlock {coachName}</span>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-600">
                {answeredCount}/{questions.length} Filled
              </span>
            </div>
            <p>
              1. Tap each word in the tables on <strong>Page 1</strong>.<br />
              2. Fill in all {questions.length} blanks in the{" "}
              <strong>Page 2 Spotlight</strong> to unlock your live review
              with <strong>{coachName}</strong>.<br />
              3. Optional: upload a handwritten paper photo for bonus
              verification!
            </p>
          </Reveal>
        )}

        {/* Quick 2-Choice Hint Card */}
        {activeChoiceHint &&
          !isAnalyzingSheet &&
          (isPartialTouch || !isDoneWithAiHelper) && (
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
                            ? "border-sky-500 bg-sky-400 text-white"
                            : "border-purple-700 bg-purple-600 text-white"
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
        {isPartialTouch ? (
          isPartReadyToSave ? (
            <button
              type="button"
              onClick={() =>
                void saveTouchAndReturnToHub(isTouch1Only ? 1 : 2)
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-3.5 text-xs font-black text-white shadow-md transition hover:brightness-105 sm:text-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {isCurrentTouchAlreadyDone
                  ? "Save Updates & Return to Hub"
                  : "Save Progress & Return to Hub"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : activeTab !== "PAGE_2" ? (
            <button
              type="button"
              onClick={() => setActiveTab("PAGE_2")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-4 py-3 text-xs font-black text-white shadow-sm transition hover:brightness-105"
            >
              <span>
                Go to {isTouch1Only ? "Singulars" : "Plurals"} Drills (
                {partCount}/{partTotal})
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-center text-xs font-bold text-slate-500">
              Fill all {partTotal} {isTouch1Only ? "Singular" : "Plural"} blanks
              ({partCount}/{partTotal}) to lock in Part{" "}
              {isTouch1Only ? "1" : "2"}!
            </div>
          )
        ) : isDoneWithAiHelper ? (
          <div className="space-y-2">
            {!isAiTimeExhausted ? (
              <button
                type="button"
                disabled={isConnecting}
                onClick={onPracticeAgain}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-4 py-2.5 text-xs font-black text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
              >
                {isConnecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5 text-blue-600" />
                )}
                <span>
                  {isConnecting
                    ? `Connecting ${coachName}...`
                    : `Practice Again with ${coachName} (${remainingMins}m left)`}
                </span>
              </button>
            ) : spriteEnergy > 0 ? (
              <button
                type="button"
                disabled={isRecharging || isConnecting}
                onClick={onRechargeAndStart}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                {isRecharging || isConnecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4 fill-current" />
                )}
                <span>
                  {isRecharging
                    ? "Recharging..."
                    : `Replay 10m AI Session (1 ⚡ • ${spriteEnergy} left)`}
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
          <button
            type="button"
            onClick={onStartSession}
            disabled={isConnecting || isAnalyzingSheet}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-3.5 text-xs font-black text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-40 sm:text-sm"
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
        ) : (
          <div className="space-y-2">
            {activeTab !== "PAGE_2" ? (
              <button
                type="button"
                onClick={() => setActiveTab("PAGE_2")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-4 py-3 text-xs font-black text-white shadow-sm transition hover:brightness-105"
              >
                <span>
                  Go to Page 2 Drills ({answeredCount}/{questions.length})
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab("SUBMIT")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-black text-emerald-800 transition hover:bg-emerald-100"
              >
                <Camera className="h-3.5 w-3.5 text-emerald-600" />
                <span>Upload Paper Photo (Optional)</span>
              </button>
            )}
          </div>
        )}
      </Reveal>
    </div>
  );
}