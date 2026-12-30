// components/learning-hub/learning-mini-path-cards.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  ArrowRight,
  Check,
  Swords,
  Zap,
  Sparkles,
  Crown,
  Flame,
  Shield,
  Loader2,
  Scroll,
  Trophy,
  Mic,
} from "lucide-react";
import {
  MAX_COURSE_MILESTONES,
  MAX_COURSE_SPOONS,
} from "@/lib/foundation/curriculum-limits";
import type { LearningPathData } from "@/app/actions/get-learning-path";
import type {
  CurriculumRoadmapData,
  RoadmapMilestoneItem,
} from "@/lib/curriculum/get-curriculum-roadmap";
import { activateHardModeTrack } from "@/lib/foundation/advance-build-chain";
import { useSprite } from "@/context/sprite-context";
import { DailyConvoTiles } from "./daily-convo-tiles";
import {
  HARD_MODE_UNLOCK_SPOON,
  HARD_NODE_3D_STYLES,
  STANDARD_NODE_3D_STYLES,
} from "./learning-hub-config";

const SHEET_NODE_3D_STYLE = {
  active:
    "border-2 border-b-[5px] border-emerald-300 border-b-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 text-white shadow-lg shadow-emerald-500/35",
  done: "border-2 border-b-4 border-emerald-300 border-b-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-500 text-white shadow-sm",
  locked:
    "border-2 border-b-4 border-slate-200 border-b-slate-300 bg-slate-100 text-slate-400",
  pedestalActive: "bg-emerald-400/50",
  pedestalDone: "bg-emerald-300/60",
  pedestalLocked: "bg-slate-200/70",
  halo: "bg-emerald-400/40",
  labelColor: "text-emerald-700",
} as const;

const HARD_SHEET_NODE_3D_STYLE = {
  active:
    "border-2 border-b-[5px] border-emerald-300 border-b-emerald-900 bg-gradient-to-b from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/35",
  done: "border-2 border-b-4 border-emerald-400/60 border-b-emerald-900 bg-gradient-to-b from-emerald-500 to-teal-700 text-white shadow-sm",
  locked:
    "border-2 border-b-4 border-zinc-700 border-b-zinc-950 bg-zinc-800 text-zinc-500",
  pedestalActive: "bg-emerald-400/40",
  pedestalDone: "bg-emerald-600/40",
  pedestalLocked: "bg-zinc-800",
  halo: "bg-emerald-400/35",
  labelColor: "text-emerald-300",
} as const;

