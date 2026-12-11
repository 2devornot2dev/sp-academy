// components/sheets/sheet-card.tsx
"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Headphones,
  Loader2,
  Lock,
  MessageSquare,
  Sparkles,
  FileText,
} from "lucide-react";
import type { UserSheets } from "@/app/actions/spoon-sheet-actions";
import { Reveal } from "@/components/ui/misc/reveal";

export type EnrichedSheetItem = UserSheets[number] & {
  coverImages?: string[];
};

const PATH_META: Record<
  string,
  { label: string; accent: string; icon: React.ComponentType<any> }
> = {
  VERBS: {
    label: "Verb Conjugation",
    accent: "text-blue-600 bg-blue-50/90",
    icon: Sparkles,
  },
  BOOK: {
    label: "Story Comprehension",
    accent: "text-purple-600 bg-purple-50/90",
    icon: BookOpen,
  },
  VOCAB: {
    label: "Core Vocabulary",
    accent: "text-amber-700 bg-amber-50/90",
    icon: FileText,
  },
  REFERENCE: {
    label: "Grammar Reference",
    accent: "text-teal-700 bg-teal-50/90",
    icon: FileText,
  },
  SPEAKING: {
    label: "Speaking Drill",
    accent: "text-rose-600 bg-rose-50/90",
    icon: MessageSquare,
  },
};

function parseEditorialTitle(title: string, targets?: string[] | null) {
  const colonIdx = title.indexOf(":");
  if (colonIdx !== -1) {
    const contextPart = title
      .slice(0, colonIdx)
      .replace(/\(([^)]+)\)/, "· $1")
      .trim();
    const focusPart = title.slice(colonIdx + 1).trim();
    return { contextPart, focusPart };
  }
  return {
    contextPart: "",
    focusPart: targets?.length ? targets.join(" & ") : title,
  };
}

