// components/freestyle/review/review-scorecard-and-finale.tsx
"use client";

import { useState, useMemo } from "react";
import {
  Sparkles,
  Trophy,
  Volume2,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Crown,
  Quote,
  Camera,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { getAlphaGrade } from "@/lib/freestyle/grades";
import { getFreestyleTutor } from "@/lib/freestyle/tutors";
import type { ReviewData, SpriteOutro } from "./review-types";
import type { BookImageReviewSummary } from "@/app/actions/get-user-reviews";

function getBarColor(score: number | null | undefined): string {
  if (score === null || score === undefined) return "bg-slate-300";
  if (score >= 90) return "bg-gradient-to-r from-emerald-400 to-teal-500";
  if (score >= 80) return "bg-gradient-to-r from-sky-400 to-blue-500";
  if (score >= 70) return "bg-gradient-to-r from-amber-400 to-orange-500";
  return "bg-gradient-to-r from-rose-400 to-pink-500";
}

interface ReviewStepOneScorecardProps {
  review: ReviewData;
  bookImageChallenge?: BookImageReviewSummary | null;
  repairCardsCount: number;
  practicePhrasesCount: number;
  tutor: ReturnType<typeof getFreestyleTutor>;
  onNextStep: () => void;
}

export function ReviewStepOneScorecard({
  review,
  bookImageChallenge,
  repairCardsCount,
  practicePhrasesCount,
  tutor,
  onNextStep,
}: ReviewStepOneScorecardProps) {
  const [insightIdx, setInsightIdx] = useState<number>(0);

  const overallGrade = getAlphaGrade(review.metrics.overallScore);
  const skillCards = [
    { label: "Grammar", score: review.metrics.grammarScore },
    { label: "Vocabulary", score: review.metrics.vocabScore },
    { label: "Pronunciation", score: review.metrics.pronunciationScore },
    { label: "Fluency", score: review.metrics.fluencyScore },
  ];

  const insightSlides = useMemo(() => {
    const slides: Array<{
      id: string;
      shortLabel: string;
    }> = [];

    if (bookImageChallenge?.imageUrl) {
      slides.push({ id: "scene", shortLabel: "Scene Snapshot" });
    }
    if (review.grammarAnalysis) {
      slides.push({ id: "pattern", shortLabel: "#1 Pattern" });
    }
    if (review.overallFeedback.bestMoment) {
      slides.push({ id: "best", shortLabel: "Best Line" });
    }
    if (
      review.overallFeedback.strengths &&
      review.overallFeedback.strengths.length > 0
    ) {
      slides.push({ id: "wins", shortLabel: "What You Nailed" });
    }
    return slides;
  }, [review, bookImageChallenge]);

  const safeInsightIdx =
    insightSlides.length > 0
      ? Math.min(insightIdx, insightSlides.length - 1)
      : 0;
  const activeSlide = insightSlides[safeInsightIdx] || null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12 animate-in fade-in duration-300">
      {/* Left 6 Cols: Bright 3D Report Card + Tutor + 2x2 Skill Cards */}
      <div className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/95 border-b-slate-300 bg-white shadow-lg sm:rounded-[2rem] lg:col-span-6">
        <div className="h-2 w-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-600" />

        <div className="flex h-full flex-col justify-between gap-4 p-4 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-0.5 text-[10px] font-black tracking-wider text-indigo-700 uppercase">
                <Sparkles className="h-3 w-3 text-amber-500" />
                Overall Report Card
              </span>
              <span className="text-[11px] font-bold text-slate-400">
                {repairCardsCount} Repairs • {practicePhrasesCount} Drills
              </span>
            </div>

            <div className="mt-3.5 flex items-center gap-3.5 sm:gap-5">
              <div className="relative shrink-0">
                <div
                  className={`flex h-16 w-16 -rotate-2 flex-col items-center justify-center rounded-2xl border-b-[5px] shadow-md sm:h-22 sm:w-22 sm:rounded-3xl sm:border-b-[6px] ${overallGrade.heroEmblem}`}
                >
                  <span className="text-2xl font-black leading-none sm:text-4xl">
                    {overallGrade.letter}
                  </span>
                  <span className="mt-0.5 text-[8px] font-black tracking-wider uppercase opacity-90 sm:mt-1 sm:text-[9px]">
                    {overallGrade.tier}
                  </span>
                </div>
                <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-slate-950 shadow-xs sm:h-6 sm:w-6">
                  <Crown className="h-2.5 w-2.5 fill-current sm:h-3 sm:w-3" />
                </span>
              </div>

              <p className="text-xs font-semibold leading-relaxed text-slate-600 sm:text-sm">
                {review.overallFeedback.summary}
              </p>
            </div>
          </div>

          {/* Compact Tutor Partner Note */}
          <div className="flex items-center gap-3 rounded-2xl border border-sky-200/80 bg-gradient-to-r from-sky-50/90 via-indigo-50/50 to-white p-3">
            <img
              src={
                overallGrade.letter.startsWith("A")
                  ? tutor.avatars.happy
                  : tutor.avatars.default
              }
              alt={tutor.name}
              className="h-10 w-10 shrink-0 rounded-xl border-2 border-sky-300 object-cover object-top shadow-2xs sm:h-11 sm:w-11"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-slate-900">
                  {tutor.name}
                </span>
                <span className="rounded bg-sky-100 px-1.5 py-0.2 text-[9px] font-black tracking-wider text-sky-800 uppercase">
                  AI Partner
                </span>
              </div>
              <p className="mt-0.5 flex items-start gap-1 text-[11px] font-semibold italic text-slate-600 sm:text-xs">
                <Quote className="mt-0.5 h-3 w-3 shrink-0 rotate-180 text-sky-500" />
                <span className="line-clamp-2">
                  {review.overallFeedback.encouragement}
                </span>
              </p>
            </div>
          </div>

          {/* 2x2 Tactile Button-Style Skill Cards */}
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {skillCards.map((row) => {
              const g = getAlphaGrade(row.score);
              const pct = row.score !== null ? Math.min(100, row.score) : 0;
              return (
                <div
                  key={row.label}
                  className="flex flex-col justify-between gap-2 rounded-2xl border-2 border-b-4 border-slate-200/90 border-b-slate-300 bg-slate-50/70 p-2.5 transition hover:border-sky-300 hover:bg-white sm:p-3"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-[10px] font-black tracking-wider text-slate-700 uppercase sm:text-xs">
                      {row.label}
                    </span>
                    <span
                      className={`inline-flex h-7 min-w-[36px] shrink-0 items-center justify-center rounded-xl border border-b-2 px-2 text-xs font-black sm:text-sm ${g.pill}`}
                    >
                      {g.letter}
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${getBarColor(
                        row.score,
                      )}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 6 Cols: Interactive "Next-Click" Highlights Deck + Step 2 CTA */}
      <div className="flex flex-col justify-between gap-3.5 sm:gap-4 lg:col-span-6">
        {activeSlide && (
          <div className="flex flex-1 flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/95 border-b-slate-300 bg-white p-4 shadow-lg sm:rounded-[2rem] sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {insightSlides.map((sl, idx) => {
                  const isSelected = idx === safeInsightIdx;
                  return (
                    <button
                      key={sl.id}
                      type="button"
                      onClick={() => setInsightIdx(idx)}
                      className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-black transition ${
                        isSelected
                          ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {sl.shortLabel}
                    </button>
                  );
                })}
              </div>

              <span className="shrink-0 text-[10px] font-black tracking-wider text-slate-400 uppercase">
                {safeInsightIdx + 1}/{insightSlides.length}
              </span>
            </div>

            <div className="my-auto py-3.5 sm:py-4">
              {activeSlide.id === "scene" &&
                bookImageChallenge &&
                bookImageChallenge.imageUrl && (
                  <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
                    <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-2xl border-2 border-purple-200 bg-slate-900 shadow-xs sm:w-44">
                      <img
                        src={bookImageChallenge.imageUrl}
                        alt={`Page ${bookImageChallenge.pageNumber}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-lg bg-slate-950/80 px-2 py-0.5 text-[9px] font-black text-amber-300 uppercase backdrop-blur-md">
                        <Camera className="h-2.5 w-2.5" />
                        Page {bookImageChallenge.pageNumber}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <span className="flex items-center gap-1.5 text-[10px] font-black tracking-widest text-purple-700 uppercase">
                        <Camera className="h-3.5 w-3.5" />
                        Scene Snapshot Challenge
                      </span>

                      {bookImageChallenge.userDescription && (
                        <div>
                          <span className="block text-[10px] font-bold text-slate-400 uppercase">
                            How You Explained the Picture:
                          </span>
                          <p className="text-sm font-black text-slate-900">
                            &ldquo;{bookImageChallenge.userDescription}&rdquo;
                          </p>
                        </div>
                      )}

                      {bookImageChallenge.pageTextTarget && (
                        <div>
                          <span className="block text-[10px] font-bold text-purple-600 uppercase">
                            Story Page Reference:
                          </span>
                          <p className="text-xs font-extrabold text-purple-950">
                            &ldquo;{bookImageChallenge.pageTextTarget}&rdquo;
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              {activeSlide.id === "pattern" && review.grammarAnalysis && (
                <div className="rounded-2xl border border-rose-200/80 bg-gradient-to-r from-rose-50/90 via-white to-amber-50/40 p-4">
                  <span className="flex items-center gap-1.5 text-[10px] font-black tracking-widest text-rose-600 uppercase">
                    <AlertCircle className="h-3.5 w-3.5" />
                    #1 Pattern to Master
                  </span>
                  <h3 className="mt-1.5 text-base font-black text-slate-900 sm:text-lg">
                    {review.grammarAnalysis.topWeakness}
                  </h3>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600 sm:text-sm">
                    {review.grammarAnalysis.explanation}
                  </p>
                </div>
              )}

              {activeSlide.id === "best" &&
                review.overallFeedback.bestMoment && (
                  <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white p-4">
                    <span className="flex items-center gap-1.5 text-[10px] font-black tracking-widest text-emerald-700 uppercase">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      Your Best Line of the Call
                    </span>
                    <p className="mt-1.5 text-base font-black text-emerald-950 sm:text-lg">
                      &ldquo;{review.overallFeedback.bestMoment.quote}&rdquo;
                    </p>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-emerald-800 sm:text-sm">
                      {review.overallFeedback.bestMoment.compliment}
                    </p>
                  </div>
                )}

              {activeSlide.id === "wins" &&
                review.overallFeedback.strengths && (
                  <div className="rounded-2xl border border-sky-200/80 bg-sky-50/40 p-4">
                    <span className="flex items-center gap-1.5 text-[10px] font-black tracking-widest text-emerald-600 uppercase">
                      <Trophy className="h-3.5 w-3.5" />
                      What You Nailed
                    </span>
                    <ul className="mt-2.5 space-y-2">
                      {review.overallFeedback.strengths.map((s, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-xs font-semibold leading-snug text-slate-700 sm:text-sm"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>

            {insightSlides.length > 1 && (
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() =>
                    setInsightIdx((prev) =>
                      prev > 0 ? prev - 1 : insightSlides.length - 1,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-600 transition hover:bg-slate-50 active:translate-y-0.5 active:border-b-0"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setInsightIdx((prev) => (prev + 1) % insightSlides.length)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-b-[3px] border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-black text-indigo-700 transition hover:bg-indigo-100 active:translate-y-0.5 active:border-b-0"
                >
                  <span>
                    Next:{" "}
                    {
                      insightSlides[
                        (safeInsightIdx + 1) % insightSlides.length
                      ].shortLabel
                    }
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onNextStep}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-3.5 text-left text-white shadow-xl shadow-blue-500/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:rounded-3xl sm:px-6 sm:py-4"
        >
          <span className="block text-sm font-black sm:text-base">
            {repairCardsCount > 0
              ? `Step 2: Fix & Upgrade Deck (${repairCardsCount} Cards)`
              : "Step 3: Speaking Drills"}
          </span>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/20 sm:h-10 sm:w-10">
            <ArrowRight className="h-5 w-5" />
          </span>
        </button>
      </div>
    </div>
  );
}

// =============================================================================
// CLEAN FINALE / CELEBRATION CARD (Single CTA -> All Reviews)
// =============================================================================
interface ReviewCelebrationStageProps {
  spriteOutro?: SpriteOutro | null;
  tutor: ReturnType<typeof getFreestyleTutor>;
  onReplayAudio: (outro?: SpriteOutro | null) => void;
  onContinueToAllReviews?: () => void;
}

export function ReviewCelebrationStage({
  spriteOutro,
  tutor,
  onReplayAudio,
  onContinueToAllReviews,
}: ReviewCelebrationStageProps) {
  return (
    <div className="mx-auto max-w-lg overflow-hidden rounded-3xl border-2 border-b-[6px] border-emerald-300 border-b-emerald-400 bg-white shadow-xl animate-in zoom-in-95 duration-300 sm:rounded-[2rem]">
      <div className="h-2 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-sky-500" />

      <div className="space-y-5 p-5 text-center sm:p-7">
        {/* Compact Header Lockup */}
        <div className="flex flex-col items-center gap-2.5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-3xl text-white shadow-md sm:h-18 sm:w-18 sm:rounded-3xl">
            🏆
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Review Complete!
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-xs font-semibold leading-relaxed text-slate-500 sm:text-sm">
              Your fixes and native upgrades are saved in your Word Matrix, and
              your 3-Min AI Workout is now unlocked!
            </p>
          </div>
        </div>

        {/* Tutor Sign-Off Box */}
        {spriteOutro && (
          <div className="rounded-2xl border-2 border-sky-200/90 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/40 p-4 text-left shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={tutor.avatars.happy}
                  alt={tutor.name}
                  className="h-10 w-10 shrink-0 rounded-xl border-2 border-sky-300 object-cover object-top shadow-2xs"
                />
                <div>
                  <span className="block text-xs font-black tracking-wider text-blue-700 uppercase">
                    {tutor.name}
                  </span>
                  <span className="block text-[10px] font-bold text-slate-400">
                    AI Tutor Sign-Off
                  </span>
                </div>
              </div>

              {(spriteOutro.nativeAudioUrl || spriteOutro.targetAudioUrl) && (
                <button
                  type="button"
                  onClick={() => onReplayAudio(spriteOutro)}
                  className="inline-flex items-center gap-1 rounded-xl border-2 border-b-[3px] border-sky-200 bg-white px-3 py-1.5 text-[11px] font-black text-blue-600 shadow-2xs transition hover:bg-sky-50 active:translate-y-0.5 active:border-b-0"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Replay Voice</span>
                </button>
              )}
            </div>

            <p className="mt-3 text-xs font-bold leading-relaxed text-slate-800 sm:text-sm">
              &ldquo;{spriteOutro.nativeLine}&rdquo;
            </p>
            <p className="mt-1.5 text-xs font-black text-indigo-700">
              &ldquo;{spriteOutro.targetLine}&rdquo;
            </p>
          </div>
        )}

        {/* Single Unmistakable Primary Action -> Back to All Reviews */}
        <button
          type="button"
          onClick={onContinueToAllReviews}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-4 text-sm font-black text-white shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
        >
          <span>Continue to All Reviews</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}