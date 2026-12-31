// components/learning-hub/foundation-hub-page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  Dumbbell,
  Sparkles,
  ArrowRight,
  Trophy,
  Lock,
  Map as MapIcon,
  BrainCircuit,
  History,
} from "lucide-react";
import type { LearningPathData } from "@/app/actions/get-learning-path";
import type { UserGenerationData } from "@/lib/upstash";
import { useSprite } from "@/context/sprite-context";
import {
  getSpoonSpriteOrderIndex,
  getBridgeSpriteOrderIndex,
  getBossSpriteOrderIndex,
} from "@/lib/foundation/tools";
import { generateDisplayTitles } from "@/lib/utils";

import { DashboardHeader } from "./dashboard-header";
import { PrimaryHeroCard } from "./primary-hero-card";
import { GenerationCycleCard } from "./generation-cycle-card";
import { LearningPathMiniCards } from "./learning-mini-path-cards";
import { PastActivitySlimList } from "./past-activity-slim-list";
import { SpriteChat } from "@/components/sprite/sprite-chat";
import { VocabLadderHubCard } from "@/components/learning-hub/ladder/vocab-ladder-hub-card";
import { SkoolVipBanner } from "@/components/skool/banner";
import type { LadderOverviewData } from "@/app/actions/ladder-actions";
import { MilestonesSlimCard } from "./milestone-slim-card";
import type { CurriculumRoadmapData } from "@/lib/curriculum/get-curriculum-roadmap";

type Props = {
  path: LearningPathData | null;
  lang: { nativeLanguage: string; targetLanguage: string | null | any };
  generationData?: UserGenerationData | null;
  ladder?: LadderOverviewData | null;
  isTrial?: boolean;
  roadmap?: CurriculumRoadmapData | null;
  initialTrack?: "STANDARD" | "HARD";
  skoolVip?: {
    isPaid: boolean;
    userId: string;
    defaultEmail: string;
    alreadyClaimedInDb: boolean;
    initialInvitedEmail: string | null;
  };
};

