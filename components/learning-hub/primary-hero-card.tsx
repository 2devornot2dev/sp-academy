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
  button3D:
    "border-amber-700 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-amber-500/30",
} as const;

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

    const spoonPrefix = isHardView ? "Hard Spoon" : "Spoon";
    const bridgePrefix = isHardView ? "Hard Vocab Bridge" : "Vocab Bridge";
    const bossPrefix = isHardView ? "Hard Boss Arena" : "Boss Arena";

    const waitingSpoonTitle = nextLesson
      ? displayTitles?.get(nextLesson.id) ||
        nextLesson.title ||
        `${spoonPrefix} ${spoonNum}`
      : `${spoonPrefix} ${spoonNum}`;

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
                : `Building ${bridgePrefix} ${spoonNum}`}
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
    const milestoneNum =
      bossStage.milestoneIndex ?? Math.ceil(bossDue.orderIndex / 3);
    const startSpoon = Math.max(1, bossDue.orderIndex - 2);
    const scenario = bossStage.scenarioData;
    const boss = scenario?.boss;

    const coverUrl =
      bossStage.coverUrl || boss?.coverUrl || bossDue.imageUrl || null;
    const avatarUrl = bossStage.avatarUrl || boss?.avatar?.default || null;

    const bossName =
      boss?.name ||
      scenario?.title ||
      `${isHardView ? "Hard Mode " : ""}Milestone ${milestoneNum}: AI Conversation Checkpoint`;

    const bossPersona =
      boss?.persona ||
      scenario?.description ||
      `Put ${isHardView ? "Hard " : ""}Spoons ${startSpoon}–${bossDue.orderIndex} to the test to unlock the next unit.`;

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
              {isHardView ? "🔥 Hard " : ""}Milestone {milestoneNum} Boss Stage
            </span>

            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-extrabold text-white backdrop-blur-md">
              <span>
                🎯 Spoons {startSpoon}–{bossDue.orderIndex}
              </span>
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
                  className={`inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 px-7 py-3.5 text-sm font-black shadow-xl transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 ${BOSS_THEME.button3D}`}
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
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 px-7 py-3.5 text-sm font-black text-slate-950 shadow-xl shadow-amber-500/30 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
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
    const isMilestoneLesson = vocabDue.orderIndex % 3 === 0;
    const unlockTargetText = vocabDue.sheetTouch
      ? `Verb Sheet: ${vocabDue.sheetTouch.verb} (Part ${vocabDue.sheetTouch.touch})`
      : isMilestoneLesson
        ? `${isHardView ? "Hard " : ""}Milestone ${vocabDue.orderIndex / 3} Boss Stage`
        : `${isHardView ? "Hard " : ""}Spoon ${vocabDue.orderIndex + 1}`;

    const words =
      (vocabDue.bridge.vocabMoment as Array<{
        word: string;
        gloss?: string;
      }>) ?? [];

    const bridgeTitle =
      displayTitles?.get(vocabDue.id) ||
      vocabDue.title ||
      `${isHardView ? "Hard " : ""}Spoon ${vocabDue.orderIndex}`;

    return (
      <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-orange-950/40 bg-gradient-to-br from-amber-600 via-orange-600 to-amber-700 text-white shadow-[0_12px_30px_rgba(234,88,12,0.32),inset_0_2px_0_rgba(255,255,255,0.35)]">
        <div className="pointer-events-none absolute -top-16 -left-10 h-52 w-52 rounded-full bg-yellow-300/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-20 h-48 w-48 rounded-full bg-amber-300/25 blur-3xl" />

        {vocabDue.imageUrl && (
          <div
            className={`pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden md:w-[62%] ${IMAGE_PANEL_MASK}`}
          >
            <img
              src={vocabDue.imageUrl}
              alt={vocabDue.title ?? "Vocab Image"}
              className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-amber-800/80 via-orange-700/50 to-orange-700/15 md:from-amber-700/35 md:via-orange-700/15 md:to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-amber-950/50 via-transparent to-transparent" />
          </div>
        )}

        <div className="relative z-10 flex flex-col justify-between p-5 sm:p-9">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-amber-950/30 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-amber-100 uppercase backdrop-blur-md">
                <Zap className="h-3.5 w-3.5 fill-amber-200 text-amber-200" />
                {isHardView ? "🔥 Hard " : ""}Vocab Bridge {vocabDue.orderIndex}{" "}
                Ready
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-white backdrop-blur-md">
                🔓 Unlocks {unlockTargetText}
              </span>
            </div>

            <h2 className="mt-4 sm:mt-5 text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl">
              Review: {bridgeTitle}
            </h2>

            <p className="mt-2 max-w-lg text-xs sm:text-base font-medium leading-relaxed text-amber-50">
              Lock in the {vocabWordCount(vocabDue.bridge.vocabMoment)} core
              scene expressions from {isHardView ? "Hard " : ""}Spoon{" "}
              {vocabDue.orderIndex} to unlock{" "}
              <span className="font-black text-amber-200">
                {unlockTargetText}
              </span>
              .
            </p>

            {words.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5 sm:gap-2">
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

          <div className="mt-5 sm:mt-7 flex flex-wrap items-center justify-between gap-3.5 sm:gap-4 border-t border-white/25 pt-4 sm:pt-5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-50">
              <Zap className="h-4 w-4 text-amber-200" />
              <span>~3 Min Interactive Recall &amp; Pronunciation</span>
            </div>

            <Link
              href={`/foundation/vocab/${vocabDue.bridge.id}`}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 border-amber-900 bg-gradient-to-b from-amber-200 via-amber-300 to-yellow-400 px-8 py-3.5 text-sm font-black text-slate-950 shadow-xl shadow-amber-950/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
            >
              <span>
                Start {isHardView ? "Hard " : ""}Bridge {vocabDue.orderIndex}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3.5. VERB SHEET TOUCH READY (Emerald / Teal Green Gradient)
  // =========================================================================
  if (sheetDue?.sheetTouch) {
    const st = sheetDue.sheetTouch;
    const isFinalTouch = st.touch === 3;
    const unlockTargetText = isFinalTouch
      ? `${isHardView ? "Hard " : ""}Milestone ${st.milestoneIndex} Boss Stage`
      : `${isHardView ? "Hard " : ""}Spoon ${sheetDue.orderIndex + 1}`;

    const touchTitle =
      st.touch === 1
        ? `Part 1 (Singulars): ${st.verb}`
        : st.touch === 2
          ? `Part 2 (Plurals): ${st.verb}`
          : `Full Verb Sheet & AI Review: ${st.verb}`;

    const touchDesc =
      st.touch === 1
        ? `Brain-defuser checkpoint! Lock in the 3 Singular forms (Je, Tu, Il/Elle) of "${st.verb}" to unlock ${unlockTargetText}.`
        : st.touch === 2
          ? `Now lock in the 3 Plural group forms (Nous, Vous, Ils/Elles) of "${st.verb}" to unlock ${unlockTargetText}.`
          : `Bring all 6 forms of "${st.verb}" together on the AI Whiteboard with Vox and verify your handwritten sheet to unlock ${unlockTargetText}!`;

    return (
      <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-emerald-950/40 bg-gradient-to-br from-emerald-500 via-teal-600 to-teal-700 text-white shadow-[0_12px_30px_rgba(16,185,129,0.32),inset_0_2px_0_rgba(255,255,255,0.35)]">
        <div className="pointer-events-none absolute -top-16 -left-10 h-52 w-52 rounded-full bg-emerald-300/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-20 h-48 w-48 rounded-full bg-teal-300/25 blur-3xl" />

        {st.imageUrl && (
          <div
            className={`pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden md:w-[60%] ${IMAGE_PANEL_MASK}`}
          >
            <img
              src={st.imageUrl}
              alt={st.verb}
              className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-teal-800/85 via-teal-700/50 to-transparent md:from-teal-700/40 md:via-teal-700/15 md:to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/55 via-transparent to-transparent" />
          </div>
        )}

        <div className="relative z-10 flex flex-col justify-between p-5 sm:p-9">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/60 bg-emerald-950/30 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-emerald-100 uppercase backdrop-blur-md">
                <Scroll className="h-3.5 w-3.5 text-amber-300" />
                Verb Sheet • Touch {st.touch} of 3 ({st.tense})
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-white backdrop-blur-md">
                🔓 Unlocks {unlockTargetText}
              </span>
            </div>

            <div className="mt-4 sm:mt-5 flex flex-wrap items-baseline gap-2.5">
              <h2 className="font-serif text-2xl font-black italic tracking-tight text-white drop-shadow-xs sm:text-4xl">
                {touchTitle}
              </h2>
              {st.meaning && (
                <span className="text-sm font-semibold italic text-emerald-100 sm:text-lg">
                  — &ldquo;{st.meaning}&rdquo;
                </span>
              )}
            </div>

            <p className="mt-2 max-w-lg text-xs sm:text-base font-medium leading-relaxed text-emerald-50">
              {touchDesc}
            </p>

            {st.rows.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {st.rows.map((r, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-emerald-950/30 px-3 py-1.5 text-xs font-black text-white backdrop-blur-md"
                  >
                    <span className="text-emerald-200">{r.subject}</span>
                    <span className="font-serif italic text-amber-200">
                      {r.conjugation}
                    </span>
                    {r.translation && (
                      <span className="font-semibold text-white/80">
                        • {r.translation}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 sm:mt-7 flex flex-wrap items-center justify-between gap-3.5 sm:gap-4 border-t border-white/25 pt-4 sm:pt-5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-50">
              <Sparkles className="h-4 w-4 text-amber-200" />
              <span>
                {isFinalTouch
                  ? "Full Sheet + Live AI Whiteboard & Paper Verification"
                  : "~90 Sec Visual Conjugation & 6 Quick Blanks"}
              </span>
            </div>

            <Link
              href={`/sheets/${st.sheetId}?touch=${st.touch}&from=hub`}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 border-amber-800 bg-gradient-to-b from-amber-200 via-amber-300 to-yellow-400 px-8 py-3.5 text-sm font-black text-slate-950 shadow-xl shadow-emerald-950/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
            >
              <span>
                {st.touch === 1
                  ? "Start Touch 1: Singulars"
                  : st.touch === 2
                    ? "Start Touch 2: Plurals"
                    : "Start Final Sheet & AI Review"}
              </span>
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
    const milestoneNum = Math.ceil(nextLesson.orderIndex / 3);
    const stepInMilestone = ((nextLesson.orderIndex - 1) % 3) + 1;
    const romanHardPart =
      stepInMilestone === 1 ? "IV" : stepInMilestone === 2 ? "V" : "VI";
    const titleToDisplay =
      displayTitles?.get(nextLesson.id) ||
      nextLesson.title ||
      `${isHardView ? "Hard Spoon" : "Spoon"} ${nextLesson.orderIndex}`;

    return (
      <div
        className={`group relative overflow-hidden rounded-3xl border-b-[6px] text-white ${
          isHardView
            ? "border-rose-950/50 bg-gradient-to-br from-rose-600 via-red-700 to-slate-900 shadow-[0_12px_30px_rgba(225,29,72,0.35),inset_0_2px_0_rgba(255,255,255,0.28)]"
            : "border-blue-950/40 bg-gradient-to-br from-sky-500 via-blue-600 to-blue-700 shadow-[0_12px_30px_rgba(37,99,235,0.28),inset_0_2px_0_rgba(255,255,255,0.3)]"
        }`}
      >
        <div
          className={`pointer-events-none absolute -top-16 -left-10 h-52 w-52 rounded-full blur-3xl ${
            isHardView ? "bg-amber-400/25" : "bg-sky-300/30"
          }`}
        />
        <div
          className={`pointer-events-none absolute -bottom-16 left-20 h-48 w-48 rounded-full blur-3xl ${
            isHardView ? "bg-rose-400/25" : "bg-cyan-400/25"
          }`}
        />

        {nextLesson.imageUrl && (
          <div
            className={`pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden md:w-[62%] ${IMAGE_PANEL_MASK}`}
          >
            <img
              src={nextLesson.imageUrl}
              alt={nextLesson.imageAlt ?? "Spoon Image"}
              className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
            />
            <div
              className={`absolute inset-0 bg-gradient-to-r ${
                isHardView
                  ? "from-rose-950/80 via-red-900/50 to-transparent md:from-rose-900/40 md:via-red-900/15"
                  : "from-blue-700/75 via-blue-700/45 to-blue-700/10 md:from-blue-700/30 md:via-blue-700/10 md:to-transparent"
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
          </div>
        )}

        <div className="relative z-10 flex flex-col justify-between p-5 sm:p-9">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-white uppercase backdrop-blur-md">
                {isHardView ? (
                  <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                ) : (
                  <span className="h-2 w-2 animate-ping rounded-full bg-emerald-300" />
                )}
                {isHardView
                  ? `Hard Spoon ${nextLesson.orderIndex} Ready`
                  : `Spoon ${nextLesson.orderIndex} Ready`}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-white backdrop-blur-md">
                <Clock className="h-3.5 w-3.5 text-sky-200" />
                5–7 min session
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-amber-200 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                {isHardView
                  ? `Unit ${milestoneNum} • Hard Part ${romanHardPart}`
                  : `Unit ${milestoneNum} • Part ${stepInMilestone} of 3`}
              </span>
            </div>

            <h2 className="mt-4 sm:mt-5 text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl">
              {isHardView ? "Hard Spoon" : "Spoon"} {nextLesson.orderIndex}:{" "}
              {titleToDisplay}
            </h2>
            <p className="mt-2 max-w-lg text-xs sm:text-base font-medium leading-relaxed text-white/90">
              {isHardView
                ? "Tackle longer multi-clause sentences, phrase chunking, and faster native audio in Hard Mode."
                : "Master essential speech patterns, native pronunciation, and interactive listening drills in this bite-sized audio lesson."}
            </p>
          </div>

          <div className="mt-6 sm:mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-4 sm:pt-5">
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
              className={`inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 px-8 py-3.5 text-sm font-black shadow-xl transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 ${
                isHardView
                  ? "border-amber-700 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-amber-500/25"
                  : "border-emerald-800 bg-gradient-to-b from-emerald-300 via-emerald-400 to-teal-500 text-slate-950 shadow-emerald-500/25"
              }`}
            >
              <span>
                Start {isHardView ? "Hard Spoon" : "Spoon"}{" "}
                {nextLesson.orderIndex}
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
  if (isHardView) {
    return (
      <div className="relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-rose-500/40 bg-gradient-to-br from-slate-950 via-rose-950/60 to-slate-900 p-6 text-white shadow-xl sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-[11px] font-black tracking-wider text-amber-300 uppercase">
              <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              Hard Mode Caught Up
            </span>
            <h3 className="text-xl font-black tracking-tight text-white sm:text-2xl">
              You&apos;ve conquered every unlocked Hard Mode unit! 🔥
            </h3>
            <p className="max-w-xl text-xs font-medium leading-relaxed text-slate-300 sm:text-sm">
              Complete your next unit on the Standard Track to mirror and unlock
              more Hard Mode (Parts IV–VI) Spoons, or jump into a live 3-minute
              AI voice session.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2.5">
            {onSwitchTrack && (
              <button
                type="button"
                onClick={() => onSwitchTrack("STANDARD")}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-3.5 text-xs font-black text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-105 sm:text-sm"
              >
                <Shield className="h-4 w-4" />
                <span>Back to Standard Track</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-emerald-300 bg-gradient-to-br from-emerald-500 via-teal-600 to-blue-700 p-6 text-white shadow-xl sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] font-black tracking-wider text-amber-200 uppercase backdrop-blur-md">
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
            Standard Track Complete
          </span>
          <h3 className="text-xl font-black tracking-tight text-white sm:text-3xl">
            You finished the entire Standard Course! 🏆
          </h3>
          <p className="max-w-xl text-xs font-medium leading-relaxed text-emerald-50 sm:text-sm">
            {hardModeUnlocked
              ? "Ready to push to intermediate & fluent speed? Enter Hard Mode to revisit every unit for Parts IV, V, and VI!"
              : "Keep sharpening your speaking fluency in the 3-Min AI Conversation Arena and Interactive Books."}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2.5">
          {hardModeUnlocked && onSwitchTrack ? (
            <button
              type="button"
              onClick={() => onSwitchTrack("HARD")}
              className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-red-950 bg-gradient-to-r from-rose-500 via-red-600 to-amber-500 px-6 py-3.5 text-xs font-black text-white shadow-xl transition hover:-translate-y-0.5 hover:brightness-110 sm:text-sm"
            >
              <Flame className="h-4 w-4 fill-amber-300 text-amber-300" />
              <span>Enter Hard Mode</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <Link
              href="/conversation"
              className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 px-6 py-3.5 text-xs font-black text-slate-950 shadow-xl transition hover:-translate-y-0.5 sm:text-sm"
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