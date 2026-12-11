// components/sheets/sheet-primary-hero.tsx
"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Flame,
  Headphones,
  Layers,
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

  const meanings =
    sheet.verbMeta?.meanings?.length
      ? sheet.verbMeta.meanings
      : intros.map((i) => i.meaning).filter((m): m is string => Boolean(m));

  const summary =
    sheet.summary ||
    contentObj.summary ||
    intros[0]?.whenToUse ||
    (sheet.type === "BOOK"
      ? "Read the illustrated story on Page 1 and complete the comprehension drills with your AI coach."
      : `Master ${sheet.targets.join(" & ")} through conjugation tables, 12 fill-in-the-blank drills, and 1-on-1 AI coaching.`);

  const exampleTarget = intros[0]?.exampleTarget || null;
  const exampleNative = intros[0]?.exampleNative || null;

  return {
    category,
    tense,
    meanings,
    summary,
    exampleTarget,
    exampleNative,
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
  const isBook = sheet.type === "BOOK";
  const isReady = sheet.status === "READY";
  const coverUrl = sheet.coverImages?.[0] || null;
  const pageCount = sheet.pageKeys?.length || 2;

  const {
    category,
    tense,
    meanings,
    summary,
    exampleTarget,
    exampleNative,
  } = extractSheetDisplayInfo(sheet);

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

  // Distinct PrimaryHeroCard themes for VERBS (Blue/Indigo) vs BOOK (Purple/Fuchsia)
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

      {/* Right-Side Masked Artwork (PrimaryHeroCard IMAGE_PANEL_MASK) */}
      {coverUrl && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden md:w-[60%] ${IMAGE_PANEL_MASK}`}
        >
          <img
            src={coverUrl}
            alt={sheet.title}
            className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
          />
          <div className={`absolute inset-0 bg-gradient-to-r ${scrimClass}`} />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
        </div>
      )}

      <div className="relative z-10 flex flex-col justify-between p-5 sm:p-8">
        <div className="max-w-xl space-y-3.5">
          {/* Top Badges: Step + One-Word Category + Tense + Status */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-white uppercase backdrop-blur-md">
              {isBook ? (
                <BookOpen className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              )}
              <span>
                Step {String(stepNumber).padStart(2, "0")} • {category}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-bold text-amber-200 backdrop-blur-md">
              <span>{tense}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] sm:text-xs font-bold text-cyan-100 backdrop-blur-md">
              <Layers className="h-3.5 w-3.5 text-cyan-200" />
              <span>{pageCount} Pages</span>
            </span>

            {isCompleted && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/50 bg-emerald-400/25 px-3 py-1 text-[11px] sm:text-xs font-black text-emerald-100 backdrop-blur-md">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                <span>
                  Completed
                  {typeof score === "number" && typeof total === "number"
                    ? ` (${score}/${total})`
                    : ""}
                </span>
              </span>
            )}
          </div>

          {/* Title & Summary */}
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl">
              {sheet.title}
            </h2>
            <p className="mt-2 max-w-lg text-xs sm:text-sm font-medium leading-relaxed text-white/90">
              {summary}
            </p>
          </div>

          {/* Target Pills with Meanings */}
          {sheet.targets.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {sheet.targets.map((target, i) => (
                <span
                  key={target}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-slate-950/30 px-3 py-1.5 text-xs font-black text-white backdrop-blur-md"
                >
                  <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                  <span className="text-amber-200">{target}</span>
                  {meanings[i] && (
                    <span className="font-semibold text-white/80">
                      • &ldquo;{meanings[i]}&rdquo;
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* Example Sentence Preview Box (Like boss.introMessage on PrimaryHeroCard) */}
          {exampleTarget && (
            <div className="max-w-lg rounded-2xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
              <div className="flex items-start gap-2.5">
                <Quote className="mt-0.5 h-4 w-4 shrink-0 rotate-180 text-amber-300" />
                <div>
                  <p className="text-xs sm:text-sm font-black text-white">
                    &ldquo;{exampleTarget}&rdquo;
                  </p>
                  {exampleNative && (
                    <p className="mt-0.5 text-xs font-medium italic text-white/80">
                      {exampleNative}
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

            <span className="hidden sm:inline text-white/30">•</span>

            <span className="inline-flex items-center gap-1.5">
              <Headphones
                className={`h-4 w-4 ${
                  aiDone ? "text-amber-300" : "text-white/60"
                }`}
              />
              <span>2. Live AI Coach</span>
            </span>

            <span className="hidden sm:inline text-white/30">•</span>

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
              className={`inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 px-8 py-3.5 text-sm font-black shadow-xl transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 ${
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