export default function FoundationHubPage({
  path,
  lang,
  generationData,
  roadmap = null,
  initialTrack,
  ladder = null,
  isTrial = false,
  skoolVip,
}: Props) {
  const router = useRouter();
  const {
    summonSprite,
    summonSpriteNode,
    profile,
    liveTask,
    setLiveTask,
    openChat,
    spriteName,
    avatarSrc,
  } = useSprite();

  const [mobileTab, setMobileTab] = useState<"path" | "skills" | "history">(
    "path",
  );

  const standardTrack = path?.standardTrack;
  const hardTrack = path?.hardTrack;

  const completedStandardSpoonsCount =
    standardTrack?.lessons.filter((l) => Boolean(l.completedAt)).length || 0;
  const hardModeUnlocked = !isTrial && completedStandardSpoonsCount >= 30;

  const [activeTrack, setActiveTrack] = useState<"STANDARD" | "HARD">(() => {
    if (initialTrack === "HARD" && hardModeUnlocked) return "HARD";
    if (initialTrack === "STANDARD") return "STANDARD";
    return hardTrack &&
      hardTrack.currentFocus?.data.orderIndex &&
      hardTrack.currentFocus.data.orderIndex > 0
      ? "HARD"
      : "STANDARD";
  });

  const isHardView = activeTrack === "HARD" && hardModeUnlocked;

  // Sync cookie/storage once for existing sessions without fighting Frame 1
  useEffect(() => {
    const saved = localStorage.getItem("spoon_track");
    if (!initialTrack && (saved === "HARD" || saved === "STANDARD")) {
      const next = saved === "HARD" && hardModeUnlocked ? "HARD" : "STANDARD";
      setActiveTrack(next);
      document.cookie = `spoon_track=${next}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.classList.toggle("dark", next === "HARD");
      return;
    }
    const mode = isHardView ? "HARD" : "STANDARD";
    localStorage.setItem("spoon_track", mode);
    document.cookie = `spoon_track=${mode}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.classList.toggle("dark", isHardView);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hardModeUnlocked]);

  const handleSwitchTrack = (track: "STANDARD" | "HARD") => {
    const next = track === "HARD" && hardModeUnlocked ? "HARD" : "STANDARD";
    setActiveTrack(next);
    localStorage.setItem("spoon_track", next);
    document.cookie = `spoon_track=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.classList.toggle("dark", next === "HARD");
  };

  const currentTrackData = isHardView && hardTrack ? hardTrack : standardTrack;

  const lessons = currentTrackData?.lessons ?? [];
  const courseId = currentTrackData?.courseId ?? "default";
  const user = currentTrackData?.user;

  const displayTitles = useMemo(
    () => generateDisplayTitles(lessons),
    [lessons],
  );

  // --- ENGINE STATE ---
  const currentFocus = currentTrackData?.currentFocus ?? null;

  const vocabDue =
    currentFocus?.type === "BRIDGE" ? currentFocus.data : undefined;
  const sheetDue =
    currentFocus?.type === "SHEET" ? currentFocus.data : undefined;
  const nextLesson =
    currentFocus?.type === "SPOON" ? currentFocus.data : undefined;
  const bossDue = currentFocus?.type === "BOSS" ? currentFocus.data : undefined;

  const waitingOnSpoon =
    currentFocus?.type === "SPOON" &&
    !currentFocus.data.title &&
    !currentFocus.data.imageUrl;

  const waitingOnVocab =
    currentFocus?.type === "BRIDGE"
      ? !currentFocus.data.bridge
      : lessons.some((l) => l.completedAt && !l.bridge);

  const bossStageObj =
    currentFocus?.type === "BOSS"
      ? ((currentFocus.data as any)?.bossStage ?? currentFocus.data)
      : null;

  const isBossUnlocked =
    isTrial || ((bossStageObj as any)?.freestyleUnlocked ?? true);

  const waitingOnBoss =
    currentFocus?.type === "BOSS" &&
    (!bossStageObj || bossStageObj.status === "BUILDING");

  const completedLessonsCount = lessons.filter((l) =>
    Boolean(l.completedAt),
  ).length;

  const boss1Passed = lessons.some(
    (l) => l.orderIndex === 3 && Boolean((l as any).bossStage?.passed),
  );

  const isTrialComplete =
    isTrial &&
    completedLessonsCount >= 3 &&
    boss1Passed &&
    !waitingOnVocab &&
    !waitingOnBoss;

  const isGenerating =
    !isTrialComplete && (waitingOnSpoon || waitingOnVocab || waitingOnBoss);

  const getLessonHref = (lessonId: string) =>
    `/foundation/${lessonId}/${courseId}`;

  const getVocabHref = (bridgeId: string) => `/foundation/vocab/${bridgeId}`;

  const getBossHref = (bossId: string) => `/foundation/boss/${bossId}`;

  const getSheetTouchHref = (sheetId: string, touch: number) =>
    `/sheets/${sheetId}?touch=${touch}&from=hub`;

  // Poll while Lambda is generating
  useEffect(() => {
    if (!isGenerating || liveTask?.status === "FAILED") return;
    const interval = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(interval);
  }, [isGenerating, liveTask?.status, router]);

  // --- SPRITE TRIGGER LOGIC ---
  useEffect(() => {
    if (!profile?.sprite || isTrialComplete) return;

    let orderIndex: number | null = null;
    let actionHref: string | null = null;
    let stepLabel = "";

    if (currentFocus?.type === "SPOON" && nextLesson && !waitingOnSpoon) {
      const spoonNum =
        (nextLesson as any)?.orderIndex ?? completedLessonsCount + 1;
      orderIndex = getSpoonSpriteOrderIndex(spoonNum);
      actionHref = getLessonHref(nextLesson.id);
      stepLabel = `Start Spoon ${spoonNum}`;
    } else if (currentFocus?.type === "BRIDGE" && vocabDue && !waitingOnVocab) {
      const spoonNum = (vocabDue as any)?.orderIndex ?? completedLessonsCount;
      const bridgeId = (vocabDue as any)?.bridge?.id ?? (vocabDue as any)?.id;
      orderIndex = getBridgeSpriteOrderIndex(spoonNum);
      actionHref = getVocabHref(bridgeId);
      stepLabel = `Unlock Bridge ${spoonNum}`;
    } else if (currentFocus?.type === "BOSS" && bossDue && !waitingOnBoss) {
      const milestoneNum =
        (bossDue as any)?.milestoneIndex ??
        (bossDue as any)?.bossStage?.milestoneIndex ??
        Math.max(1, Math.ceil(completedLessonsCount / 3));
      orderIndex = getBossSpriteOrderIndex(milestoneNum);
      const bossId =
        (bossDue as any)?.bossStage?.id ?? (bossDue as any)?.id ?? courseId;
      actionHref = isBossUnlocked ? getBossHref(bossId) : "/conversation";
      stepLabel = isBossUnlocked
        ? "Challenge Boss"
        : "Unlock Boss: 3-Min AI Chat";
    }

    if (!orderIndex || !actionHref) return;

    const focusItemId =
      nextLesson?.id ?? vocabDue?.id ?? bossDue?.id ?? String(orderIndex);

    summonSpriteNode({
      orderIndex,
      stepType: currentFocus?.type as any,
      dedupeKey: `sprite_seen_${orderIndex}_${focusItemId}_${isBossUnlocked ? "unlocked" : "locked"}`,
      actionLabel: stepLabel,
      onAction: () => router.push(actionHref!),
    });
  }, [
    profile,
    isTrialComplete,
    waitingOnSpoon,
    waitingOnVocab,
    waitingOnBoss,
    isBossUnlocked,
    currentFocus?.type,
    completedLessonsCount,
    nextLesson?.id,
    vocabDue?.id,
    bossDue?.id,
    courseId,
    router,
    summonSpriteNode,
  ]);

  // --- SYNC GENERATION STATUS WITH SPRITE CONTEXT ---
  useEffect(() => {
    if (liveTask?.status === "FAILED") return;

    if (isTrialComplete) {
      if (liveTask?.status === "BUILDING") setLiveTask(null);
      return;
    }

    if (waitingOnSpoon) {
      setLiveTask({
        taskId: nextLesson?.id || "spoon-gen",
        taskType: "SPOON_GENERATION",
        status: "BUILDING",
        label: `Spoon ${(nextLesson as any)?.orderIndex ?? completedLessonsCount + 1} Lesson`,
        updatedAt: new Date().toISOString(),
      });
    } else if (waitingOnVocab) {
      setLiveTask({
        taskId: vocabDue?.id || "bridge-gen",
        taskType: "VOCAB_BRIDGE_GENERATION",
        status: "BUILDING",
        label: "Vocab Bridge",
        updatedAt: new Date().toISOString(),
      });
    } else if (waitingOnBoss) {
      setLiveTask({
        taskId: bossStageObj?.id || "boss-gen",
        taskType: "SPOON_BOSS_GENERATION",
        status: "BUILDING",
        label: "Boss Stage",
        updatedAt: new Date().toISOString(),
      });
    } else if (liveTask?.status === "BUILDING") {
      setLiveTask(null);
    }
  }, [
    isTrialComplete,
    waitingOnSpoon,
    waitingOnVocab,
    waitingOnBoss,
    nextLesson,
    vocabDue,
    bossStageObj,
    completedLessonsCount,
    liveTask?.status,
    setLiveTask,
  ]);

  // --- SPOON 15 VOCAB LADDER UNLOCK NOTIFICATION ---
  useEffect(() => {
    if (
      isTrial ||
      !ladder?.isUnlocked ||
      ladder.completedCount > 0 ||
      !ladder.activeRung
    ) {
      return;
    }
    const seenKey = `ladder_unlocked_seen_${user?.id}_${ladder.targetLanguage}`;
    if (typeof window !== "undefined" && localStorage.getItem(seenKey)) {
      return;
    }
    if (typeof window !== "undefined") {
      localStorage.setItem(seenKey, "1");
    }
    summonSprite({
      id: `ladder_unlock_${Date.now()}`,
      badge: "Vocab Ladder Unlocked! 🪜",
      text: `15 Spoons down! I just unlocked the Vocab Ladder so you can stack Colors, Opposites, and Past/Future Verbs.`,
      duration: 10000,
      action: {
        label: `Climb Rung ${ladder.activeRung.rungOrder}`,
        variant: "primary",
        onClick: () =>
          router.push(`/learning-hub/ladder/${ladder.activeRung!.slug}`),
      },
    });
  }, [isTrial, ladder, user?.id, router, summonSprite]);

  const activeOrderIndex =
    currentFocus?.data.orderIndex ?? completedLessonsCount + 1;

  return (
    <div className="min-h-screen bg-slate-100/80 font-sans text-slate-900 transition-colors duration-300 selection:bg-indigo-100 dark:bg-zinc-950 dark:text-zinc-100 dark:selection:bg-rose-900/50">
      <DashboardHeader
        name={user?.firstName || generationData?.firstName}
        lang={{
          nativeLanguage:
            currentTrackData?.nativeLanguage || lang?.nativeLanguage,
          targetLanguage:
            currentTrackData?.targetLanguage || lang?.targetLanguage,
        }}
        completedCount={completedLessonsCount}
        streak={1}
      />

      <main className="relative z-20 mx-auto -mt-10 sm:-mt-12 max-w-7xl space-y-5 px-4 sm:px-6 pb-20 lg:px-8">
        {skoolVip && (
          <SkoolVipBanner
            isPaid={skoolVip.isPaid}
            userId={skoolVip.userId}
            defaultEmail={skoolVip.defaultEmail}
            alreadyClaimedInDb={skoolVip.alreadyClaimedInDb}
            initialInvitedEmail={skoolVip.initialInvitedEmail}
          />
        )}

        <div className="grid grid-cols-1 items-stretch gap-5 sm:gap-8 lg:grid-cols-12">
          {/* LEFT / MAIN COLUMN */}
          <div className="flex flex-col justify-between gap-5 sm:gap-7 lg:col-span-8">
            {isTrialComplete ? (
              <div className="relative overflow-hidden rounded-3xl sm:rounded-[2rem] border-2 border-b-[6px] border-amber-300 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 sm:p-9 text-white shadow-2xl">
                <div className="pointer-events-none absolute -top-16 right-8 h-48 w-48 rounded-full bg-amber-400/20 blur-3xl" />

                <div className="relative z-10 flex flex-col gap-5">
                  <div className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/20 px-3.5 py-1 text-xs font-black tracking-wider text-amber-300 uppercase">
                    <Trophy className="h-3.5 w-3.5" />
                    <span>Milestone 1 Pass Complete</span>
                  </div>

                  <div>
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                      You Beat Boss Stage 1! Ready for the Full Course?
                    </h2>
                    <p className="mt-2 max-w-xl text-sm sm:text-base font-medium leading-relaxed text-slate-300">
                      Lock in Beta Founder pricing ($35 CAD/mo) to begin your
                      personalized Day 1 journey—unlocking 45 Spoons/mo, 15
                      Bosses, daily 3-min AI voice calls, and Vocab Ladders.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href="/#pricing"
                      className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 px-8 py-4 text-sm sm:text-base font-black text-slate-950 shadow-xl transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
                    >
                      <Lock className="h-4 w-4" />
                      <span>Unlock Beta Founder ($35/mo)</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : waitingOnSpoon && generationData ? (
              <GenerationCycleCard data={generationData} />
            ) : (
              <>
                <PrimaryHeroCard
                  path={currentTrackData as any}
                  vocabDue={vocabDue}
                  sheetDue={sheetDue}
                  nextLesson={nextLesson}
                  bossDue={bossDue}
                  waitingOnSpoon={waitingOnSpoon}
                  waitingOnVocab={waitingOnVocab}
                  waitingOnBoss={waitingOnBoss}
                  getLessonHref={getLessonHref}
                  getBossHref={getBossHref}
                  displayTitles={displayTitles}
                  isHardView={isHardView}
                  hardModeUnlocked={hardModeUnlocked}
                  onSwitchTrack={handleSwitchTrack}
                />

                {/* WHILE BAKING ACTION BAR */}
                {isGenerating && (
                  <div className="relative overflow-hidden rounded-3xl border border-indigo-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 sm:p-5 text-white shadow-xl dark:border-zinc-800">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3.5">
                        <div className="h-11 w-11 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-2xl border border-teal-400/40 bg-slate-800">
                          <img
                            src={avatarSrc}
                            alt={spriteName}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-teal-400" />
                            <span className="text-[11px] font-black tracking-wider text-teal-300 uppercase">
                              While Your Next Stage Is Baking...
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs font-bold text-slate-200 sm:text-sm">
                            {isTrial
                              ? "Review your Word Matrix or upgrade for daily AI voice calls!"
                              : "Jump into a 3-min AI voice call or practice your unlocked workouts!"}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                        {isTrial ? (
                          <button
                            type="button"
                            onClick={() => router.push("/#pricing")}
                            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow-md transition hover:-translate-y-0.5 hover:brightness-105"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Unlock Beta Founder</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => router.push("/conversation")}
                              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow-md transition hover:-translate-y-0.5 hover:brightness-105"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              <span>Live 3-Min AI Chat</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                router.push("/conversation/review")
                              }
                              className="inline-flex items-center gap-2 rounded-2xl border border-indigo-400/40 bg-indigo-500/25 px-4 py-2.5 text-xs font-black text-white transition hover:-translate-y-0.5 hover:bg-indigo-500/40"
                            >
                              <Dumbbell className="h-3.5 w-3.5 text-amber-300" />
                              <span>3-Min Workouts</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* MOBILE-ONLY TAB BAR */}
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white p-1.5 shadow-xs lg:hidden dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setMobileTab("path")}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition ${
                  mobileTab === "path"
                    ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>Unit Path</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileTab("skills")}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition ${
                  mobileTab === "skills"
                    ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                }`}
              >
                <BrainCircuit className="h-3.5 w-3.5" />
                <span>Skills</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileTab("history")}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition ${
                  mobileTab === "history"
                    ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                }`}
              >
                <History className="h-3.5 w-3.5" />
                <span>History</span>
              </button>
            </div>

            {path && (
              <div
                className={mobileTab === "path" ? "block" : "hidden lg:block"}
              >
                <LearningPathMiniCards
                  data={path}
                  roadmap={roadmap}
                  displayTitles={displayTitles}
                  activeTrack={activeTrack}
                  setActiveTrack={handleSwitchTrack}
                />
              </div>
            )}
          </div>

          {/* RIGHT PANEL */}
          <div className="flex flex-col gap-5 sm:gap-6 lg:col-span-4">
            <div className={mobileTab === "path" ? "block" : "hidden lg:block"}>
              <MilestonesSlimCard roadmap={roadmap} isHardView={isHardView} />
            </div>

            {/* <div
              className={
                mobileTab === "skills"
                  ? "flex flex-col gap-5"
                  : "hidden lg:flex lg:flex-col lg:gap-6"
              }
            >
              <VocabLadderHubCard ladder={ladder} />
            </div> */}

            <div
              className={mobileTab === "history" ? "block" : "hidden lg:block"}
            >
              <PastActivitySlimList
                courseId={courseId}
                lessons={lessons}
                activeOrderIndex={activeOrderIndex}
                getLessonHref={getLessonHref}
                getVocabHref={getVocabHref}
                getBossHref={getBossHref}
                displayTitles={displayTitles}
                onLaunchSpriteExercise={() => {
                  openChat({ tab: "briefing" });
                }}
              />
            </div>
          </div>
        </div>
      </main>

      {user?.id && (
        <SpriteChat
          userId={user.id}
          initialContext={{
            userName: user?.firstName || user?.username || "Student",
            nativeLang: currentTrackData?.nativeLanguage || "English",
            targetLang: currentTrackData?.targetLanguage || "French",
            currentLessonTitle:
              (currentFocus?.data as any)?.title ||
              `Spoon ${(currentFocus?.data as any)?.orderIndex || 1}`,
            currentFocusType: (currentFocus?.type ?? null) as any,
            wakeCycleKey:
              currentFocus?.type === "BOSS"
                ? `boss-${
                    (bossDue as any)?.milestoneIndex ??
                    (bossDue as any)?.bossStage?.milestoneIndex ??
                    Math.ceil(completedLessonsCount / 3)
                  }`
                : currentFocus?.type === "SHEET" && sheetDue?.sheetTouch
                  ? `sheet-${sheetDue.sheetTouch.sheetId}-${sheetDue.sheetTouch.touch}`
                  : `spoon-${
                      (currentFocus?.data as any)?.orderIndex ??
                      completedLessonsCount + 1
                    }`,
            activeStepHref: isTrialComplete
              ? "/#pricing"
              : currentFocus?.type === "BOSS" && bossDue
                ? isBossUnlocked
                  ? getBossHref(
                      (bossDue as any)?.bossStage?.id ??
                        (bossDue as any)?.id ??
                        courseId,
                    )
                  : "/conversation"
                : currentFocus?.type === "SHEET" && sheetDue?.sheetTouch
                  ? getSheetTouchHref(
                      sheetDue.sheetTouch.sheetId,
                      sheetDue.sheetTouch.touch,
                    )
                  : currentFocus?.type === "BRIDGE" && vocabDue
                    ? getVocabHref(
                        (vocabDue as any)?.bridge?.id ?? (vocabDue as any)?.id,
                      )
                    : nextLesson
                      ? getLessonHref(nextLesson.id)
                      : undefined,
            activeStepLabel: isTrialComplete
              ? "Unlock Beta Founder"
              : currentFocus?.type === "BOSS"
                ? isBossUnlocked
                  ? "Challenge Boss Stage"
                  : "Unlock Boss: Start 3-Min AI Chat"
                : currentFocus?.type === "SHEET" && sheetDue?.sheetTouch
                  ? `Start Verb Sheet: ${sheetDue.sheetTouch.verb} (Part ${sheetDue.sheetTouch.touch})`
                  : currentFocus?.type === "BRIDGE"
                    ? "Complete Vocab Bridge"
                    : `Start Spoon ${
                        (nextLesson as any)?.orderIndex ??
                        completedLessonsCount + 1
                      }`,
            topWord: path?.matrixStats?.topWord || null,
            topPhrase: path?.matrixStats?.topPhrase || null,
            recentWords: path?.matrixStats?.recentWords || [],
            avgPronunciation: path?.matrixStats?.avgPronunciation || 0,
          }}
        />
      )}
    </div>
  );
}