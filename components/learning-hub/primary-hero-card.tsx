"use client";

import type { LearningPath } from "@/app/actions/get-learning-path";
import type { HeroLesson } from "./cards/hero-card-shared";
import { WaitingHeroCard } from "./cards/waiting-hero-card";
import { BossHeroCard } from "./cards/boss-hero-card";
import { VocabBridgeHeroCard } from "./cards/vocab-bridge-hero-card";
import { VerbSheetHeroCard } from "./cards/verb-sheet-hero-card";
import { NextSpoonHeroCard } from "./cards/next-spoon-hero-card";
import { FinalStandardHeroCard } from "./cards/final-standard-hero-card";
import { FinalHardHeroCard } from "./cards/final-hard-hero-card";

type PrimaryHeroCardProps = {
  path: LearningPath | null;
  vocabDue?: HeroLesson;
  sheetDue?: HeroLesson;
  nextLesson?: HeroLesson;
  bossDue?: HeroLesson;
  waitingOnSpoon?: boolean;
  waitingOnVocab: boolean;
  waitingOnBoss?: boolean;
  getLessonHref: (id: string) => string;
  getBossHref?: (bossId: string, lessonId: string) => string;
  displayTitles?: Map<string, string>;
  isHardView?: boolean;
  hardModeUnlocked?: boolean;
  finalStandardImageUrl?: string | null;
  finalHardImageUrl?: string | null;
  onSwitchTrack?: (track: "STANDARD" | "HARD") => void;
};

export function PrimaryHeroCard({
  path,
  vocabDue,
  sheetDue,
  nextLesson,
  bossDue,
  waitingOnSpoon = false,
  waitingOnVocab,
  waitingOnBoss = false,
  getLessonHref,
  getBossHref,
  displayTitles,
  isHardView = false,
  hardModeUnlocked = false,
  finalStandardImageUrl = null,
  finalHardImageUrl = null,
  onSwitchTrack,
}: PrimaryHeroCardProps) {
  if (!path) {
    return (
      <div className="rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <span className="text-xs font-black tracking-wider text-slate-400 uppercase">
          Getting Started
        </span>
        <h3 className="mt-2 text-xl sm:text-2xl font-black text-slate-900">
          Welcome to your curriculum
        </h3>
        <p className="mt-1 text-sm font-medium text-slate-500">
          Hold tight while your initial learning path is being prepared.
        </p>
      </div>
    );
  }

  // 1. Waiting on generation
  if (waitingOnSpoon || waitingOnVocab || waitingOnBoss) {
    return (
      <WaitingHeroCard
        waitingOnSpoon={waitingOnSpoon}
        waitingOnVocab={waitingOnVocab}
        waitingOnBoss={waitingOnBoss}
        nextLesson={nextLesson}
        vocabDue={vocabDue}
        bossDue={bossDue}
        displayTitles={displayTitles}
        isHardView={isHardView}
      />
    );
  }

  // 2. Boss stage ready
  if (bossDue?.bossStage) {
    return (
      <BossHeroCard
        bossDue={bossDue}
        isHardView={isHardView}
        getBossHref={getBossHref}
      />
    );
  }

  // 3. Vocab bridge ready
  if (vocabDue?.bridge) {
    return (
      <VocabBridgeHeroCard
        vocabDue={vocabDue}
        isHardView={isHardView}
        displayTitles={displayTitles}
      />
    );
  }

  // 3.5. Verb sheet ready
  if (sheetDue?.sheetTouch) {
    return <VerbSheetHeroCard sheetDue={sheetDue} />;
  }

  // 4. Next spoon ready
  if (nextLesson) {
    return (
      <NextSpoonHeroCard
        nextLesson={nextLesson}
        isHardView={isHardView}
        getLessonHref={getLessonHref}
        displayTitles={displayTitles}
      />
    );
  }

  // 5. End-of-track states
  const trackLessons = Array.isArray((path as any)?.lessons)
    ? ((path as any).lessons as HeroLesson[])
    : [];
  const completedCount = trackLessons.filter((l) =>
    Boolean(l.completedAt),
  ).length;
  const finalGraduationId: string | null =
    (path as any)?.finalGraduationId ?? null;

  if (isHardView) {
    return (
      <FinalHardHeroCard
        finalGraduationId={finalGraduationId}
        imageUrl={finalHardImageUrl}
        onSwitchTrack={onSwitchTrack}
      />
    );
  }

  return (
    <FinalStandardHeroCard
      hardModeUnlocked={hardModeUnlocked}
      completedCount={completedCount}
      finalGraduationId={finalGraduationId}
      imageUrl={finalStandardImageUrl}
      onSwitchTrack={onSwitchTrack}
    />
  );
}