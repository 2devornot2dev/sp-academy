// components/learning-hub/primary-hero-card.tsx
"use client";

import Link from "next/link";
import {
  ArrowRight,
  Headphones,
  Loader2,
  Mic,
  Quote,
  Swords,
  Zap,
  Sparkles,
  Clock,
  Crown,
  Lock,
  Flame,
  Shield,
  Trophy,
  Scroll,
} from "lucide-react";
import type {
  LearningPath,
  LearningTrack,
} from "@/app/actions/get-learning-path";
import { vocabWordCount } from "@/lib/utils";

type Lesson = LearningTrack["lessons"][number];

const IMAGE_PANEL_MASK =
  "md:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)]";

const BOSS_THEME = {
  cardBg:
    "border-purple-950/40 bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700 shadow-[0_12px_30px_rgba(147,51,234,0.32),inset_0_2px_0_rgba(255,255,255,0.3)]",
  scrim: "from-purple-950/90 via-purple-950/70 to-fuchsia-900/30",
  glow: "radial-gradient(circle at 85% 20%, rgba(232, 121, 249, 0.35), transparent 60%)",
  badge: "border-white/30 bg-white/15 text-white",
  icon: "text-amber-300",
  accentText: "text-fuchsia-200",
  avatarBorder: "border-white/80 border-b-4 shadow-purple-900/40",
} as const;

const HERO_BUTTON =
  "inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 bg-white px-6 py-3 sm:px-8 sm:py-3.5 text-sm font-black shadow-xl transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 dark:bg-zinc-950/90 dark:ring-1 dark:ring-white/15 dark:hover:bg-zinc-950";

const HERO_BUTTON_THEME = {
  spoon:
    "border-blue-900 text-blue-700 shadow-blue-950/25 hover:bg-sky-50 dark:border-sky-500/50 dark:text-sky-300 dark:shadow-black/40",
  hard:
    "border-rose-950 text-rose-700 shadow-rose-950/30 hover:bg-rose-50 dark:border-rose-500/60 dark:text-rose-300 dark:shadow-black/40",
  bridge:
    "border-orange-900 text-orange-700 shadow-orange-950/25 hover:bg-orange-50 dark:border-orange-500/70 dark:text-orange-400 dark:shadow-black/40 dark:hover:bg-zinc-950",
  sheet:
    "border-emerald-900 text-teal-700 shadow-emerald-950/25 hover:bg-emerald-50 dark:border-emerald-400/60 dark:text-emerald-300 dark:shadow-black/40",
  boss:
    "border-purple-950 text-purple-700 shadow-purple-950/30 hover:bg-violet-50 dark:border-fuchsia-400/60 dark:text-fuchsia-200 dark:shadow-black/40",
} as const;

function getStepRoman(orderIndex: number, isHardView: boolean) {
  const step = ((Math.max(1, orderIndex) - 1) % 3) + 1;
  if (isHardView) {
    return step === 1 ? "IV" : step === 2 ? "V" : "VI";
  }
  return step === 1 ? "I" : step === 2 ? "II" : "III";
}

