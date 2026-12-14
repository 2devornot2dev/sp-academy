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
} from "lucide-react";
import type { LearningPathData } from "@/app/actions/get-learning-path";
import { activateHardModeTrack } from "@/lib/foundation/advance-build-chain";
import { useSprite } from "@/context/sprite-context";
import { DailyConvoTiles } from "./daily-convo-tiles";
import {
  HARD_MODE_UNLOCK_SPOON,
  HARD_NODE_3D_STYLES,
  STANDARD_NODE_3D_STYLES,
} from "./learning-hub-config";
import { UpNextWideBanner } from "./up-next-wide-banner";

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
    "border-2 border-b-4 border-slate-700 border-b-slate-900 bg-slate-800 text-slate-500",
  pedestalActive: "bg-emerald-400/40",
  pedestalDone: "bg-emerald-600/40",
  pedestalLocked: "bg-slate-800",
  halo: "bg-emerald-400/35",
  labelColor: "text-emerald-300",
} as const;

export function LearningPathMiniCards({
  data,
  displayTitles,
  activeTrack,
  setActiveTrack,
}: {
  data: LearningPathData;
  displayTitles?: Map<string, string>;
  activeTrack: "STANDARD" | "HARD";
  setActiveTrack: (track: "STANDARD" | "HARD") => void;
}) {
  const router = useRouter();
  const { openChat, spriteName, setLiveTask } = useSprite();

  const standardTrack = data.standardTrack;
  const hardTrack = data.hardTrack;

  if (!standardTrack) return null;

  const completedStandardSpoonsCount = standardTrack.lessons.filter((l) =>
    Boolean(l.completedAt),
  ).length;

  const hardModeUnlocked =
    completedStandardSpoonsCount >= HARD_MODE_UNLOCK_SPOON;

  const [isActivatingHardMode, setIsActivatingHardMode] = useState(false);

  const isHardView = activeTrack === "HARD" && hardModeUnlocked;

  const currentTrackData = isHardView && hardTrack ? hardTrack : standardTrack;
  const nodeStyles = {
    ...(isHardView ? HARD_NODE_3D_STYLES : STANDARD_NODE_3D_STYLES),
    SHEET: isHardView ? HARD_SHEET_NODE_3D_STYLE : SHEET_NODE_3D_STYLE,
  };

  const currentFocus = currentTrackData.currentFocus;
  const nextLocked = currentTrackData.nextLocked;
  const lessons = currentTrackData.lessons;
  const courseId = currentTrackData.courseId;

  const activeOrderIndex = currentFocus?.data.orderIndex ?? 1;
  const milestoneNum = Math.ceil(activeOrderIndex / 3);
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
      label: "Hard Mode Spoon 1 (Part IV)",
      updatedAt: new Date().toISOString(),
    });

    openChat({
      tab: "session",
      prompt: `I just activated Hard Mode! Tell me how Hard Mode Parts IV, V, and VI work while you set up my Hard Spoon 1.`,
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
      label: `${dbSpoonNum}`,
      subLabel: isHardView ? `Hard ${dbSpoonNum}` : `Spoon ${dbSpoonNum}`,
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
      subLabel: `Bridge ${dbSpoonNum}`,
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
    label: `B${milestoneNum}`,
    subLabel: isHardView ? `Hard Boss ${milestoneNum}` : `Boss ${milestoneNum}`,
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

  // Half a column: puts the track's ends on the first and last node centers
  const trackInset = `${50 / mapNodes.length}%`;

  return (
    <div
      className={`flex h-full flex-col justify-between gap-5 overflow-hidden rounded-[2rem] p-6 shadow-sm transition-all duration-500 sm:p-7 ${
        isHardView
          ? "bg-slate-950 text-white ring-2 ring-rose-500/40 shadow-2xl shadow-rose-950/30"
          : "bg-white text-slate-900 ring-1 ring-slate-200/70"
      }`}
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm ${
              isHardView
                ? "border-b-2 border-rose-900 bg-gradient-to-b from-rose-500 to-red-700"
                : "bg-gradient-to-b from-sky-400 to-blue-600"
            }`}
          >
            {isHardView ? (
              <Flame className="h-4 w-4 fill-amber-300 text-amber-300" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3
                className={`text-xs font-black tracking-wider uppercase ${
                  isHardView ? "text-rose-200" : "text-slate-900"
                }`}
              >
                {isHardView
                  ? `🔥 Hard Mode · Unit ${milestoneNum} (Parts IV–VI)`
                  : `Unit ${milestoneNum} Adventure Map`}
              </h3>

              {/* 4-Color Legend: Blue Spoon · Amber Vocab · Emerald Sheet · Purple Boss */}
              <div className="hidden items-center gap-2 text-[10px] font-extrabold md:flex">
                <span
                  className={`inline-flex items-center gap-1 ${
                    isHardView ? "text-rose-400" : "text-blue-600"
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
                    isHardView ? "text-fuchsia-400" : "text-amber-600"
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
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Sheet
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 ${
                    isHardView ? "text-amber-300" : "text-purple-600"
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
            </div>
            <p className="truncate text-[11px] font-semibold text-slate-400">
              {isHardView
                ? `Master Parts IV, V & VI in Hard Mode to challenge Hard Boss ${milestoneNum}`
                : hasUnitSheets
                  ? `Complete each blue Spoon, amber Bridge & green Verb Sheet to unlock Boss ${milestoneNum}`
                  : `Complete each blue Spoon & amber Vocab Bridge to unlock Boss ${milestoneNum}`}
            </p>
          </div>
        </div>

        {hardModeUnlocked ? (
          <div
            className={`inline-flex shrink-0 items-center gap-1 self-start rounded-2xl p-1 sm:self-center ${
              isHardView
                ? "border border-white/10 bg-slate-900"
                : "border border-slate-200 bg-slate-100"
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTrack("STANDARD")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-black whitespace-nowrap transition ${
                !isHardView
                  ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                  : "text-slate-400 hover:text-white"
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
                  : "text-rose-600 hover:bg-rose-50"
              }`}
            >
              <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              <span>Hard Mode</span>
            </button>
          </div>
        ) : (
          <div
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-slate-50 px-3.5 py-1.5 text-[11px] font-black text-slate-600 ring-1 ring-slate-200/80"
            title="Unlock Hard Mode Gauntlet at Spoon 30!"
          >
            <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
            <span>
              Hard Mode: {completedStandardSpoonsCount}/{HARD_MODE_UNLOCK_SPOON}{" "}
              Spoons
            </span>
            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-amber-400 to-purple-600"
                style={{ width: `${hardModePct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {isHardView && !hardTrack ? (
        <div className="relative overflow-hidden rounded-3xl border-2 border-rose-500/40 bg-gradient-to-br from-rose-950/60 via-slate-900 to-amber-950/40 p-7 text-center shadow-inner">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-b-4 border-rose-900 bg-gradient-to-b from-rose-500 to-red-700 text-white shadow-lg">
            <Flame className="h-7 w-7 fill-amber-300 text-amber-300" />
          </div>
          <h4 className="text-xl font-black text-white sm:text-2xl">
            Ready for Hard Mode (Parts IV, V &amp; VI)?
          </h4>
          <p className="mx-auto mt-1.5 max-w-lg text-xs font-medium leading-relaxed text-slate-300 sm:text-sm">
            You conquered all 30 Standard Spoons! Hard Mode starts back at{" "}
            <strong className="text-amber-300">Hard Spoon 1</strong>—revisiting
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
                <span>Activate Hard Mode · Start Hard Spoon 1</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      ) : (
        <div
          className={`relative overflow-x-auto rounded-3xl px-4 pt-10 pb-5 ring-1 transition-colors duration-500 ${
            isHardView
              ? "bg-gradient-to-b from-slate-900 via-rose-950/35 to-slate-900 ring-rose-500/25"
              : "bg-gradient-to-b from-slate-50/90 via-sky-50/25 to-emerald-50/20 ring-slate-100"
          }`}
        >
          <div
            className={`relative ${
              hasUnitSheets ? "min-w-[680px]" : "min-w-[540px]"
            }`}
          >
            {/* top-8 = middle of the h-16 node slot */}
            <div
              className={`pointer-events-none absolute top-8 h-2.5 -translate-y-1/2 rounded-full shadow-inner ${
                isHardView ? "bg-slate-800" : "bg-slate-200/80"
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

                    {/* Same-height slot so every node shares one center line */}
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
                          <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs ring-2 ring-white">
                            <Check className="h-3 w-3 stroke-[3.5]" />
                          </span>
                        ) : !node.isCurrent ? (
                          <span
                            className={`absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full shadow-xs ring-1 ${
                              isHardView
                                ? "bg-slate-900 text-slate-500 ring-slate-700"
                                : "bg-white text-slate-400 ring-slate-200"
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
                            : "font-black text-slate-900"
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
                                : "bg-slate-900 text-amber-300"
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

      {/* 5 Daily 3-Min AI Convos */}
      <DailyConvoTiles
        completedToday={(data as any)?.dailyFreestyleCount ?? 0}
        dailyMax={5}
        isHardView={isHardView}
      />

      {isHardView && !hardTrack ? null : nextLocked ? (
        nextLocked.type === "SHEET" && nextLocked.data.sheetTouch ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 px-4 py-3 text-emerald-950">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-2xs">
                <Scroll className="h-4 w-4" />
              </div>
              <div>
                <span className="block text-[10px] font-black tracking-wider text-emerald-700 uppercase">
                  Up Next • Verb Sheet Touch {nextLocked.data.sheetTouch.touch} of 3
                </span>
                <p className="text-xs font-black text-slate-900">
                  {nextLocked.data.sheetTouch.verb} (
                  {nextLocked.data.sheetTouch.touch === 1
                    ? "Singulars"
                    : nextLocked.data.sheetTouch.touch === 2
                      ? "Plurals"
                      : "Full Sheet & AI Review"}
                  )
                </p>
              </div>
            </div>
            <Lock className="h-4 w-4 shrink-0 text-emerald-600/60" />
          </div>
        ) : (
          <UpNextWideBanner
            type={nextLocked.type as "SPOON" | "BRIDGE" | "BOSS"}
            lesson={nextLocked.data}
            milestoneNum={milestoneNum}
            isHardView={isHardView}
            displayTitles={displayTitles}
          />
        )
      ) : null}
    </div>
  );
}