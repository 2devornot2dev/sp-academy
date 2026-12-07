// components/freestyle/review/freestyle-review-hub.tsx
"use client";

import { Fragment, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  Trophy,
  ArrowLeft,
  Loader2,
  Check,
  BarChart3,
  Wrench,
  Mic,
} from "lucide-react";
import {
  FreestyleGrammarReview,
  type RepairCardItem,
} from "./freestyle-grammar-review";
import { FreestylePronunciationReview } from "./freestyle-pronunciation-review";
import { WordAudioProvider } from "@/context/word-audio-context";
import { getAlphaGrade, type TrickyWordItem } from "@/lib/freestyle/grades";
import { getFreestyleTutor } from "@/lib/freestyle/tutors";
import { ReviewData, SessionData, SpriteOutro } from "./review-types";
import { markReviewCompleted } from "@/app/actions/tutor-exercise-actions";
import type { BookImageReviewSummary } from "@/app/actions/get-user-reviews";
import {
  ReviewStepOneScorecard,
  ReviewCelebrationStage,
} from "./review-scorecard-and-finale";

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

export function FreestyleReviewHub({
  sessionId,
  initialData = null,
  onComplete,
}: Props) {
  const [step, setStep] = useState<Step>(1);
  const [data, setData] = useState<ReviewApiResponse | null>(initialData);
  const [loading, setLoading] = useState(!initialData);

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

  return (
    <WordAudioProvider targetLang={session.targetLanguage || "fr-FR"}>
      <div className="flex min-h-screen flex-col bg-slate-100 font-sans text-slate-900 selection:bg-indigo-100">
        {/* 1. COMPACT HEADER BANNER */}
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

        {/* 2. MAIN STEPPER CONTAINER */}
        <main className="relative z-20 mx-auto -mt-7 w-full max-w-7xl flex-1 px-3.5 pb-8 sm:-mt-8 sm:px-6 lg:px-8">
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

          {step === 1 && (
            <ReviewStepOneScorecard
              review={review}
              bookImageChallenge={bookImageChallenge}
              repairCardsCount={repairCards.length}
              practicePhrasesCount={practicePhrases.length}
              tutor={tutor}
              onNextStep={() => setStep(repairCards.length > 0 ? 2 : 3)}
            />
          )}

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

          {step === "celebration" && (
            <ReviewCelebrationStage
              spriteOutro={review.spriteOutro}
              tutor={tutor}
              onReplayAudio={(outro) => void playSpriteOutroAudio(outro)}
              onContinueToAllReviews={onComplete}
            />
          )}
        </main>
      </div>
    </WordAudioProvider>
  );
}