type PrimaryHeroCardProps = {
  path: LearningPath | null;
  vocabDue?: Lesson;
  sheetDue?: Lesson;
  nextLesson?: Lesson;
  bossDue?: Lesson;
  waitingOnSpoon?: boolean;
  waitingOnVocab: boolean;
  waitingOnBoss?: boolean;
  getLessonHref: (id: string) => string;
  getBossHref?: (bossId: string, lessonId: string) => string;
  displayTitles?: Map<string, string>;
  isHardView?: boolean;
  hardModeUnlocked?: boolean;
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

  // =========================================================================
  // 1. WAITING ON GENERATION
  // =========================================================================
  if (waitingOnSpoon || waitingOnVocab || waitingOnBoss) {
    const spoonNum =
      nextLesson?.orderIndex ??
      vocabDue?.orderIndex ??
      bossDue?.orderIndex ??
      1;
    const stepRoman = getStepRoman(spoonNum, isHardView);

    const spoonPrefix = isHardView ? "Hard Spoon" : "Spoon";
    const bridgePrefix = isHardView ? "Hard Vocab Bridge" : "Vocab Bridge";
    const bossPrefix = isHardView ? "Hard Boss Arena" : "Boss Arena";

    const waitingSpoonTitle = nextLesson
      ? displayTitles?.get(nextLesson.id) ||
        nextLesson.title ||
        `${spoonPrefix} ${stepRoman}`
      : `${spoonPrefix} ${stepRoman}`;

    const waitingGradient = waitingOnBoss
      ? "border-purple-950/40 bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700 shadow-[0_12px_30px_rgba(147,51,234,0.3),inset_0_2px_0_rgba(255,255,255,0.3)]"
      : waitingOnVocab
        ? "border-orange-950/40 bg-gradient-to-br from-amber-600 via-orange-600 to-amber-700 shadow-[0_12px_30px_rgba(234,88,12,0.3),inset_0_2px_0_rgba(255,255,255,0.3)]"
        : isHardView
          ? "border-rose-950/50 bg-gradient-to-br from-rose-600 via-red-700 to-slate-900 shadow-[0_12px_30px_rgba(225,29,72,0.32),inset_0_2px_0_rgba(255,255,255,0.25)]"
          : "border-blue-950/40 bg-gradient-to-br from-sky-500 via-blue-600 to-blue-700 shadow-[0_12px_30px_rgba(37,99,235,0.28),inset_0_2px_0_rgba(255,255,255,0.3)]";

    return (
      <div
        className={`relative overflow-hidden rounded-3xl border-b-[6px] p-5 text-white sm:p-8 ${waitingGradient}`}
      >
        <div className="pointer-events-none absolute -top-16 -left-10 h-52 w-52 rounded-full bg-white/20 blur-3xl animate-pulse" />
        <div
          className="pointer-events-none absolute -bottom-16 right-4 h-56 w-56 rounded-full bg-white/15 blur-3xl animate-pulse"
          style={{ animationDelay: "0.8s" }}
        />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-black tracking-wide text-white uppercase backdrop-blur-md">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-200" />
            {waitingOnSpoon
              ? `Crafting ${waitingSpoonTitle}`
              : waitingOnBoss
                ? `Building ${bossPrefix}`
                : `Building ${bridgePrefix} ${stepRoman}`}
          </div>

          <h3 className="mt-4 text-xl font-black tracking-tight text-white drop-shadow-xs sm:text-3xl">
            {waitingOnSpoon
              ? `Personalizing ${waitingSpoonTitle} for you...`
              : waitingOnBoss
                ? `Designing Your ${bossPrefix} Scenario...`
                : `Synthesizing Your ${bridgePrefix}...`}
          </h3>

          <p className="mt-2 max-w-xl text-xs sm:text-sm font-medium leading-relaxed text-white/90">
            {waitingOnSpoon
              ? "Our language engine is generating your custom audio, speaking drills, and visual scene. This takes about 20–30 seconds."
              : "Preparing your interactive checkpoint. Ready in just a moment..."}
          </p>

          <div className="mt-5 sm:mt-6 flex items-center gap-3 border-t border-white/20 pt-4 sm:pt-5">
            <div className="h-2.5 w-40 sm:w-48 overflow-hidden rounded-full bg-white/20 p-0.5">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-amber-200 to-white" />
            </div>
            <span className="text-xs font-extrabold text-amber-100">
              Auto-updating when ready...
            </span>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. BOSS STAGE READY (Purple Gradient)
  // =========================================================================
  if (bossDue?.bossStage) {
    const bossStage = bossDue.bossStage;
    const isFreestyleUnlocked = (bossStage as any).freestyleUnlocked ?? true;
    const scenario = bossStage.scenarioData;
    const boss = scenario?.boss;

    const coverUrl =
      bossStage.coverUrl || boss?.coverUrl || bossDue.imageUrl || null;
    const avatarUrl = bossStage.avatarUrl || boss?.avatar?.default || null;

    const bossName =
      boss?.name ||
      scenario?.title ||
      `${isHardView ? "Hard Mode " : ""}Milestone Boss: AI Conversation Checkpoint`;

    const bossPersona =
      boss?.persona ||
      scenario?.description ||
      `Put ${isHardView ? "Hard Spoons IV–VI" : "Spoons I–III"} to the test to unlock the next milestone.`;

    const bossHref = getBossHref
      ? getBossHref(bossStage.id, bossDue.id)
      : `/foundation/boss/${bossStage.id}`;

    const totalEx = scenario?.rules?.totalExercises ?? 10;

    return (
      <div
        className={`group relative overflow-hidden rounded-3xl border-b-[6px] text-white transition-colors duration-700 ${BOSS_THEME.cardBg}`}
      >
        {coverUrl && (
          <img
            src={coverUrl}
            alt={bossName}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
              isFreestyleUnlocked ? "opacity-45" : "opacity-25 grayscale-[40%]"
            }`}
          />
        )}

        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-r transition-all duration-700 ${BOSS_THEME.scrim}`}
        />
        <div
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{ background: BOSS_THEME.glow }}
        />

        {!isFreestyleUnlocked && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-16 right-4 z-20 -rotate-12 select-none sm:top-10 sm:right-8"
          >
            <div className="flex items-center gap-2 rounded-2xl border-4 border-rose-400 bg-slate-950/75 px-4 py-1.5 shadow-[0_0_25px_rgba(244,63,94,0.35)] backdrop-blur-xs sm:px-6 sm:py-2">
              <Lock
                className="h-4 w-4 sm:h-6 sm:w-6 text-rose-400"
                strokeWidth={3}
              />
              <span className="text-base sm:text-2xl font-black tracking-[0.22em] text-rose-400 uppercase">
                LOCKED
              </span>
            </div>
          </div>
        )}

        <div className="relative z-10 p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide uppercase backdrop-blur-md ${BOSS_THEME.badge}`}
            >
              <Crown className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              {isHardView ? "🔥 Hard " : ""}Milestone Boss Stage
            </span>

            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-extrabold text-white backdrop-blur-md">
              <span>🎯 {isHardView ? "Spoons IV–VI" : "Spoons I–III"}</span>
              {scenario?.rules?.passingScore && (
                <>
                  <span className="text-white/40">•</span>
                  <span className={BOSS_THEME.accentText}>
                    Pass: {scenario.rules.passingScore}/{totalEx}
                  </span>
                </>
              )}
            </span>
          </div>

          <div className="mt-5 sm:mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
            {avatarUrl && (
              <div className="relative w-fit shrink-0">
                <div
                  className={`relative h-20 w-20 sm:h-28 sm:w-28 overflow-hidden rounded-2xl border-2 bg-slate-900 shadow-lg ${BOSS_THEME.avatarBorder}`}
                >
                  <img
                    src={avatarUrl}
                    alt={bossName}
                    className={`h-full w-full object-cover ${
                      !isFreestyleUnlocked ? "opacity-45 grayscale" : ""
                    }`}
                  />
                  {!isFreestyleUnlocked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45">
                      <Lock className="h-7 w-7 sm:h-8 sm:w-8 text-rose-400 drop-shadow" />
                    </div>
                  )}
                </div>
                <span
                  className={`absolute -right-1.5 -bottom-1.5 rounded-full border-b-2 px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase shadow ${
                    isFreestyleUnlocked
                      ? "border-emerald-700 bg-emerald-400 text-slate-950"
                      : "border-rose-900 bg-rose-500 text-white"
                  }`}
                >
                  {isFreestyleUnlocked ? "Boss" : "Locked"}
                </span>
              </div>
            )}

            <div className="space-y-1">
              <span
                className={`text-[11px] sm:text-xs font-black tracking-wider uppercase ${BOSS_THEME.accentText}`}
              >
                {isHardView ? "Hard Mode Challenger" : "Milestone Challenger"}
              </span>
              <h2 className="text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-3xl">
                {bossName}
              </h2>
              <p className="line-clamp-2 max-w-2xl text-xs sm:text-sm font-medium leading-relaxed text-white/90">
                {bossPersona}
              </p>
            </div>
          </div>

          {boss?.introMessage && (
            <div className="mt-4 sm:mt-5 rounded-2xl border border-white/20 bg-white/10 p-3.5 sm:p-4 backdrop-blur-md">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <Quote
                  className={`mt-0.5 h-4 w-4 shrink-0 rotate-180 ${BOSS_THEME.icon}`}
                />
                <p className="text-xs font-medium leading-relaxed text-white italic sm:text-sm">
                  &ldquo;{boss.introMessage}&rdquo;
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-between gap-3.5 sm:gap-4 border-t border-white/20 pt-4 sm:pt-5">
            {isFreestyleUnlocked ? (
              <>
                <div className="flex items-center gap-2 text-xs font-bold text-white/90">
                  <Swords className={`h-4 w-4 ${BOSS_THEME.icon}`} />
                  <span>Live AI Checkpoint • {totalEx} Challenges</span>
                </div>

                <Link
                  href={bossHref}
                  className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.boss}`}
                >
                  <span>Challenge {bossName.split(",")[0]}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                  <Lock className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>
                    Complete 1 Live 3-Min AI Conversation to Unlock Boss
                  </span>
                </div>

                <Link
                  href="/conversation"
                  className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.boss}`}
                >
                  <Mic className="h-4 w-4 shrink-0" />
                  <span>Unlock Boss: Start 3-Min AI Chat</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. VOCAB BRIDGE READY (Amber / Orange Gradient)
  // =========================================================================
  if (vocabDue?.bridge) {
    const stepRoman = getStepRoman(vocabDue.orderIndex, isHardView);
    const nextStepRoman = getStepRoman(vocabDue.orderIndex + 1, isHardView);
    const isMilestoneLesson = vocabDue.orderIndex % 3 === 0;
    const unlockTargetText = vocabDue.sheetTouch
      ? `Verb Sheet: ${vocabDue.sheetTouch.verb} (Part ${vocabDue.sheetTouch.touch})`
      : isMilestoneLesson
        ? `${isHardView ? "Hard " : ""}Milestone Boss`
        : `${isHardView ? "Hard " : ""}Spoon ${nextStepRoman}`;

    const words =
      (vocabDue.bridge.vocabMoment as Array<{
        word: string;
        gloss?: string;
      }>) ?? [];

    const bridgeTitle =
      displayTitles?.get(vocabDue.id) ||
      vocabDue.title ||
      `${isHardView ? "Hard " : ""}Spoon ${stepRoman}`;

    return (
      <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-orange-950/40 bg-gradient-to-b from-orange-600 via-orange-600 to-amber-700 text-white shadow-[0_12px_30px_rgba(234,88,12,0.32),inset_0_2px_0_rgba(255,255,255,0.35)] md:bg-gradient-to-br md:from-amber-600 md:via-orange-600 md:to-amber-700">
        <div className="pointer-events-none absolute -top-16 -left-10 hidden h-52 w-52 rounded-full bg-yellow-300/30 blur-3xl md:block" />
        <div className="pointer-events-none absolute -bottom-16 left-20 hidden h-48 w-48 rounded-full bg-amber-300/25 blur-3xl md:block" />

        {/* Mobile clean top banner */}
        {vocabDue.imageUrl && (
          <div className="relative h-44 w-full overflow-hidden md:hidden">
            <img
              src={vocabDue.imageUrl}
              alt={vocabDue.title ?? "Vocab Image"}
              className="h-full w-full object-cover object-[50%_38%]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-orange-600 via-orange-600/40 to-transparent" />
            <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-amber-950/60 px-2.5 py-1 text-[10px] font-black tracking-wide text-amber-100 uppercase backdrop-blur-md">
                <Zap className="h-3 w-3 fill-amber-200 text-amber-200" />
                {isHardView ? "🔥 Hard " : ""}Vocab Bridge {stepRoman}
              </span>
            </div>
          </div>
        )}

        {/* Desktop right-side masked artwork */}
        {vocabDue.imageUrl && (
          <div
            className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[62%] overflow-hidden md:block ${IMAGE_PANEL_MASK}`}
          >
            <img
              src={vocabDue.imageUrl}
              alt={vocabDue.title ?? "Vocab Image"}
              className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-amber-700/35 via-orange-700/15 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-amber-950/50 via-transparent to-transparent" />
          </div>
        )}

        <div
          className={`relative z-10 flex flex-col justify-between p-4 sm:p-9 ${
            vocabDue.imageUrl ? "pt-1 md:pt-9" : ""
          }`}
        >
          <div className="max-w-xl">
            <div
              className={`${
                vocabDue.imageUrl ? "hidden md:flex" : "flex"
              } flex-wrap items-center gap-2`}
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-amber-950/30 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-amber-100 uppercase backdrop-blur-md">
                <Zap className="h-3.5 w-3.5 fill-amber-200 text-amber-200" />
                {isHardView ? "🔥 Hard " : ""}Vocab Bridge {stepRoman} Ready
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-white backdrop-blur-md">
                🔓 Unlocks {unlockTargetText}
              </span>
            </div>

            <h2
              className={`${
                vocabDue.imageUrl ? "mt-1 md:mt-5" : "mt-4 sm:mt-5"
              } text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl`}
            >
              Review: {bridgeTitle}
            </h2>

            <p className="mt-1.5 max-w-lg text-xs sm:mt-2 sm:text-base font-medium leading-relaxed text-amber-50">
              Lock in the {vocabWordCount(vocabDue.bridge.vocabMoment)} core
              scene expressions from {isHardView ? "Hard " : ""}Spoon{" "}
              {stepRoman} to unlock{" "}
              <span className="font-black text-amber-200">
                {unlockTargetText}
              </span>
              .
            </p>

            {words.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
                {words.slice(0, 5).map((w, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-amber-950/25 px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-black text-white backdrop-blur-md"
                  >
                    <Zap className="h-3 w-3 fill-amber-300 text-amber-300" />
                    <span className="text-amber-200">{w.word}</span>
                    {w.gloss && (
                      <span className="font-semibold text-white/85">
                        • {w.gloss}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 sm:mt-7 flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-white/25 pt-3.5 sm:pt-5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-50">
              <Zap className="h-4 w-4 text-amber-200" />
              <span>~3 Min Interactive Recall &amp; Pronunciation</span>
            </div>

            <Link
              href={`/foundation/vocab/${vocabDue.bridge.id}`}
              className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.bridge}`}
            >
              <span>
                Start {isHardView ? "Hard " : ""}Bridge {stepRoman}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3.5. VERB SHEET READY (Emerald / Teal Green Gradient)
  // =========================================================================
  if (sheetDue?.sheetTouch) {
    const st = sheetDue.sheetTouch;
    const isFinalTouch = st.touch === 3;

    const capVerb = st.verb
      ? st.verb.trim().charAt(0).toUpperCase() + st.verb.trim().slice(1)
      : "Verb";

    const partTitle =
      st.touch === 1
        ? `${capVerb} — Singulars`
        : st.touch === 2
          ? `${capVerb} — Plurals`
          : `${capVerb} — Full Review`;

    const ctaLabel = isFinalTouch
      ? `Final Review: ${capVerb}`
      : `Practice: ${capVerb}`;

    const partDesc =
      st.touch === 1
        ? "Practice the 3 singular forms (Je, Tu, Il/Elle) with quick visual blanks."
        : st.touch === 2
          ? "Practice the 3 plural forms (Nous, Vous, Ils/Elles) with quick visual blanks."
          : "Put all 6 forms together on the AI Whiteboard and verify your paper sheet.";

    return (
      <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-emerald-950/40 bg-gradient-to-b from-teal-600 via-teal-600 to-emerald-700 text-white shadow-[0_12px_30px_rgba(16,185,129,0.32),inset_0_2px_0_rgba(255,255,255,0.35)] md:bg-gradient-to-br md:from-emerald-500 md:via-teal-600 md:to-teal-700">
        <div className="pointer-events-none absolute -top-16 -left-10 hidden h-52 w-52 rounded-full bg-emerald-300/30 blur-3xl md:block" />
        <div className="pointer-events-none absolute -bottom-16 left-20 hidden h-48 w-48 rounded-full bg-teal-300/25 blur-3xl md:block" />

        {/* Mobile clean top banner — framed for 8:9 split-16:9 artwork so faces stay centered */}
        {st.imageUrl && (
          <div className="relative h-48 w-full overflow-hidden md:hidden">
            <img
              src={st.imageUrl}
              alt={st.verb}
              className="h-full w-full object-cover object-[50%_42%]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-teal-600 via-teal-600/40 to-transparent" />
            <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/60 bg-emerald-950/60 px-2.5 py-1 text-[10px] font-black tracking-wide text-emerald-100 uppercase backdrop-blur-md">
              <Scroll className="h-3 w-3 text-amber-300" />
              Verb Sheet • Part {st.touch} of 3 ({st.tense})
            </span>
          </div>
        )}

        {/* Desktop right-side masked artwork */}
        {st.imageUrl && (
          <div
            className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] overflow-hidden md:block ${IMAGE_PANEL_MASK}`}
          >
            <img
              src={st.imageUrl}
              alt={st.verb}
              className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-teal-800/45 via-teal-800/15 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/60 via-transparent to-transparent" />
          </div>
        )}

        <div
          className={`relative z-10 flex flex-col justify-between p-4 sm:p-9 ${
            st.imageUrl ? "pt-1 md:pt-9" : ""
          }`}
        >
          <div className="max-w-xl">
            <span
              className={`${
                st.imageUrl ? "hidden md:inline-flex" : "inline-flex"
              } items-center gap-1.5 rounded-full border border-emerald-200/60 bg-emerald-950/35 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-emerald-100 uppercase backdrop-blur-md`}
            >
              <Scroll className="h-3.5 w-3.5 text-amber-300" />
              Verb Sheet • Part {st.touch} of 3 ({st.tense})
            </span>

            <div
              className={`${
                st.imageUrl ? "mt-1 md:mt-4" : "mt-4"
              } flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5`}
            >
              <h2 className="font-serif text-2xl font-black italic tracking-tight text-white drop-shadow-xs sm:text-4xl">
                {partTitle}
              </h2>
              {st.meaning && (
                <span className="text-sm font-semibold italic text-emerald-100 sm:text-lg">
                  &ldquo;{st.meaning}&rdquo;
                </span>
              )}
            </div>

            <p className="mt-1.5 max-w-md text-xs sm:mt-2 sm:text-sm font-medium leading-relaxed text-emerald-50/95">
              {partDesc}
            </p>

            {st.rows.length > 0 && (
              <div className="mt-3.5 grid grid-cols-3 gap-1.5 sm:mt-4 sm:gap-2">
                {st.rows.map((r, i) => {
                  const subj = r.subject.trim();
                  return (
                    <div
                      key={i}
                      className="rounded-xl border border-white/20 bg-emerald-950/35 px-2.5 py-2 backdrop-blur-md sm:rounded-2xl sm:px-3.5 sm:py-2.5"
                    >
                      {/* Mobile compact 2-line verb card */}
                      <div className="sm:hidden">
                        <p className="truncate font-serif text-[11px] font-medium text-emerald-200/90">
                          {subj}
                        </p>
                        <p className="truncate font-serif text-[15px] font-bold italic leading-tight text-white">
                          {r.conjugation}
                        </p>
                      </div>

                      {/* Desktop inline layout */}
                      <p className="hidden font-serif text-xl leading-tight text-white sm:block sm:text-2xl">
                        <span className="text-emerald-100">{subj}</span>
                        {/['’]$/.test(subj) ? "" : " "}
                        <span className="font-bold italic">
                          {r.conjugation}
                        </span>
                      </p>

                      {r.translation && (
                        <p className="mt-0.5 truncate text-[10px] font-semibold text-emerald-100/80 sm:text-xs">
                          {r.translation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 sm:mt-6 flex flex-wrap items-center justify-between gap-3 sm:gap-3.5 border-t border-white/25 pt-3.5 sm:pt-5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-50">
              <Sparkles className="h-4 w-4 text-amber-200" />
              <span>
                {isFinalTouch
                  ? "AI Whiteboard + Paper Check"
                  : "~90 sec • Visual Conjugation"}
              </span>
            </div>

            <Link
              href={`/sheets/${st.sheetId}?touch=${st.touch}&from=hub`}
              className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.sheet}`}
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. NEXT SPOON READY (Blue for Standard, Crimson/Fire for Hard Mode)
  // =========================================================================
  if (nextLesson) {
    const stepInMilestone = ((nextLesson.orderIndex - 1) % 3) + 1;
    const stepRoman = getStepRoman(nextLesson.orderIndex, isHardView);
    const titleToDisplay =
      displayTitles?.get(nextLesson.id) ||
      nextLesson.title ||
      `${isHardView ? "Hard Spoon" : "Spoon"} ${stepRoman}`;

    return (
      <div
        className={`group relative overflow-hidden rounded-3xl border-b-[6px] text-white ${
          isHardView
            ? "border-rose-950/50 bg-gradient-to-b from-red-700 via-red-800 to-slate-900 shadow-[0_12px_30px_rgba(225,29,72,0.35),inset_0_2px_0_rgba(255,255,255,0.28)] md:bg-gradient-to-br md:from-rose-600 md:via-red-700 md:to-slate-900"
            : "border-blue-950/40 bg-gradient-to-b from-blue-600 via-blue-600 to-blue-700 shadow-[0_12px_30px_rgba(37,99,235,0.28),inset_0_2px_0_rgba(255,255,255,0.3)] md:bg-gradient-to-br md:from-sky-500 md:via-blue-600 md:to-blue-700"
        }`}
      >
        <div
          className={`pointer-events-none absolute -top-16 -left-10 hidden h-52 w-52 rounded-full blur-3xl md:block ${
            isHardView ? "bg-amber-400/25" : "bg-sky-300/30"
          }`}
        />
        <div
          className={`pointer-events-none absolute -bottom-16 left-20 hidden h-48 w-48 rounded-full blur-3xl md:block ${
            isHardView ? "bg-rose-400/25" : "bg-cyan-400/25"
          }`}
        />

        {/* Mobile clean top banner */}
        {nextLesson.imageUrl && (
          <div className="relative h-44 w-full overflow-hidden md:hidden">
            <img
              src={nextLesson.imageUrl}
              alt={nextLesson.imageAlt ?? "Spoon Image"}
              className="h-full w-full object-cover object-[50%_38%]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
            <div
              className={`pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t ${
                isHardView
                  ? "from-red-700 via-red-700/40 to-transparent"
                  : "from-blue-600 via-blue-600/40 to-transparent"
              }`}
            />
            <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-slate-950/55 px-2.5 py-1 text-[10px] font-black tracking-wide text-white uppercase backdrop-blur-md">
                {isHardView ? (
                  <Flame className="h-3 w-3 fill-amber-300 text-amber-300" />
                ) : (
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-300" />
                )}
                {isHardView
                  ? `Hard Spoon ${stepRoman}`
                  : `Spoon ${stepRoman} • Part ${stepInMilestone}/3`}
              </span>
            </div>
          </div>
        )}

        {/* Desktop right-side masked artwork */}
        {nextLesson.imageUrl && (
          <div
            className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[62%] overflow-hidden md:block ${IMAGE_PANEL_MASK}`}
          >
            <img
              src={nextLesson.imageUrl}
              alt={nextLesson.imageAlt ?? "Spoon Image"}
              className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
            />
            <div
              className={`absolute inset-0 bg-gradient-to-r ${
                isHardView
                  ? "from-rose-900/40 via-red-900/15 to-transparent"
                  : "from-blue-700/30 via-blue-700/10 to-transparent"
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
          </div>
        )}

        <div
          className={`relative z-10 flex flex-col justify-between p-4 sm:p-9 ${
            nextLesson.imageUrl ? "pt-1 md:pt-9" : ""
          }`}
        >
          <div className="max-w-xl">
            <div
              className={`${
                nextLesson.imageUrl ? "hidden md:flex" : "flex"
              } flex-wrap items-center gap-2`}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-white uppercase backdrop-blur-md">
                {isHardView ? (
                  <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                ) : (
                  <span className="h-2 w-2 animate-ping rounded-full bg-emerald-300" />
                )}
                {isHardView
                  ? `Hard Spoon ${stepRoman} Ready`
                  : `Spoon ${stepRoman} Ready`}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-white backdrop-blur-md">
                <Clock className="h-3.5 w-3.5 text-sky-200" />
                5–7 min session
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-amber-200 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                {isHardView
                  ? `Hard Mode • Part ${stepRoman}`
                  : `Part ${stepInMilestone} of 3`}
              </span>
            </div>

            <h2
              className={`${
                nextLesson.imageUrl ? "mt-1 md:mt-5" : "mt-4 sm:mt-5"
              } text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl`}
            >
              {isHardView ? "Hard Spoon" : "Spoon"} {stepRoman}:{" "}
              {titleToDisplay}
            </h2>
            <p className="mt-1.5 max-w-lg text-xs sm:mt-2 sm:text-base font-medium leading-relaxed text-white/90">
              {isHardView
                ? "Tackle longer multi-clause sentences, phrase chunking, and faster native audio in Hard Mode."
                : "Master essential speech patterns, native pronunciation, and interactive listening drills in this bite-sized audio lesson."}
            </p>
          </div>

          <div className="mt-4 sm:mt-8 flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-white/20 pt-3.5 sm:pt-5">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-bold text-white/90">
              <span className="inline-flex items-center gap-1.5">
                <Headphones className="h-4 w-4 text-sky-200" />
                Interactive Audio Lesson
              </span>
              <span className="hidden sm:inline text-white/30">•</span>
              <span className="inline-flex items-center gap-1.5">
                <Mic className="h-4 w-4 text-emerald-300" />
                Live Speech Coaching
              </span>
            </div>

            <Link
              href={getLessonHref(nextLesson.id)}
              className={`${HERO_BUTTON} ${isHardView ? HERO_BUTTON_THEME.hard : HERO_BUTTON_THEME.spoon}`}
            >
              <span>
                Start {isHardView ? "Hard Spoon" : "Spoon"} {stepRoman}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. END-OF-TRACK STATES (`currentFocus === null`)
  // =========================================================================
  const trackLessons = Array.isArray((path as any)?.lessons)
    ? ((path as any).lessons as Lesson[])
    : [];
  const completedCount = trackLessons.filter((l) =>
    Boolean(l.completedAt),
  ).length;

  if (isHardView) {
    return (
      <div className="relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-rose-500/40 border-b-slate-950 bg-gradient-to-br from-slate-950 via-rose-950/80 to-slate-900 p-5 text-white shadow-[0_14px_34px_rgba(15,23,42,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] sm:p-9">
        <div className="pointer-events-none absolute -top-20 -right-12 h-64 w-64 rounded-full bg-rose-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-12 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-6">
            <div className="max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-black tracking-wide text-amber-200 uppercase backdrop-blur-md sm:text-xs">
                  <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                  Hard Mode Caught Up
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-rose-100 backdrop-blur-md sm:text-xs">
                  Parts IV–VI
                </span>
              </div>

              <h2 className="mt-4 text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl">
                Every Unlocked Hard Unit Conquered!
              </h2>
              <p className="mt-2 max-w-lg text-xs font-medium leading-relaxed text-slate-300 sm:text-base">
                Complete your next milestone on the Standard Track to mirror and
                unlock more Hard Mode Spoons, or stay sharp in a live 3-minute
                AI voice session.
              </p>
            </div>

            {/* Desktop decorative Flame crest */}
            <div
              aria-hidden="true"
              className="relative hidden h-32 w-32 shrink-0 items-center justify-center md:flex"
            >
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-rose-500/35 to-amber-400/30 blur-xl" />
              <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl border border-rose-400/30 bg-gradient-to-br from-rose-500/25 via-red-900/40 to-slate-950/70 shadow-2xl backdrop-blur-md">
                <Flame className="h-14 w-14 fill-amber-300 text-rose-400 drop-shadow-[0_4px_14px_rgba(251,191,36,0.45)]" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-white/15 pt-4 sm:pt-5">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-100/90">
              <Shield className="h-4 w-4 text-sky-300" />
              <span>Switch tracks anytime from your Learning Hub</span>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              {onSwitchTrack && (
                <button
                  type="button"
                  onClick={() => onSwitchTrack("STANDARD")}
                  className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.spoon}`}
                >
                  <Shield className="h-4 w-4" />
                  <span>Back to Standard Track</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-amber-300/35 border-b-slate-950 bg-gradient-to-br from-slate-950 via-indigo-950 to-teal-950 p-5 text-white shadow-[0_14px_36px_rgba(15,23,42,0.34),inset_0_1px_0_rgba(255,255,255,0.14)] sm:p-9">
      {/* Ambient celebratory glow */}
      <div className="pointer-events-none absolute -top-24 -right-14 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />

      <div className="relative z-10 flex flex-col justify-between gap-5 sm:gap-7">
        <div className="flex items-center justify-between gap-6">
          <div className="max-w-xl">
            {/* Top Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-[11px] font-black tracking-wide text-amber-200 uppercase backdrop-blur-md sm:text-xs">
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                Standard Course Complete
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-[11px] font-bold text-emerald-200 backdrop-blur-md sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                100% Mastered
              </span>
            </div>

            {/* Clean Headline */}
            <h2 className="mt-4 text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl">
              You Mastered the Standard Track!
            </h2>

            <p className="mt-2 max-w-lg text-xs font-medium leading-relaxed text-slate-300 sm:text-base">
              {hardModeUnlocked
                ? "Ready to push to intermediate & fluent speed? Step into Hard Mode to revisit every unit for Parts IV, V, and VI with faster native audio."
                : "Every foundational milestone is crowned. Keep sharpening your speaking fluency in live 3-minute AI voice sessions."}
            </p>

            {/* Achievement Chips */}
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-extrabold text-white backdrop-blur-md sm:text-xs">
                <Crown className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                <span>22/22 Milestones</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-extrabold text-emerald-200 backdrop-blur-md sm:text-xs">
                <Zap className="h-3.5 w-3.5 fill-emerald-300 text-emerald-300" />
                <span>{completedCount || 66} Spoons Done</span>
              </span>
              {hardModeUnlocked && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-[11px] font-extrabold text-rose-200 backdrop-blur-md sm:text-xs">
                  <Flame className="h-3.5 w-3.5 fill-amber-300 text-rose-400" />
                  <span>Parts IV–VI Unlocked</span>
                </span>
              )}
            </div>
          </div>

          {/* Desktop Golden Trophy Crest (no image asset required) */}
          <div
            aria-hidden="true"
            className="relative hidden h-36 w-36 shrink-0 items-center justify-center md:flex"
          >
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-400/30 via-yellow-300/20 to-emerald-400/25 blur-xl" />
            <div className="relative flex h-32 w-32 flex-col items-center justify-center rounded-[2rem] border-2 border-amber-300/40 bg-gradient-to-br from-amber-400/20 via-indigo-900/50 to-slate-950/80 shadow-2xl backdrop-blur-md">
              <Crown className="mb-1 h-6 w-6 fill-amber-300 text-amber-300" />
              <Trophy className="h-12 w-12 text-amber-300 drop-shadow-[0_4px_16px_rgba(251,191,36,0.5)]" />
              <span className="mt-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-amber-200 uppercase">
                22 / 22
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Action Footer (Matches Spoon / Bridge / Boss Hero Rhythm) */}
        <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-white/15 pt-4 sm:pt-5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
            {hardModeUnlocked ? (
              <>
                <Flame className="h-4 w-4 fill-amber-300 text-rose-400" />
                <span>Next Challenge: Hard Mode Gauntlet (Parts IV–VI)</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 text-emerald-300" />
                <span>Daily 3-Min Live AI Speaking Practice</span>
              </>
            )}
          </div>

          {hardModeUnlocked && onSwitchTrack ? (
            <button
              type="button"
              onClick={() => onSwitchTrack("HARD")}
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border-b-4 border-red-950 bg-gradient-to-r from-rose-500 via-red-600 to-amber-500 px-6 py-3 text-sm font-black text-white shadow-xl shadow-rose-600/30 transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:w-auto sm:px-8 sm:py-3.5"
            >
              <Flame className="h-4 w-4 fill-amber-300 text-amber-300" />
              <span>Enter Hard Mode</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <Link
              href="/conversation"
              className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.sheet}`}
            >
              <Mic className="h-4 w-4" />
              <span>Start 3-Min AI Chat</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}