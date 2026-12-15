// components/sheets/sheet-primary-hero.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Headphones,
  Loader2,
  Lock,
  Quote,
} from "lucide-react";
import type { UserSheets } from "@/app/actions/spoon-sheet-actions";
import { Reveal } from "@/components/ui/misc/reveal";

type SheetItem = UserSheets[number];

const IMAGE_PANEL_MASK =
  "md:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)]";

export function formatOneWordCategory(sheet: SheetItem): string {
  if (sheet.type === "BOOK") {
    const raw = (sheet.bookMeta?.category || "Story").trim();
    if (raw.toUpperCase() === "EDU" || raw.toUpperCase() === "EDUCATION") {
      return "EDU";
    }
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  }
  const raw = (sheet.verbMeta?.category || "CORE").trim();
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

export function extractSheetDisplayInfo(sheet: SheetItem) {
  const contentObj = (sheet.content ?? {}) as {
    summary?: string;
    meta?: { tense?: string };
    verbIntros?: Array<{
      verb?: string;
      meaning?: string;
      whenToUse?: string;
      exampleTarget?: string;
      exampleNative?: string;
    }>;
  };

  const category = formatOneWordCategory(sheet);
  const tense =
    sheet.verbMeta?.tense ||
    contentObj.meta?.tense ||
    (sheet.type === "VERBS" ? "Présent" : sheet.bookMeta?.levelBand || "Story");

  const intros = Array.isArray(contentObj.verbIntros)
    ? contentObj.verbIntros
    : [];

  const rawMeanings = sheet.verbMeta?.meanings?.length
    ? sheet.verbMeta.meanings
    : intros.map((i) => i.meaning).filter((m): m is string => Boolean(m));

  const cleanMeanings = Array.from(
    new Set(
      rawMeanings
        .map((m) => m.replace(/\s*\([^)]*\)/g, "").trim())
        .filter(Boolean),
    ),
  );

  const headline =
    sheet.type === "VERBS" && sheet.targets.length > 0
      ? sheet.targets.join(" & ")
      : sheet.title;

  const summary =
    sheet.summary ||
    contentObj.summary ||
    (sheet.type === "BOOK"
      ? "Read the illustrated story, review key vocabulary, and complete comprehension drills with your AI coach."
      : `Master ${sheet.targets.join(" & ")} with conjugation tables, 12 fill-in-the-blank drills, and 1-on-1 AI coaching.`);

  return {
    category,
    tense,
    headline,
    meanings: cleanMeanings,
    intros,
    summary,
  };
}

