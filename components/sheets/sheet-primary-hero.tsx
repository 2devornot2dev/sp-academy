// components/sheets/sheet-primary-hero.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Headphones,
  Loader2,
  Quote,
  Sparkles,
} from "lucide-react";
import type { UserSheets } from "@/app/actions/spoon-sheet-actions";
import { Reveal } from "@/components/ui/misc/reveal";

type SheetItem = UserSheets[number];

const IMAGE_PANEL_MASK =
  "md:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)]";

export function formatOneWordCategory(sheet: SheetItem): string {
  if (sheet.type === "BOOK") {
    const raw = sheet.bookMeta?.category || "Story";
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  }
  const raw = sheet.verbMeta?.category || "CORE";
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

  const meanings = sheet.verbMeta?.meanings?.length
    ? sheet.verbMeta.meanings
    : intros.map((i) => i.meaning).filter((m): m is string => Boolean(m));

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
    meanings,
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

  const verbCount = Math.max(sheet.targets.length, intros.length);
  const safeIdx = verbCount > 0 ? activeVerbIdx % verbCount : 0;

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
      {/* LEFT 8 COLS: COMPACT VISUAL HERO STAGE */}
      <div
        className={`group relative overflow-hidden rounded-3xl border-b-[6px] p-5 text-white sm:p-6 lg:col-span-8 ${themeClass}`}
      >
        <div
          className={`pointer-events-none absolute -top-16 -left-10 h-44 w-44 rounded-full blur-3xl ${
            isBook ? "bg-fuchsia-400/25" : "bg-sky-300/30"
          }`}
        />

        {/* Right-Side Masked Artwork */}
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
          {/* Top Row: Title Left | Category & Tense Opposite Right */}
          <div className="flex flex-wrap items-baseline justify-between gap-3">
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

            <span className="rounded-lg bg-slate-950/35 px-2.5 py-1 text-[11px] font-black tracking-widest text-sky-100 uppercase backdrop-blur-md">
              {category} · {tense}
            </span>
          </div>

          {/* Concise Summary */}
          <p className="max-w-md text-xs font-medium leading-relaxed text-white/90 sm:text-sm">
            {summary}
          </p>

          {/* Bottom Controls Inside Hero: Verb Switcher + Example Quote */}
          <div className="space-y-2.5 pt-1">
            {!isBook && sheet.targets.length > 1 && (
              <div className="inline-flex rounded-xl bg-slate-950/30 p-1 backdrop-blur-md">
                {sheet.targets.map((verb, idx) => {
                  const isActive = idx === safeIdx;
                  return (
                    <button
                      key={verb}
                      type="button"
                      onClick={() => setActiveVerbIdx(idx)}
                      className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                        isActive
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-white/80 hover:text-white"
                      }`}
                    >
                      <span className="font-serif italic">{verb}</span>
                      {meanings[idx] && (
                        <span
                          className={`ml-1 font-sans font-semibold ${
                            isActive ? "text-slate-500" : "text-white/60"
                          }`}
                        >
                          ({meanings[idx]})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {activeIntro?.exampleTarget && (
              <div className="max-w-md rounded-2xl border border-white/20 bg-slate-950/25 px-3.5 py-2.5 backdrop-blur-md">
                <div className="flex items-start gap-2">
                  <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 rotate-180 text-amber-300" />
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

      {/* RIGHT 4 COLS: SHEET INSPECTOR & LAUNCH SIDE PANEL */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white p-5 shadow-xs lg:col-span-4">
        <div className="space-y-3">
          {/* Inspector Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-black tracking-wider uppercase ${
                  isBook
                    ? "bg-purple-50 text-purple-700"
                    : "bg-sky-50 text-blue-700"
                }`}
              >
                {isBook ? (
                  <BookOpen className="h-3 w-3" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                <span>{category}</span>
              </span>
              <span className="text-[11px] font-bold text-slate-400">
                {tense}
              </span>
            </div>

            {isCompleted ? (
              <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {typeof score === "number" && typeof total === "number"
                    ? `${score}/${total} Verified`
                    : "Completed"}
                </span>
              </span>
            ) : (
              <span className="text-[11px] font-bold text-blue-600 uppercase">
                Ready to Start
              </span>
            )}
          </div>

          {/* 3-Step Checklist Rows */}
          <div className="space-y-2 text-xs font-bold">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="flex items-center gap-2 text-slate-700">
                <Check
                  className={`h-3.5 w-3.5 stroke-[3] ${
                    drillsDone ? "text-emerald-600" : "text-slate-300"
                  }`}
                />
                <span>1. Digital Drills</span>
              </span>
              <span
                className={
                  drillsDone ? "text-emerald-600" : "text-slate-400"
                }
              >
                {drillsDone ? "Done" : "Pending"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="flex items-center gap-2 text-slate-700">
                <Headphones
                  className={`h-3.5 w-3.5 ${
                    aiDone ? "text-indigo-600" : "text-slate-300"
                  }`}
                />
                <span>2. Live AI Coach</span>
              </span>
              <span className={aiDone ? "text-indigo-600" : "text-slate-400"}>
                {aiDone ? "Done" : "Pending"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="flex items-center gap-2 text-slate-700">
                <Camera
                  className={`h-3.5 w-3.5 ${
                    photoDone ? "text-emerald-600" : "text-slate-300"
                  }`}
                />
                <span>3. Paper Photo</span>
              </span>
              <span
                className={
                  photoDone ? "text-emerald-600" : "text-amber-600"
                }
              >
                {photoDone ? "Verified" : "Upload"}
              </span>
            </div>
          </div>
        </div>

        {/* Launch Button Anchored at Bottom of Side Panel */}
        {isReady ? (
          <Link
            href={`/sheets/${sheet.id}`}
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
                : drillsDone
                  ? "Continue Spoon Sheet"
                  : "Start Spoon Sheet"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <div className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-100 px-5 py-3 text-xs font-black text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Baking Sheet...</span>
          </div>
        )}
      </div>
    </Reveal>
  );
}