// components/freestyle/review/freestyle-review-hub.tsx
"use client";

import { Fragment, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  Sparkles,
  Trophy,
  Volume2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Swords,
  Loader2,
  Check,
  BarChart3,
  Wrench,
  Mic,
  Crown,
  Quote,
  Dumbbell,
  Camera,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  FreestyleGrammarReview,
  type RepairCardItem,
} from "./freestyle-grammar-review";
import { FreestylePronunciationReview } from "./freestyle-pronunciation-review";
import { useSprite } from "@/context/sprite-context";
import { WordAudioProvider } from "@/context/word-audio-context";
import { getAlphaGrade, type TrickyWordItem } from "@/lib/freestyle/grades";
import { getFreestyleTutor } from "@/lib/freestyle/tutors";
import { ReviewData, SessionData, SpriteOutro } from "./review-types";
import { useRouter } from "next/navigation";
import { markReviewCompleted } from "@/app/actions/tutor-exercise-actions";
import { invokeTutorExercise } from "@/app/actions/invoke-tutor-exercise";
import type { BookImageReviewSummary } from "@/app/actions/get-user-reviews";

type Step = 1 | 2 | 3 | "celebration";

export interface ReviewApiResponse {
  session: SessionData;
  review: ReviewData;
  trickyWords?: TrickyWordItem[];
  bookImageChallenge?: BookImageReviewSummary | null;
}

interface Props {
  sessionId: string;
  initialData?: ReviewApiResponse | null;
  onComplete?: () => void;
}

const STEPS = [
  { id: 1, label: "Scorecard & Wins", icon: BarChart3 },
  { id: 2, label: "Fix & Upgrade Deck", icon: Wrench },
  { id: 3, label: "Speaking Drills", icon: Mic },
] as const;

function getBarColor(score: number | null | undefined): string {
  if (score === null || score === undefined) return "bg-slate-300";
  if (score >= 90) return "bg-gradient-to-r from-emerald-400 to-teal-500";
  if (score >= 80) return "bg-gradient-to-r from-sky-400 to-blue-500";
  if (score >= 70) return "bg-gradient-to-r from-amber-400 to-orange-500";
  return "bg-gradient-to-r from-rose-400 to-pink-500";
}