export function SheetPrimaryHero({
  sheet,
  userResult,
  isCompleted,
}: {
  sheet: SheetItem;
  userResult: any;
  isCompleted: boolean;
}) {
  const [activeVerbIdx, setActiveVerbIdx] = useState(0);

  useEffect(() => {
    setActiveVerbIdx(0);
  }, [sheet.id]);

  const isBook = sheet.type === "BOOK";
  const isReady = sheet.status === "READY";
  const { category, tense, headline, meanings, intros, summary } =
    extractSheetDisplayInfo(sheet);

  const switcherItems =
    intros.length > 1
      ? intros.map((i, idx) => ({
          label: i.verb || `${headline} (${idx === 0 ? "Singulier" : "Pluriel"})`,
        }))
      : sheet.targets.map((v) => ({ label: v }));

  const verbCount = Math.max(switcherItems.length, 1);
  const safeIdx = activeVerbIdx % verbCount;

  const coverUrl =
    sheet.coverImages?.[safeIdx] || sheet.coverImages?.[0] || null;
  const activeIntro = intros[safeIdx] || intros[0] || null;

  const resJson = (userResult?.result ?? {}) as {
    answers?: Record<string, string>;
    aiShared?: boolean;
    photoVerified?: boolean;
    photoScore?: number;
    photoTotal?: number;
    digitalScore?: number;
    digitalTotal?: number;
  };

  const drillsDone = Boolean(
    userResult?.drillsCompleted ||
      resJson.aiShared ||
      Object.keys(resJson.answers || {}).length > 0 ||
      isCompleted,
  );
  const aiDone = Boolean(
    userResult?.aiReviewCompleted || resJson.aiShared || isCompleted,
  );
  const photoDone = Boolean(
    userResult?.photoVerified || resJson.photoVerified,
  );

  const score = resJson.photoScore ?? resJson.digitalScore;
  const total = resJson.photoTotal ?? resJson.digitalTotal;

  const access = (sheet as any).sheetAccess as
    | {
        isPathLocked: boolean;
        maxUnlockedTouch: 0 | 1 | 2 | 3;
        touch1Done: boolean;
        touch2Done: boolean;
        isFullyCompleted: boolean;
        currentRequiredTouch: 1 | 2 | 3 | null;
        milestoneIndex: number;
      }
    | undefined;

  const isVerbPathLocked = !isBook && Boolean(access?.isPathLocked);
  const milestoneIndex = access?.milestoneIndex ?? sheet.orderIndex ?? 1;
  const maxUnlockedTouch = access?.maxUnlockedTouch ?? 3;
  const touch1Done = Boolean(access?.touch1Done || isCompleted);
  const touch2Done = Boolean(access?.touch2Done || isCompleted);
  const currentTouch = access?.currentRequiredTouch ?? null;

  const sheetOpenHref =
    !isBook && !isCompleted && currentTouch
      ? `/sheets/${sheet.id}?touch=${currentTouch}`
      : `/sheets/${sheet.id}`;

  const activeVerbCtaLabel =
    currentTouch === 1
      ? touch1Done
        ? "Review Part 1: Singulars"
        : "Start Part 1: Singulars"
      : currentTouch === 2
        ? touch2Done
          ? "Review Part 2: Plurals"
          : "Start Part 2: Plurals"
        : "Continue Final Sheet & AI Review";

  const themeClass = isBook
    ? "border-purple-950/40 bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700 shadow-[0_12px_30px_rgba(147,51,234,0.28),inset_0_2px_0_rgba(255,255,255,0.3)]"
    : "border-blue-950/40 bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 shadow-[0_12px_30px_rgba(37,99,235,0.25),inset_0_2px_0_rgba(255,255,255,0.3)]";

  const scrimClass = isBook
    ? "from-purple-950/85 via-purple-900/50 to-transparent md:from-purple-900/40 md:via-purple-900/15"
    : "from-blue-700/80 via-blue-700/45 to-blue-700/10 md:from-blue-700/35 md:via-blue-700/10 md:to-transparent";

  return (
    <Reveal
      key={sheet.id}
      y={14}
      duration={0.4}
      className="grid shrink-0 grid-cols-1 gap-3.5 lg:grid-cols-12"
    >
      {/* LEFT 8 COLS: VISUAL HERO STAGE */}
      <div
        className={`group relative overflow-hidden rounded-3xl border-b-[6px] p-5 text-white sm:p-6 lg:col-span-8 ${themeClass}`}
      >
        <div
          className={`pointer-events-none absolute -top-16 -left-10 h-44 w-44 rounded-full blur-3xl ${
            isBook ? "bg-fuchsia-400/25" : "bg-sky-300/30"
          }`}
        />

        {coverUrl && (
          <div
            className={`pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden md:w-[56%] ${IMAGE_PANEL_MASK}`}
          >
            <img
              key={coverUrl}
              src={coverUrl}
              alt={activeIntro?.verb || headline}
              className="h-full w-full object-cover opacity-90 transition-all duration-500 group-hover:scale-105"
            />
            <div className={`absolute inset-0 bg-gradient-to-r ${scrimClass}`} />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
          </div>
        )}

        <div className="relative z-10 flex h-full flex-col justify-between gap-3.5">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="font-serif text-3xl font-black italic tracking-tight text-white drop-shadow-xs sm:text-4xl">
              {headline}
            </h2>
            {meanings.length > 0 && (
              <span className="text-sm font-medium italic text-sky-100/90 sm:text-base">
                — &ldquo;{meanings.join(" & ")}&rdquo;
              </span>
            )}
          </div>

          <p className="max-w-md text-xs font-medium leading-relaxed text-white/90 sm:text-sm">
            {summary}
          </p>

          <div className="space-y-2.5 pt-1">
            {!isBook && switcherItems.length > 1 && (
              <div className="inline-flex rounded-xl bg-slate-950/30 p-1 backdrop-blur-md">
                {switcherItems.map((item, idx) => {
                  const isActive = idx === safeIdx;
                  return (
                    <button
                      key={item.label || idx}
                      type="button"
                      onClick={() => setActiveVerbIdx(idx)}
                      className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                        isActive
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-white/80 hover:text-white"
                      }`}
                    >
                      <span className="font-serif italic">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeIntro?.exampleTarget && (
              <div className="max-w-md rounded-2xl border border-white/20 bg-slate-950/25 px-3.5 py-2.5 backdrop-blur-md">
                <div className="flex items-start gap-2">
                  <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 rotate-180 text-white/70" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-white sm:text-sm">
                      &ldquo;{activeIntro.exampleTarget}&rdquo;
                    </p>
                    {activeIntro.exampleNative && (
                      <p className="truncate text-[11px] font-medium italic text-white/80">
                        {activeIntro.exampleNative}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT 4 COLS: MONOCHROME SLATE INSPECTOR PANEL */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white p-5 shadow-xs lg:col-span-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-black tracking-wide text-slate-900 uppercase">
              <span>{category}</span>
              <span className="text-slate-300">·</span>
              <span className="font-bold text-slate-500 normal-case">
                {tense}
              </span>
            </div>

            {isCompleted ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  {typeof score === "number" && typeof total === "number"
                    ? `${score}/${total} Verified`
                    : "Verified"}
                </span>
              </span>
            ) : isVerbPathLocked ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400">
                <Lock className="h-3 w-3" />
                <span>Milestone {milestoneIndex}</span>
              </span>
            ) : (
              <span className="text-xs font-bold text-slate-500">
                {!isBook
                  ? `Part ${currentTouch ?? maxUnlockedTouch} of 3`
                  : "In Progress"}
              </span>
            )}
          </div>

          {!isBook ? (
            <div className="divide-y divide-slate-100 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 font-semibold text-slate-700">
                  {touch1Done ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.75] text-emerald-600" />
                  ) : maxUnlockedTouch >= 1 ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.75] text-blue-500" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-300" />
                  )}
                  <span>1. Part 1 · Singulars</span>
                </span>
                <span
                  className={
                    touch1Done
                      ? "font-bold text-emerald-700"
                      : maxUnlockedTouch >= 1
                        ? "font-bold text-blue-600"
                        : "font-medium text-slate-400"
                  }
                >
                  {touch1Done
                    ? "Done"
                    : maxUnlockedTouch >= 1
                      ? "Unlocked"
                      : `Spoon ${(milestoneIndex - 1) * 3 + 1}`}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 font-semibold text-slate-700">
                  {touch2Done ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.75] text-emerald-600" />
                  ) : maxUnlockedTouch >= 2 ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.75] text-purple-500" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-300" />
                  )}
                  <span>2. Part 2 · Plurals</span>
                </span>
                <span
                  className={
                    touch2Done
                      ? "font-bold text-emerald-700"
                      : maxUnlockedTouch >= 2
                        ? "font-bold text-purple-600"
                        : "font-medium text-slate-400"
                  }
                >
                  {touch2Done
                    ? "Done"
                    : maxUnlockedTouch >= 2
                      ? "Unlocked"
                      : `Spoon ${(milestoneIndex - 1) * 3 + 2}`}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 font-semibold text-slate-700">
                  {isCompleted ? (
                    <Camera className="h-3.5 w-3.5 text-emerald-600" />
                  ) : maxUnlockedTouch >= 3 ? (
                    <Headphones className="h-3.5 w-3.5 text-indigo-600" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-300" />
                  )}
                  <span>3. Part 3 · AI &amp; Photo</span>
                </span>
                <span
                  className={
                    isCompleted
                      ? "font-bold text-emerald-700"
                      : maxUnlockedTouch >= 3
                        ? "font-bold text-indigo-600"
                        : "font-medium text-slate-400"
                  }
                >
                  {isCompleted
                    ? "Verified"
                    : maxUnlockedTouch >= 3
                      ? "Ready"
                      : `Spoon ${milestoneIndex * 3}`}
                </span>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 font-semibold text-slate-700">
                  <Check
                    className={`h-3.5 w-3.5 stroke-[2.75] ${
                      drillsDone ? "text-emerald-600" : "text-slate-300"
                    }`}
                  />
                  <span>1. Digital Drills</span>
                </span>
                <span
                  className={
                    drillsDone
                      ? "font-bold text-slate-900"
                      : "font-medium text-slate-400"
                  }
                >
                  {drillsDone ? "Done" : "Pending"}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 font-semibold text-slate-700">
                  <Headphones
                    className={`h-3.5 w-3.5 ${
                      aiDone ? "text-emerald-600" : "text-slate-300"
                    }`}
                  />
                  <span>2. Live AI Coach</span>
                </span>
                <span
                  className={
                    aiDone
                      ? "font-bold text-slate-900"
                      : "font-medium text-slate-400"
                  }
                >
                  {aiDone ? "Done" : "Pending"}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 font-semibold text-slate-700">
                  <Camera
                    className={`h-3.5 w-3.5 ${
                      photoDone ? "text-emerald-600" : "text-slate-300"
                    }`}
                  />
                  <span>3. Paper Photo</span>
                </span>
                <span
                  className={
                    photoDone
                      ? "font-bold text-slate-900"
                      : "font-semibold text-slate-500"
                  }
                >
                  {photoDone ? "Verified" : "Required"}
                </span>
              </div>
            </div>
          )}
        </div>

        {!isReady ? (
          <div className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-100 px-5 py-3 text-xs font-black text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Baking Sheet...</span>
          </div>
        ) : isVerbPathLocked ? (
          <Link
            href="/learning-hub"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-slate-400 bg-slate-200 px-5 py-3.5 text-sm font-black text-slate-700 transition-all hover:bg-slate-300/80"
          >
            <Lock className="h-4 w-4" />
            <span>
              {milestoneIndex > 22
                ? "Unlocks After Milestone 22"
                : `Unlock in Learning Hub (M${milestoneIndex})`}
            </span>
          </Link>
        ) : (
          <Link
            href={sheetOpenHref}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3.5 text-sm font-black shadow-md transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 ${
              isCompleted
                ? "border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950"
                : isBook
                  ? "border-purple-900 bg-gradient-to-b from-purple-500 to-indigo-600 text-white"
                  : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
            }`}
          >
            <span>
              {isCompleted
                ? "Review Completed Sheet"
                : !isBook
                  ? activeVerbCtaLabel
                  : drillsDone
                    ? "Continue Spoon Sheet"
                    : "Start Spoon Sheet"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </Reveal>
  );
}