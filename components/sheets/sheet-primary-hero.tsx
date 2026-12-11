// components/sheets/sheet-primary-hero.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  Headphones,
  Loader2,
  Quote,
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
  stepNumber,
  userResult,
  isCompleted,
}: {
  sheet: SheetItem;
  stepNumber: number;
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
    ? "border-purple-950/40 bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700 shadow-[0_12px_30px_rgba(147,51,234,0.32),inset_0_2px_0_rgba(255,255,255,0.3)]"
    : "border-blue-950/40 bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 shadow-[0_12px_30px_rgba(37,99,235,0.28),inset_0_2px_0_rgba(255,255,255,0.3)]";

  const scrimClass = isBook
    ? "from-purple-950/85 via-purple-900/50 to-transparent md:from-purple-900/40 md:via-purple-900/15"
    : "from-blue-700/80 via-blue-700/45 to-blue-700/10 md:from-blue-700/35 md:via-blue-700/10 md:to-transparent";

  return (
    <Reveal
      key={sheet.id}
      y={16}
      duration={0.45}
      className={`group relative overflow-hidden rounded-3xl border-b-[6px] text-white ${themeClass}`}
    >
      {/* Ambient Glow Orbs */}
      <div
        className={`pointer-events-none absolute -top-16 -left-10 h-52 w-52 rounded-full blur-3xl ${
          isBook ? "bg-fuchsia-400/25" : "bg-sky-300/30"
        }`}
      />
      <div
        className={`pointer-events-none absolute -bottom-16 left-20 h-48 w-48 rounded-full blur-3xl ${
          isBook ? "bg-purple-300/25" : "bg-cyan-400/25"
        }`}
      />

      {/* Right-Side Masked Artwork (Switches smoothly when toggling avoir <-> être!) */}
      {coverUrl && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden md:w-[60%] ${IMAGE_PANEL_MASK}`}
        >
          <img
            key={coverUrl}
            src={coverUrl}
            alt={activeIntro?.verb || headline}
            className="h-full w-full object-cover opacity-90 transition-all duration-500 group-hover:scale-105"
          />
          <div className={`absolute inset-0 bg-gradient-to-r ${scrimClass}`} />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
        </div>
      )}

      <div className="relative z-10 flex flex-col justify-between p-5 sm:p-8">
        <div className="max-w-xl space-y-4">
          {/* Clean Plain Typographic Eyebrow (Zero Pill Badges!) */}
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-sky-100/85 uppercase">
            <span>Step {String(stepNumber).padStart(2, "0")}</span>
            <span className="opacity-50">·</span>
            <span>{category}</span>
            <span className="opacity-50">·</span>
            <span>{tense}</span>
            {isCompleted &&
              typeof score === "number" &&
              typeof total === "number" && (
                <>
                  <span className="opacity-50">·</span>
                  <span className="text-emerald-200">
                    {score}/{total} Verified
                  </span>
                </>
              )}
          </div>

          {/* Editorial Title + Clean Summary */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-serif text-3xl font-black italic tracking-tight text-white drop-shadow-xs sm:text-5xl">
                {headline}
              </h2>
              {meanings.length > 0 && (
                <span className="text-sm font-medium italic text-sky-100/85 sm:text-lg">
                  — &ldquo;{meanings.join(" & ")}&rdquo;
                </span>
              )}
            </div>

            <p className="max-w-lg text-xs font-medium leading-relaxed text-white/85 sm:text-sm">
              {summary}
            </p>
          </div>

          {/* Interactive Verb Switcher (Switches Image + Example Sentence between avoir & être!) */}
          {!isBook && sheet.targets.length > 1 && (
            <div className="inline-flex rounded-xl bg-slate-950/30 p-1 backdrop-blur-md">
              {sheet.targets.map((verb, idx) => {
                const isActive = idx === safeIdx;
                return (
                  <button
                    key={verb}
                    type="button"
                    onClick={() => setActiveVerbIdx(idx)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-black transition ${
                      isActive
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-white/80 hover:text-white"
                    }`}
                  >
                    <span className="font-serif italic">{verb}</span>
                    {meanings[idx] && (
                      <span
                        className={`ml-1.5 font-sans font-semibold ${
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

          {/* Example Sentence Preview Box (Updates live when toggling verb!) */}
          {activeIntro?.exampleTarget && (
            <div className="max-w-lg rounded-2xl border border-white/20 bg-slate-950/20 p-3.5 backdrop-blur-md">
              <div className="flex items-start gap-2.5">
                <Quote className="mt-0.5 h-4 w-4 shrink-0 rotate-180 text-amber-300" />
                <div>
                  <p className="text-xs font-black text-white sm:text-sm">
                    &ldquo;{activeIntro.exampleTarget}&rdquo;
                  </p>
                  {activeIntro.exampleNative && (
                    <p className="mt-0.5 text-xs font-medium italic text-white/80">
                      {activeIntro.exampleNative}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Footer: 3-Stage Checklist Left | 3D Tactile Button Right */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-4 sm:pt-5">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full ${
                  drillsDone
                    ? "bg-emerald-400 text-slate-950"
                    : "bg-white/20 text-white"
                }`}
              >
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              <span>1. Digital Drills</span>
            </span>

            <span className="hidden text-white/30 sm:inline">•</span>

            <span className="inline-flex items-center gap-1.5">
              <Headphones
                className={`h-4 w-4 ${
                  aiDone ? "text-amber-300" : "text-white/60"
                }`}
              />
              <span>2. Live AI Coach</span>
            </span>

            <span className="hidden text-white/30 sm:inline">•</span>

            <span className="inline-flex items-center gap-1.5">
              <Camera
                className={`h-4 w-4 ${
                  photoDone ? "text-emerald-300" : "text-white/60"
                }`}
              />
              <span>3. Paper Photo</span>
            </span>
          </div>

          {isReady ? (
            <Link
              href={`/sheets/${sheet.id}`}
              className={`inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border-b-4 px-8 py-3.5 text-sm font-black shadow-xl transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:w-auto ${
                isCompleted
                  ? "border-emerald-800 bg-gradient-to-b from-emerald-300 via-emerald-400 to-teal-500 text-slate-950 shadow-emerald-950/25"
                  : "border-amber-700 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-amber-950/25"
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
            <div className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3 text-xs font-black text-white">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Baking Sheet...</span>
            </div>
          )}
        </div>
      </div>
    </Reveal>
  );
}