export function LearningPathMiniCards({
  data,
  roadmap = null,
  activeTrack,
  setActiveTrack,
}: {
  data: LearningPathData;
  roadmap?: CurriculumRoadmapData | null;
  displayTitles?: Map<string, string>;
  activeTrack: "STANDARD" | "HARD";
  setActiveTrack: (track: "STANDARD" | "HARD") => void;
}) {
  const router = useRouter();
  const { openChat, spriteName, setLiveTask } = useSprite();
  const [isActivatingHardMode, setIsActivatingHardMode] = useState(false);

  const standardTrack = data.standardTrack;
  const hardTrack = data.hardTrack;

  if (!standardTrack) return null;

  const completedStandardSpoonsCount = standardTrack.lessons.filter((l) =>
    Boolean(l.completedAt),
  ).length;

  const hardModeUnlocked =
    completedStandardSpoonsCount >= HARD_MODE_UNLOCK_SPOON;

  const isHardView = activeTrack === "HARD" && hardModeUnlocked;

  const currentTrackData = isHardView && hardTrack ? hardTrack : standardTrack;
  const nodeStyles = {
    ...(isHardView ? HARD_NODE_3D_STYLES : STANDARD_NODE_3D_STYLES),
    SHEET: isHardView ? HARD_SHEET_NODE_3D_STYLE : SHEET_NODE_3D_STYLE,
  };

  const currentFocus = currentTrackData.currentFocus;
  const lessons = currentTrackData.lessons;
  const courseId = currentTrackData.courseId;

  const totalMilestonesCount = roadmap?.totalMilestones || MAX_COURSE_MILESTONES;

  const isStandardTrackComplete =
    !isHardView &&
    currentFocus === null &&
    (completedStandardSpoonsCount >= MAX_COURSE_SPOONS ||
      (roadmap !== null &&
        roadmap.totalMilestones > 0 &&
        roadmap.standardCompletedCount >= roadmap.totalMilestones));

  const lastLessonOrder = lessons[lessons.length - 1]?.orderIndex ?? 1;
  const activeOrderIndex =
    currentFocus?.data.orderIndex ??
    (isStandardTrackComplete ? lastLessonOrder : 1);
  const milestoneNum = Math.ceil(activeOrderIndex / 3);

  const roadmapItems = roadmap?.items ?? [];
  const getRoadmapStatus = (item: RoadmapMilestoneItem) =>
    isHardView ? item.hardStatus : item.standardStatus;

  const activeRoadmapIdx = roadmapItems.findIndex(
    (i) =>
      getRoadmapStatus(i) === "BOSS_READY" ||
      getRoadmapStatus(i) === "IN_PROGRESS",
  );
  const firstUpcomingRoadmapIdx = roadmapItems.findIndex(
    (i) => getRoadmapStatus(i) === "UPCOMING",
  );
  const currentRoadmapIdx =
    roadmapItems.length > 0
      ? activeRoadmapIdx !== -1
        ? activeRoadmapIdx
        : firstUpcomingRoadmapIdx !== -1
          ? firstUpcomingRoadmapIdx
          : roadmapItems.length - 1
      : -1;

  const currentRoadmapItem =
    currentRoadmapIdx >= 0 ? roadmapItems[currentRoadmapIdx] : null;
  const titleMilestoneNum =
    currentRoadmapIdx >= 0 ? currentRoadmapIdx + 1 : milestoneNum;
  const milestoneTopic = currentRoadmapItem?.topic ?? null;

  const unitStartOrder = (milestoneNum - 1) * 3 + 1;
  const unitSpoonNumbers = [
    unitStartOrder,
    unitStartOrder + 1,
    unitStartOrder + 2,
  ];

  const hardModePct = Math.min(
    100,
    Math.round((completedStandardSpoonsCount / HARD_MODE_UNLOCK_SPOON) * 100),
  );

  const handleActivateHardMode = async () => {
    if (isActivatingHardMode) return;
    setIsActivatingHardMode(true);

    setLiveTask({
      taskId: `hard-mode-init-${Date.now()}`,
      taskType: "SPOON_GENERATION",
      status: "BUILDING",
      label: "Hard Mode Spoon IV",
      updatedAt: new Date().toISOString(),
    });

    openChat({
      tab: "session",
      prompt: `I just activated Hard Mode! Tell me how Hard Mode Parts IV, V, and VI work while you set up my Hard Spoon IV.`,
    });

    const res = await activateHardModeTrack(standardTrack.courseId);
    setIsActivatingHardMode(false);

    if (res.ok) {
      router.refresh();
    }
  };

  type MapNode = {
    id: string;
    kind: "SPOON" | "BRIDGE" | "SHEET" | "BOSS";
    label: string;
    subLabel: string;
    isDone: boolean;
    isCurrent: boolean;
    href?: string;
  };

  const mapNodes: MapNode[] = [];
  let hasUnitSheets = false;

  unitSpoonNumbers.forEach((dbSpoonNum, idx) => {
    const roman = isHardView
      ? idx === 0
        ? "IV"
        : idx === 1
          ? "V"
          : "VI"
      : idx === 0
        ? "I"
        : idx === 1
          ? "II"
          : "III";

    const matched = lessons.find((l) => l.orderIndex === dbSpoonNum);
    const spoonDone = Boolean(matched?.completedAt);
    const bridgeDone = Boolean(
      matched?.bridge?.passed || matched?.bridge?.completedAt,
    );
    const sheetTouch = matched?.sheetTouch ?? null;
    const sheetDone = Boolean(sheetTouch?.passed);

    const isSpoonCurrent =
      currentFocus?.type === "SPOON" && activeOrderIndex === dbSpoonNum;
    const isBridgeCurrent =
      currentFocus?.type === "BRIDGE" && activeOrderIndex === dbSpoonNum;
    const isSheetCurrent =
      currentFocus?.type === "SHEET" && activeOrderIndex === dbSpoonNum;

    mapNodes.push({
      id: `spoon-${dbSpoonNum}`,
      kind: "SPOON",
      label: roman,
      subLabel: isHardView ? `Hard ${roman}` : `Spoon ${roman}`,
      isDone: spoonDone,
      isCurrent: isSpoonCurrent,
      href:
        (spoonDone || isSpoonCurrent) && matched
          ? `/foundation/${matched.id}/${courseId}`
          : undefined,
    });

    mapNodes.push({
      id: `bridge-${dbSpoonNum}`,
      kind: "BRIDGE",
      label: "⚡",
      subLabel: `Bridge ${roman}`,
      isDone: bridgeDone,
      isCurrent: isBridgeCurrent,
      href:
        (bridgeDone || isBridgeCurrent) && matched?.bridge
          ? `/foundation/vocab/${matched.bridge.id}`
          : undefined,
    });

    if (sheetTouch) {
      hasUnitSheets = true;
      const touchLabel =
        idx === 0 ? "Singulars" : idx === 1 ? "Plurals" : "Full Sheet";
      mapNodes.push({
        id: `sheet-${dbSpoonNum}`,
        kind: "SHEET",
        label: `T${sheetTouch.touch}`,
        subLabel: `${sheetTouch.verb}: ${touchLabel}`,
        isDone: sheetDone,
        isCurrent: isSheetCurrent,
        href:
          sheetDone || isSheetCurrent
            ? `/sheets/${sheetTouch.sheetId}?touch=${sheetTouch.touch}&from=hub`
            : undefined,
      });
    }
  });

  const isBossCurrent =
    currentFocus?.type === "BOSS" &&
    Math.ceil(activeOrderIndex / 3) === milestoneNum;
  const bossLesson = lessons.find((l) => l.orderIndex === unitSpoonNumbers[2]);
  const isBossFreestyleUnlocked =
    (bossLesson?.bossStage as any)?.freestyleUnlocked ?? true;

  mapNodes.push({
    id: `boss-${milestoneNum}`,
    kind: "BOSS",
    label: "Boss",
    subLabel: isHardView ? "Hard Boss" : "Milestone Boss",
    isDone: Boolean(bossLesson?.bossStage?.passed),
    isCurrent: isBossCurrent,
    href:
      isBossCurrent && bossLesson?.bossStage
        ? isBossFreestyleUnlocked
          ? `/foundation/boss/${bossLesson.bossStage.id}`
          : "/conversation"
        : undefined,
  });

  const currentIdx = Math.max(
    0,
    mapNodes.findIndex((n) => n.isCurrent),
  );
  const trackProgressPct = Math.round(
    (currentIdx / Math.max(1, mapNodes.length - 1)) * 100,
  );
  const trackInset = `${50 / mapNodes.length}%`;

  return (
    <div
      className={`flex h-full flex-col justify-between gap-5 overflow-hidden rounded-3xl border-2 border-b-[5px] p-5 shadow-sm transition-all duration-500 sm:p-6 ${
        isHardView
          ? "border-zinc-800 border-b-zinc-950 bg-zinc-900 text-zinc-100"
          : "border-slate-200/90 border-b-slate-300 bg-white text-slate-900 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-zinc-100"
      }`}
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-b-2 text-white shadow-2xs ${
              isHardView
                ? "border-rose-900 bg-gradient-to-b from-rose-500 to-red-700"
                : isStandardTrackComplete
                  ? "border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600"
                  : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600"
            }`}
          >
            {isHardView ? (
              <Flame className="h-4 w-4 fill-amber-300 text-amber-300" />
            ) : isStandardTrackComplete ? (
              <Trophy className="h-4 w-4 text-amber-200" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-black tracking-wider uppercase ${
                  isHardView
                    ? "bg-rose-500/20 text-rose-300"
                    : isStandardTrackComplete
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "bg-blue-50 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300"
                }`}
              >
                {isHardView
                  ? `🔥 Hard Mode · Milestone ${titleMilestoneNum} (Parts IV–VI)`
                  : isStandardTrackComplete
                    ? `Standard Track Complete · ${totalMilestonesCount}/${totalMilestonesCount}`
                    : `Milestone ${titleMilestoneNum}`}
              </span>

              {!isStandardTrackComplete && (
                <div className="hidden items-center gap-2 text-[10px] font-extrabold md:flex">
                  <span
                    className={`inline-flex items-center gap-1 ${
                      isHardView
                        ? "text-rose-400"
                        : "text-blue-600 dark:text-sky-400"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isHardView ? "bg-rose-500" : "bg-blue-500"
                      }`}
                    />
                    {isHardView ? "Hard Spoon" : "Spoon"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      isHardView
                        ? "text-fuchsia-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isHardView ? "bg-fuchsia-400" : "bg-amber-400"
                      }`}
                    />
                    Vocab
                  </span>
                  {hasUnitSheets && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Sheet
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 ${
                      isHardView
                        ? "text-amber-300"
                        : "text-purple-600 dark:text-purple-400"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isHardView ? "bg-amber-400" : "bg-purple-500"
                      }`}
                    />
                    Boss
                  </span>
                </div>
              )}
            </div>

            {isStandardTrackComplete ? (
              <h3 className="mt-1 truncate text-sm font-black tracking-tight text-slate-900 sm:text-base dark:text-zinc-100">
                Standard Course Mastered!
              </h3>
            ) : (
              milestoneTopic && (
                <h3
                  className={`mt-1 truncate text-sm font-black tracking-tight sm:text-base ${
                    isHardView
                      ? "text-zinc-100"
                      : "text-slate-900 dark:text-zinc-100"
                  }`}
                  title={milestoneTopic}
                >
                  {milestoneTopic}
                </h3>
              )
            )}

            <p className="truncate text-[11px] font-semibold text-slate-400 dark:text-zinc-500">
              {isHardView
                ? "Master Parts IV, V & VI in Hard Mode to challenge the Hard Boss"
                : isStandardTrackComplete
                  ? `All ${totalMilestonesCount} Standard Milestones complete — continue in Hard Mode or replay any unit`
                  : hasUnitSheets
                    ? "Complete each blue Spoon, amber Bridge & green Verb Sheet to unlock the Milestone Boss"
                    : "Complete each blue Spoon & amber Vocab Bridge to unlock the Milestone Boss"}
            </p>
          </div>
        </div>

        {hardModeUnlocked ? (
          <div
            className={`inline-flex shrink-0 items-center gap-1 self-start rounded-2xl p-1 sm:self-center ${
              isHardView
                ? "border border-zinc-800 bg-zinc-950"
                : "border border-slate-200 bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950"
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTrack("STANDARD")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-black whitespace-nowrap transition ${
                !isHardView
                  ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Shield className="h-3 w-3" />
              <span>Standard</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTrack("HARD")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-black whitespace-nowrap transition ${
                isHardView
                  ? "border-b-2 border-red-950 bg-gradient-to-r from-rose-500 via-red-600 to-amber-500 text-white shadow-md shadow-rose-500/30"
                  : "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              }`}
            >
              <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              <span>Hard Mode</span>
            </button>
          </div>
        ) : (
          <div
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-slate-50 px-3.5 py-1.5 text-[11px] font-black text-slate-600 ring-1 ring-slate-200/80 dark:bg-zinc-950 dark:text-zinc-300 dark:ring-zinc-800"
            title="Unlock Hard Mode Gauntlet at Spoon 30!"
          >
            <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
            <span>
              Hard Mode: {completedStandardSpoonsCount}/{HARD_MODE_UNLOCK_SPOON}{" "}
              Spoons
            </span>
            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-amber-400 to-purple-600"
                style={{ width: `${hardModePct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {isHardView && !hardTrack ? (
        <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950/70 p-7 text-center shadow-inner">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-b-4 border-rose-900 bg-gradient-to-b from-rose-500 to-red-700 text-white shadow-lg">
            <Flame className="h-7 w-7 fill-amber-300 text-amber-300" />
          </div>
          <h4 className="text-xl font-black text-white sm:text-2xl">
            Ready for Hard Mode (Parts IV, V &amp; VI)?
          </h4>
          <p className="mx-auto mt-1.5 max-w-lg text-xs font-medium leading-relaxed text-zinc-400 sm:text-sm">
            You conquered all 30 Standard Spoons! Hard Mode starts back at{" "}
            <strong className="text-amber-300">Hard Spoon IV</strong>—revisiting
            each unit for{" "}
            <strong className="text-rose-300">Parts IV, V, and VI</strong> with
            longer sentences, faster native audio, and deeper idioms.
          </p>

          <button
            type="button"
            disabled={isActivatingHardMode}
            onClick={handleActivateHardMode}
            className="mt-5 inline-flex items-center gap-2.5 rounded-2xl border-b-4 border-red-950 bg-gradient-to-r from-rose-500 via-red-600 to-amber-500 px-8 py-3.5 text-sm font-black text-white shadow-xl shadow-rose-600/30 transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 disabled:opacity-60"
          >
            {isActivatingHardMode ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{spriteName} is Setting Up Hard Mode...</span>
              </>
            ) : (
              <>
                <Flame className="h-4 w-4 fill-amber-300 text-amber-300" />
                <span>Activate Hard Mode · Start Hard Spoon IV</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      ) : isStandardTrackComplete ? (
        <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-b from-emerald-50/70 via-teal-50/35 to-white p-4 sm:p-5 dark:border-emerald-500/25 dark:from-emerald-950/25 dark:via-zinc-950 dark:to-zinc-950">
          {/* 100% Mastered Progress Strip */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-black text-emerald-900 dark:text-emerald-200">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-2xs">
                <Check className="h-3 w-3 stroke-[3.5]" />
              </span>
              <span>
                {totalMilestonesCount}/{totalMilestonesCount} Milestones ·{" "}
                {completedStandardSpoonsCount} Spoons Done
              </span>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-emerald-700 uppercase dark:bg-emerald-500/20 dark:text-emerald-300">
              100% Complete
            </span>
          </div>

          <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-emerald-200/70 dark:bg-zinc-800">
            <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-500 to-sky-500" />
          </div>

          {/* Next-Step Action Tiles (Stacked rows on mobile, 3-up Bento cards on desktop) */}
          <div
            className={`grid grid-cols-1 gap-2.5 ${
              hardModeUnlocked ? "sm:grid-cols-3" : "sm:grid-cols-2"
            }`}
          >
            {hardModeUnlocked && (
              <button
                type="button"
                onClick={() => setActiveTrack("HARD")}
                className="group flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-b-4 border-rose-200/90 border-b-rose-300 bg-white p-3.5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md active:translate-y-0.5 active:border-b-2 sm:flex-col sm:items-stretch sm:gap-3 sm:p-4 dark:border-rose-500/30 dark:border-b-rose-900 dark:bg-zinc-900"
              >
                <div className="flex min-w-0 items-center gap-3 sm:justify-between">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-b-2 border-red-900 bg-gradient-to-b from-rose-500 to-red-600 text-white shadow-2xs">
                    <Flame className="h-5 w-5 fill-amber-300 text-amber-300" />
                  </span>
                  <div className="min-w-0 sm:hidden">
                    <p className="truncate text-sm font-black text-slate-900 dark:text-white">
                      Hard Mode
                    </p>
                    <p className="truncate text-xs font-semibold text-slate-500 dark:text-zinc-400">
                      Parts IV–VI · Faster audio
                    </p>
                  </div>
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-rose-500 transition-transform group-hover:translate-x-0.5 sm:block" />
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-rose-500 transition-transform group-hover:translate-x-0.5 sm:hidden" />
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-sm font-black text-slate-900 dark:text-white">
                    Hard Mode
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    Parts IV–VI · Faster audio
                  </p>
                </div>
              </button>
            )}

            <Link
              href="/sheets"
              className="group flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-b-4 border-emerald-200/90 border-b-emerald-300 bg-white p-3.5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md active:translate-y-0.5 active:border-b-2 sm:flex-col sm:items-stretch sm:gap-3 sm:p-4 dark:border-emerald-500/30 dark:border-b-emerald-900 dark:bg-zinc-900"
            >
              <div className="flex min-w-0 items-center gap-3 sm:justify-between">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 text-white shadow-2xs">
                  <Scroll className="h-5 w-5" />
                </span>
                <div className="min-w-0 sm:hidden">
                  <p className="truncate text-sm font-black text-slate-900 dark:text-white">
                    Verb Sheets
                  </p>
                  <p className="truncate text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    Drills &amp; AI Whiteboard
                  </p>
                </div>
                <ArrowRight className="hidden h-4 w-4 shrink-0 text-emerald-600 transition-transform group-hover:translate-x-0.5 sm:block" />
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-emerald-600 transition-transform group-hover:translate-x-0.5 sm:hidden" />
              <div className="hidden min-w-0 sm:block">
                <p className="truncate text-sm font-black text-slate-900 dark:text-white">
                  Verb Sheets
                </p>
                <p className="mt-0.5 truncate text-xs font-semibold text-slate-500 dark:text-zinc-400">
                  Drills &amp; AI Whiteboard
                </p>
              </div>
            </Link>

            <Link
              href="/conversation"
              className="group flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-b-4 border-sky-200/90 border-b-sky-300 bg-white p-3.5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md active:translate-y-0.5 active:border-b-2 sm:flex-col sm:items-stretch sm:gap-3 sm:p-4 dark:border-sky-500/30 dark:border-b-sky-900 dark:bg-zinc-900"
            >
              <div className="flex min-w-0 items-center gap-3 sm:justify-between">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs">
                  <Mic className="h-5 w-5" />
                </span>
                <div className="min-w-0 sm:hidden">
                  <p className="truncate text-sm font-black text-slate-900 dark:text-white">
                    AI Voice Arena
                  </p>
                  <p className="truncate text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    3-min live conversations
                  </p>
                </div>
                <ArrowRight className="hidden h-4 w-4 shrink-0 text-blue-600 transition-transform group-hover:translate-x-0.5 sm:block" />
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-blue-600 transition-transform group-hover:translate-x-0.5 sm:hidden" />
              <div className="hidden min-w-0 sm:block">
                <p className="truncate text-sm font-black text-slate-900 dark:text-white">
                  AI Voice Arena
                </p>
                <p className="mt-0.5 truncate text-xs font-semibold text-slate-500 dark:text-zinc-400">
                  3-min live conversations
                </p>
              </div>
            </Link>
          </div>
        </div>
      ) : (
        <div
          className={`relative overflow-x-auto rounded-2xl border px-4 pt-10 pb-5 transition-colors duration-500 ${
            isHardView
              ? "border-zinc-800 bg-zinc-950/60"
              : "border-slate-200/70 bg-gradient-to-b from-slate-50/90 via-sky-50/25 to-emerald-50/20 dark:border-zinc-800 dark:bg-zinc-950/60 dark:bg-none"
          }`}
        >
          <div
            className={`relative ${
              hasUnitSheets ? "min-w-[680px]" : "min-w-[540px]"
            }`}
          >
            <div
              className={`pointer-events-none absolute top-8 h-2.5 -translate-y-1/2 rounded-full shadow-inner ${
                isHardView ? "bg-zinc-800" : "bg-slate-200/80 dark:bg-zinc-800"
              }`}
              style={{ left: trackInset, right: trackInset }}
            >
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  isHardView
                    ? "bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400"
                    : "bg-gradient-to-r from-blue-500 via-emerald-400 to-purple-500"
                }`}
                style={{ width: `${trackProgressPct}%` }}
              />
            </div>

            <div className="relative z-10 flex items-start">
              {mapNodes.map((node) => {
                const styles = nodeStyles[node.kind];
                const buttonStyle = node.isCurrent
                  ? styles.active
                  : node.isDone
                    ? styles.done
                    : styles.locked;

                const pedestalColor = node.isCurrent
                  ? styles.pedestalActive
                  : node.isDone
                    ? styles.pedestalDone
                    : styles.pedestalLocked;

                const isBridge = node.kind === "BRIDGE";
                const isSheet = node.kind === "SHEET";
                const isBoss = node.kind === "BOSS";

                const sizeClasses = isBoss
                  ? "h-16 w-16 rounded-[1.4rem] text-base"
                  : isBridge || isSheet
                    ? "h-11 w-11 rounded-2xl text-sm"
                    : "h-14 w-14 rounded-[1.25rem] text-lg";

                const innerNodeContent = (
                  <>
                    {node.isCurrent && (
                      <span
                        className={`pointer-events-none absolute -inset-2 animate-pulse rounded-3xl blur-md ${styles.halo}`}
                      />
                    )}

                    <div className="flex h-16 items-center justify-center">
                      <div
                        className={`relative z-10 flex items-center justify-center font-black transition-all duration-150 ${sizeClasses} ${buttonStyle} ${
                          node.href
                            ? "group-hover:-translate-y-1 group-active:translate-y-1 group-active:border-b-2"
                            : ""
                        }`}
                      >
                        {isBoss ? (
                          <div className="flex flex-col items-center leading-none">
                            <Crown
                              className={`mb-0.5 h-4 w-4 ${
                                isHardView
                                  ? "fill-slate-950 text-slate-950"
                                  : "fill-amber-300 text-amber-300"
                              }`}
                            />
                            <Swords className="h-5 w-5" />
                          </div>
                        ) : isBridge ? (
                          <Zap className="h-5 w-5 fill-current" />
                        ) : isSheet ? (
                          <Scroll className="h-5 w-5" />
                        ) : (
                          <span>{node.label}</span>
                        )}

                        {node.isDone ? (
                          <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs ring-2 ring-white dark:ring-zinc-900">
                            <Check className="h-3 w-3 stroke-[3.5]" />
                          </span>
                        ) : !node.isCurrent ? (
                          <span
                            className={`absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full shadow-xs ring-1 ${
                              isHardView
                                ? "bg-zinc-900 text-zinc-500 ring-zinc-700"
                                : "bg-white text-slate-400 ring-slate-200 dark:bg-zinc-900 dark:text-zinc-500 dark:ring-zinc-700"
                            }`}
                          >
                            <Lock className="h-2.5 w-2.5" />
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div
                      className={`mt-1.5 h-2 rounded-full transition-all ${
                        isBoss ? "w-14" : isBridge || isSheet ? "w-9" : "w-12"
                      } ${pedestalColor}`}
                    />

                    <span
                      className={`mt-1.5 line-clamp-2 w-full px-0.5 text-center text-[10px] leading-tight font-extrabold tracking-tight ${
                        node.isCurrent
                          ? isHardView
                            ? "font-black text-white"
                            : "font-black text-slate-900 dark:text-white"
                          : styles.labelColor
                      }`}
                      title={node.subLabel}
                    >
                      {node.subLabel}
                    </span>
                  </>
                );

                return (
                  <div
                    key={node.id}
                    className="relative flex min-w-0 flex-1 flex-col items-center"
                  >
                    {node.isCurrent && (
                      <div className="pointer-events-none absolute inset-x-0 -top-6 z-20 flex justify-center">
                        <span
                          className={`animate-bounce rounded-full px-2.5 py-0.5 text-[9px] font-black tracking-wider uppercase shadow-md ${
                            isHardView
                              ? "bg-rose-500 text-white"
                              : isSheet
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-900 text-amber-300 dark:bg-zinc-800"
                          }`}
                        >
                          Active
                        </span>
                      </div>
                    )}

                    {node.href ? (
                      <Link
                        href={node.href}
                        className="group relative flex w-full cursor-pointer flex-col items-center focus:outline-none"
                      >
                        {innerNodeContent}
                      </Link>
                    ) : (
                      <div className="group relative flex w-full cursor-default flex-col items-center">
                        {innerNodeContent}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <DailyConvoTiles
        completedToday={(data as any)?.dailyFreestyleCount ?? 0}
        dailyMax={5}
        isHardView={isHardView}
      />
    </div>
  );
}