export function SheetCard({
  sheet,
  stepNumber,
  userResult,
  isCompleted,
  isLockedByPrev,
  delay = 0,
}: {
  sheet: EnrichedSheetItem;
  stepNumber: number;
  userResult: any;
  isCompleted: boolean;
  isLockedByPrev: boolean;
  delay?: number;
}) {
  const isReady = sheet.status === "READY";
  const isPending = sheet.status === "PENDING";

  const contentObj = (sheet.content ?? {}) as {
    verbIntros?: Array<{ verb?: string; meaning?: string }>;
  };

  const meaningsLine = Array.isArray(contentObj.verbIntros)
    ? contentObj.verbIntros
        .map((i) => i.meaning)
        .filter(Boolean)
        .join(" & ")
    : "";

  const { contextPart, focusPart } = parseEditorialTitle(
    sheet.title,
    sheet.targets,
  );

  const resultJson = (userResult?.result ?? {}) as {
    answers?: Record<string, string>;
    digitalScore?: number;
    digitalTotal?: number;
    aiShared?: boolean;
    photoVerified?: boolean;
    photoScore?: number;
    photoTotal?: number;
  };

  const hasDrillsDone =
    Boolean(resultJson.aiShared) ||
    Object.keys(resultJson.answers || {}).length > 0 ||
    isCompleted;
  const hasAiReviewDone = Boolean(resultJson.aiShared) || isCompleted;
  const hasPhotoVerified = Boolean(
    userResult?.photoVerified || resultJson.photoVerified,
  );

  const coverImages = sheet.coverImages || [];
  const pathInfo =
    PATH_META[(sheet.type || "VERBS").toUpperCase()] || PATH_META.VERBS;
  const PathIcon = pathInfo.icon;

  return (
    <Reveal
      y={20}
      delay={delay}
      className={`group flex flex-col justify-between overflow-hidden rounded-3xl border bg-white transition-all duration-300 ${
        isLockedByPrev
          ? "border-slate-200/80 opacity-75"
          : "border-slate-200/90 shadow-xs hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg"
      }`}
    >
      <div>
        {/* 1. VISUAL ARTWORK HEADER (Diptych Split if 2 Verb Images Exist) */}
        <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900">
          {coverImages.length >= 2 ? (
            <div className="grid h-full w-full grid-cols-2 gap-0.5 bg-white/20">
              <img
                src={coverImages[0]}
                alt={sheet.targets?.[0] || "Verb 1"}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <img
                src={coverImages[1]}
                alt={sheet.targets?.[1] || "Verb 2"}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          ) : coverImages.length === 1 ? (
            <img
              src={coverImages[0]}
              alt={sheet.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            /* Editorial Typographic Cover Fallback if Sheet Has No Image Yet */
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-sky-500/20 via-indigo-600/20 to-purple-600/20 p-6 text-center">
              <span className="font-serif text-3xl font-black italic tracking-tight text-white/90">
                {focusPart}
              </span>
              {meaningsLine && (
                <span className="mt-1 text-xs font-medium italic text-sky-200/80">
                  &ldquo;{meaningsLine}&rdquo;
                </span>
              )}
            </div>
          )}

          {/* Subtle gradient scrim for top badges */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-slate-950/60 to-transparent" />

          {/* Top Left: Step Number + Path Badge */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className="rounded-lg bg-slate-950/75 px-2.5 py-1 text-[10px] font-black tracking-wider text-white uppercase backdrop-blur-md">
              Step {String(stepNumber).padStart(2, "0")}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold backdrop-blur-md ${pathInfo.accent}`}
            >
              <PathIcon className="h-3 w-3" />
              <span>{pathInfo.label}</span>
            </span>
          </div>

          {/* Top Right: Minimal Status Pill */}
          <div className="absolute top-3 right-3">
            {isCompleted ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/95 px-2.5 py-1 text-[10px] font-black text-white shadow-xs backdrop-blur-md">
                <CheckCircle2 className="h-3 w-3" />
                <span>Completed</span>
              </span>
            ) : isPending ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/90 px-2.5 py-1 text-[10px] font-black text-white backdrop-blur-md">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Generating</span>
              </span>
            ) : isLockedByPrev ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[10px] font-bold text-slate-300 backdrop-blur-md">
                <Lock className="h-3 w-3" />
                <span>Locked</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-[10px] font-black text-slate-900 shadow-2xs backdrop-blur-md">
                <span>Active Step</span>
              </span>
            )}
          </div>
        </div>

        {/* 2. EDITORIAL TYPOGRAPHY BODY (Zero Pill Clutter) */}
        <div className="px-5 pt-4 pb-3">
          <div className="flex items-center justify-between text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            <span>{contextPart || `${sheet.targetLanguage} Worksheet`}</span>
            <span>2 Pages</span>
          </div>

          <div className="mt-1 flex items-baseline gap-2">
            <h3 className="truncate font-serif text-2xl font-black italic tracking-tight text-slate-900">
              {focusPart}
            </h3>
            {meaningsLine && (
              <span className="truncate text-xs font-medium italic text-slate-400">
                — &ldquo;{meaningsLine}&rdquo;
              </span>
            )}
          </div>

          {/* 3-Milestone Completion Tracker (Drills · AI Review · Paper Photo) */}
          <div className="mt-4 grid grid-cols-3 gap-1.5 border-t border-slate-100 pt-3 text-[11px] font-bold">
            <div
              className={`flex items-center gap-1 ${
                hasDrillsDone ? "text-emerald-700" : "text-slate-400"
              }`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                  hasDrillsDone
                    ? "bg-emerald-100 text-emerald-600"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              <span className="truncate">1. Drills</span>
            </div>

            <div
              className={`flex items-center gap-1 ${
                hasAiReviewDone ? "text-indigo-700" : "text-slate-400"
              }`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                  hasAiReviewDone
                    ? "bg-indigo-100 text-indigo-600"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                <Headphones className="h-2.5 w-2.5" />
              </span>
              <span className="truncate">2. AI Coach</span>
            </div>

            <div
              className={`flex items-center gap-1 ${
                hasPhotoVerified ? "text-emerald-700" : "text-slate-400"
              }`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                  hasPhotoVerified
                    ? "bg-emerald-100 text-emerald-600"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                <Camera className="h-2.5 w-2.5" />
              </span>
              <span className="truncate">3. Paper</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CLEAN FOOTER CTA */}
      <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
        {isLockedByPrev ? (
          <div className="flex items-center justify-between text-xs font-bold text-slate-400">
            <span>Complete Step {stepNumber - 1} to unlock</span>
            <Lock className="h-3.5 w-3.5" />
          </div>
        ) : isReady ? (
          <Link
            href={`/sheets/${sheet.id}`}
            className="flex items-center justify-between text-xs font-black text-slate-900 transition group-hover:text-blue-600"
          >
            <span>
              {isCompleted
                ? "Review Worksheet & AI Board"
                : hasDrillsDone
                  ? "Continue Worksheet"
                  : "Start Worksheet"}
            </span>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 shadow-2xs transition group-hover:translate-x-0.5 group-hover:bg-blue-600 group-hover:text-white">
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ) : (
          <div className="flex items-center justify-between text-xs font-bold text-slate-400">
            <span>Generating worksheet...</span>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          </div>
        )}
      </div>
    </Reveal>
  );
}