export function FreestyleReviewHub({
  sessionId,
  initialData = null,
  onComplete,
}: Props) {
  const [step, setStep] = useState<Step>(1);
  const [data, setData] = useState<ReviewApiResponse | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [insightIdx, setInsightIdx] = useState<number>(0);
  const { avatarSrc, spriteName } = useSprite();
  const router = useRouter();
  const [workoutLoading, setWorkoutLoading] = useState(false);
  const [workoutErr, setWorkoutErr] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) return;
    fetch(`/api/freestyle/review/${sessionId}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.review) setData(res);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sessionId, initialData]);

  const playSpriteOutroAudio = async (outro?: SpriteOutro | null) => {
    if (!outro) return;
    const playUrl = (url: string) =>
      new Promise<void>((resolve) => {
        const audio = new Audio(url);
        audio.onended = () => resolve();
        audio.onerror = () => resolve();
        audio.play().catch(() => resolve());
      });

    if (outro.nativeAudioUrl) {
      await playUrl(outro.nativeAudioUrl);
    }
    if (outro.targetAudioUrl) {
      await playUrl(outro.targetAudioUrl);
    }
  };

  const repairCards = useMemo<RepairCardItem[]>(() => {
    if (!data?.review) return [];
    const list: RepairCardItem[] = [];
    const seenOriginals = new Set<string>();

    for (const [idx, m] of (data.review.mistakes || []).entries()) {
      const norm = m.mistake.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      if (norm) seenOriginals.add(norm);
      list.push({
        id: `fix-${idx}`,
        kind: "FIX",
        badge: `${m.category} FIX`,
        severity: m.severity,
        original: m.mistake,
        improved: m.correction,
        explanation: m.explanation,
      });
    }

    for (const [idx, u] of (data.review.vocabUpgrades || []).entries()) {
      const norm = u.original.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      if (norm && seenOriginals.has(norm)) continue;
      list.push({
        id: `upg-${idx}`,
        kind: "UPGRADE",
        badge: "NATIVE UPGRADE",
        original: u.original,
        improved: u.better,
        explanation: u.explanation,
      });
    }

    return list;
  }, [data?.review]);

  const practicePhrases = useMemo<string[]>(() => {
    if (!data?.review) return [];
    const pronMistakes = (data.review.mistakes || [])
      .filter((m) => m.category === "PRONUNCIATION")
      .map((m) => m.correction);
    const otherFixes = (data.review.mistakes || []).map((m) => m.correction);
    const upgrades = (data.review.vocabUpgrades || []).map((u) => u.better);

    const pool = Array.from(
      new Set([...pronMistakes, ...otherFixes, ...upgrades].filter(Boolean)),
    );
    return pool.slice(0, 3);
  }, [data?.review]);

  // Build the "Next-Click" Insight Deck slides so cards don't stack endlessly on mobile
  const insightSlides = useMemo(() => {
    if (!data?.review) return [];
    const slides: Array<{
      id: string;
      shortLabel: string;
      badge: string;
      theme: "rose" | "emerald" | "sky" | "purple";
    }> = [];

    if (data.bookImageChallenge?.imageUrl) {
      slides.push({
        id: "scene",
        shortLabel: "Scene Snapshot",
        badge: "SCENE SNAPSHOT CHALLENGE",
        theme: "purple",
      });
    }
    if (data.review.grammarAnalysis) {
      slides.push({
        id: "pattern",
        shortLabel: "#1 Pattern",
        badge: "#1 PATTERN TO MASTER",
        theme: "rose",
      });
    }
    if (data.review.overallFeedback.bestMoment) {
      slides.push({
        id: "best",
        shortLabel: "Best Line",
        badge: "YOUR BEST LINE OF THE CALL",
        theme: "emerald",
      });
    }
    if (
      data.review.overallFeedback.strengths &&
      data.review.overallFeedback.strengths.length > 0
    ) {
      slides.push({
        id: "wins",
        shortLabel: "What You Nailed",
        badge: "WHAT YOU NAILED",
        theme: "sky",
      });
    }
    return slides;
  }, [data]);

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-6">
        <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white px-10 py-8 shadow-sm">
          <Loader2 className="h-9 w-9 animate-spin text-blue-600" />
          <p className="text-sm font-black tracking-wide text-slate-700 uppercase">
            Loading your AI Review...
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-6">
        <div className="max-w-md space-y-4 rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-base font-extrabold text-slate-700">
            Your AI Review is still baking...
          </p>
          <button
            onClick={onComplete}
            className="rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-3 text-sm font-black text-white shadow-md transition hover:brightness-105"
          >
            Back to All Reviews
          </button>
        </div>
      </div>
    );
  }

  const { session, review, bookImageChallenge } = data;
  const trickyWords = data.trickyWords || [];

  const savedGender = (review.overallFeedback as any)?.voiceGender;
  const inferredGender =
    savedGender ||
    (JSON.stringify(review).toLowerCase().includes("antoine")
      ? "male"
      : "female");
  const tutor = getFreestyleTutor(inferredGender);

  const overallGrade = getAlphaGrade(review.metrics.overallScore);
  const skillCards = [
    { label: "Grammar", score: review.metrics.grammarScore },
    { label: "Vocabulary", score: review.metrics.vocabScore },
    { label: "Pronunciation", score: review.metrics.pronunciationScore },
    { label: "Fluency", score: review.metrics.fluencyScore },
  ];

  const safeInsightIdx =
    insightSlides.length > 0
      ? Math.min(insightIdx, insightSlides.length - 1)
      : 0;
  const activeSlide = insightSlides[safeInsightIdx] || null;

  const triggerCelebration = () => {
    setStep("celebration");
    void markReviewCompleted(sessionId);
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#6366F1", "#10B981", "#F59E0B", "#EC4899"],
    });
    if (review.spriteOutro) {
      void playSpriteOutroAudio(review.spriteOutro);
    }
  };

  const handleStartWorkoutFromCelebration = async () => {
    setWorkoutErr(null);
    setWorkoutLoading(true);
    await markReviewCompleted(sessionId);
    const res = await invokeTutorExercise({ sessionId });
    setWorkoutLoading(false);
    if (!res.ok) {
      setWorkoutErr(res.error);
      return;
    }
    router.push(`/conversation/exercise/${res.exerciseId}`);
  };

  return (
    <WordAudioProvider targetLang={session.targetLanguage || "fr-FR"}>
      <div className="flex min-h-screen flex-col bg-slate-100 font-sans text-slate-900 selection:bg-indigo-100">
        {/* ===================================================================
            1. COMPACT GLOBAL APP HEADER BANNER (Top badges hidden on mobile!)
            =================================================================== */}
        <header className="relative shrink-0 overflow-hidden animate-bg pt-3.5 pb-11 text-white shadow-lg sm:pt-5 sm:pb-14">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/25 via-slate-950/15 to-slate-950/35 backdrop-blur-[2px]" />
          <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[850px] -translate-x-1/2 rounded-full bg-white/10 blur-3xl" />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-3.5">
              <Link
                href="/conversation/review"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/40 px-3.5 py-1 text-xs font-black text-white shadow-sm backdrop-blur-md transition hover:bg-slate-950/60 sm:px-4 sm:py-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-cyan-300" />
                <span>All Reviews</span>
              </Link>

              {/* Hidden on mobile per instruction to save vertical space */}
              <div className="hidden items-center gap-2 sm:flex">
                <span className="rounded-full border border-white/20 bg-slate-950/40 px-3.5 py-1.5 text-xs font-extrabold text-sky-200 backdrop-blur-md">
                  {session.mode} • {session.level} •{" "}
                  {Math.max(1, Math.round(session.duration / 60))}m
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-black backdrop-blur-md ${overallGrade.headerPill}`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  <span>Grade: {overallGrade.letter}</span>
                </span>
              </div>
            </div>

            <div className="max-w-3xl">
              <h1 className="text-xl font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(15,23,42,0.22)] sm:text-3xl">
                <span>Conversation: </span>
                <span className="font-extrabold italic text-sky-200">
                  {session.topic || "Live Practice"}
                </span>
              </h1>
              <p className="mt-0.5 text-xs font-medium text-white/90 sm:mt-1 sm:text-sm">
                {step === 1
                  ? "Step 1: Review your scorecard and tap through your key call insights."
                  : step === 2
                    ? "Step 2: Inspect all your fixes and tap individual words to hear their MP3."
                    : step === 3
                      ? "Step 3: Tap words to hear their MP3 and speak your upgraded phrases back."
                      : "Review complete — ready for your next challenge!"}
              </p>
            </div>
          </div>
        </header>

        {/* ===================================================================
            2. MAIN STEPPER CONTAINER OVERLAPPING HEADER
            =================================================================== */}
        <main className="relative z-20 mx-auto -mt-7 w-full max-w-7xl flex-1 px-3.5 pb-8 sm:-mt-8 sm:px-6 lg:px-8">
          {/* Always-Visible 3D Stepper Bar */}
          <div className="mb-3.5 flex flex-wrap items-center gap-2.5 rounded-2xl border-2 border-b-[5px] border-slate-200 border-b-slate-300 bg-white px-4 py-2.5 shadow-sm sm:mb-5 sm:gap-3 sm:rounded-3xl sm:px-6 sm:py-3">
            {STEPS.map((s, idx) => {
              const isCurrent = step === s.id;
              const isDone =
                step === "celebration" ||
                (typeof step === "number" && step > s.id);
              const Icon = s.icon;
              return (
                <Fragment key={s.id}>
                  <button
                    type="button"
                    onClick={() => setStep(s.id)}
                    className="flex items-center gap-2 text-left transition hover:opacity-85"
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-b-[3px] text-xs font-black transition-all sm:h-8 sm:w-8 ${
                        isDone
                          ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                          : isCurrent
                            ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-xs"
                            : "border-slate-300 bg-slate-100 text-slate-400"
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                      ) : (
                        s.id
                      )}
                    </span>
                    <span
                      className={`flex items-center gap-1.5 text-xs font-black tracking-wider uppercase ${
                        isCurrent || isDone
                          ? "text-slate-900"
                          : "text-slate-400"
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          isCurrent ? "text-blue-600" : "text-slate-400"
                        }`}
                      />
                      <span className="hidden sm:inline">{s.label}</span>
                    </span>
                  </button>

                  {idx < STEPS.length - 1 && (
                    <div
                      className={`h-1 flex-1 rounded-full ${
                        step === "celebration" ||
                        (typeof step === "number" && step > s.id)
                          ? "bg-gradient-to-r from-emerald-400 to-sky-500"
                          : "bg-slate-100"
                      }`}
                    />
                  )}
                </Fragment>
              );
            })}
          </div>

          {/* =================================================================
              STEP 1: BRIGHT SCORECARD (2x2 SKILLS) + NEXT-CLICK INSIGHTS DECK
              ================================================================= */}
          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12 animate-in fade-in duration-300">
              {/* Left 6 Cols: Bright 3D Report Card + Tutor + 2x2 Skill Button Cards */}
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
                        {repairCards.length} Repairs • {practicePhrases.length}{" "}
                        Drills
                      </span>
                    </div>

                    {/* Side-by-side 3D Grade Shield + Summary (Zero empty dead space) */}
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

                  {/* 2x2 Tactile Button-Style Skill Cards (Replaces the 4 tall rows!) */}
                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                    {skillCards.map((row) => {
                      const g = getAlphaGrade(row.score);
                      const pct =
                        row.score !== null ? Math.min(100, row.score) : 0;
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

              {/* Right 6 Cols: Interactive "Next-Click" Highlights Deck + Immediate Step 2 CTA */}
              <div className="flex flex-col justify-between gap-3.5 sm:gap-4 lg:col-span-6">
                {activeSlide && (
                  <div className="flex flex-1 flex-col justify-between overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/95 border-b-slate-300 bg-white p-4 shadow-lg sm:rounded-[2rem] sm:p-6">
                    {/* Deck Header: Clickable Topic Tabs + Slide Counter */}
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

                    {/* Active Insight Slide Body */}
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
                                    &ldquo;{bookImageChallenge.userDescription}
                                    &rdquo;
                                  </p>
                                </div>
                              )}

                              {bookImageChallenge.pageTextTarget && (
                                <div>
                                  <span className="block text-[10px] font-bold text-purple-600 uppercase">
                                    Story Page Reference:
                                  </span>
                                  <p className="text-xs font-extrabold text-purple-950">
                                    &ldquo;{bookImageChallenge.pageTextTarget}
                                    &rdquo;
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                      {activeSlide.id === "pattern" &&
                        review.grammarAnalysis && (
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
                              &ldquo;{review.overallFeedback.bestMoment.quote}
                              &rdquo;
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

                    {/* Deck Footer: Next / Prev Insight Click Controls */}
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
                            setInsightIdx(
                              (prev) => (prev + 1) % insightSlides.length,
                            )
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

                {/* Primary Step 2 CTA (Always immediately reachable without scrolling 3 screens!) */}
                <button
                  type="button"
                  onClick={() => setStep(repairCards.length > 0 ? 2 : 3)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-3.5 text-left text-white shadow-xl shadow-blue-500/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:rounded-3xl sm:px-6 sm:py-4"
                >
                  <div>
                    <span className="block text-sm font-black sm:text-base">
                      {repairCards.length > 0
                        ? `Step 2: Fix & Upgrade Deck (${repairCards.length} Cards)`
                        : "Step 3: Speaking Drills"}
                    </span>
                    <span className="block text-[11px] font-bold text-sky-100">
                      Inspect your fixes &amp; tap any word to hear its S3 MP3
                    </span>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/20 sm:h-10 sm:w-10">
                    <ArrowRight className="h-5 w-5" />
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* =================================================================
              STEP 2: FULL-WIDTH MASTER-DETAIL FIX & UPGRADE DECK
              ================================================================= */}
          {step === 2 && (
            <div className="w-full">
              <FreestyleGrammarReview
                cards={repairCards}
                targetLanguage={session.targetLanguage}
                onBack={() => setStep(1)}
                onComplete={() => setStep(3)}
              />
            </div>
          )}

          {/* =================================================================
              STEP 3: FULL-WIDTH SPEAKING DRILL QUEUE + 3D STAGE
              ================================================================= */}
          {step === 3 && (
            <div className="w-full">
              <FreestylePronunciationReview
                phrases={practicePhrases}
                repairCards={repairCards}
                trickyWords={trickyWords}
                targetLanguage={session.targetLanguage}
                onBack={() => setStep(repairCards.length > 0 ? 2 : 1)}
                onComplete={triggerCelebration}
              />
            </div>
          )}

          {/* =================================================================
              FINALE: CELEBRATION + VOX / VIVI PERSONALIZED OUTRO
              ================================================================= */}
          {step === "celebration" && (
            <div className="mx-auto max-w-2xl space-y-6 rounded-3xl border-2 border-b-[6px] border-emerald-200 bg-white p-6 text-center shadow-xl animate-in zoom-in-95 duration-300 sm:p-8">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-4xl text-white shadow-lg">
                🏆
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-900 sm:text-3xl">
                  Review Complete!
                </h2>
                <p className="mt-1.5 text-xs font-semibold text-slate-500 sm:text-sm">
                  Your fixes and native upgrades are saved in your Word Matrix,
                  and your 3-Min AI Workout is now unlocked!
                </p>
              </div>

              {review.spriteOutro && (
                <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-4 text-left sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={tutor.avatars.happy}
                        alt={tutor.name}
                        className="h-10 w-10 rounded-xl border border-sky-300 object-cover object-top"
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

                    {(review.spriteOutro.nativeAudioUrl ||
                      review.spriteOutro.targetAudioUrl) && (
                      <button
                        type="button"
                        onClick={() =>
                          void playSpriteOutroAudio(review.spriteOutro)
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-[11px] font-black text-blue-600 shadow-2xs hover:bg-sky-50"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Replay Voice</span>
                      </button>
                    )}
                  </div>

                  <p className="mt-3 text-sm font-bold text-slate-800">
                    &ldquo;{review.spriteOutro.nativeLine}&rdquo;
                  </p>
                  <p className="mt-1.5 text-xs font-black text-indigo-700">
                    &ldquo;{review.spriteOutro.targetLine}&rdquo;
                  </p>
                </div>
              )}

              {/* Unlocked Primary Next Step: 3-Min AI Workout */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={workoutLoading}
                  onClick={handleStartWorkoutFromCelebration}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-4 text-sm font-black text-white shadow-xl shadow-blue-500/25 transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:opacity-60"
                >
                  {workoutLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Dumbbell className="h-4 w-4 text-amber-300" />
                  )}
                  <span>
                    {workoutLoading
                      ? "Preparing 3-Min AI Workout..."
                      : "Start 3-Min AI Workout from This Convo"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                {workoutErr && (
                  <p className="text-xs font-bold text-rose-600">
                    {workoutErr}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-slate-200 bg-white px-4 py-3.5 text-xs font-black text-slate-600 transition hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Scorecard</span>
                </button>

                <Link
                  href="/learning-hub"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-purple-950 bg-gradient-to-b from-violet-500 via-purple-600 to-fuchsia-600 px-5 py-3.5 text-xs font-black text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-110 sm:text-sm"
                >
                  <Swords className="h-4 w-4" />
                  <span>Challenge Boss</span>
                </Link>

                <button
                  onClick={onComplete}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-slate-50 px-5 py-3.5 text-xs font-black text-slate-800 transition hover:bg-white sm:text-sm"
                >
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  <span>All Reviews</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </WordAudioProvider>
  );
}