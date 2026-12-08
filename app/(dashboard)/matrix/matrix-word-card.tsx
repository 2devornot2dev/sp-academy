// components/matrix/matrix-word-card.tsx
"use client";

import React, { useState } from "react";
import {
  Eye,
  Ear,
  Mic,
  MousePointerClick,
  Volume2,
  Turtle,
  ArrowUpRight,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { EnrichedWordStat, SessionScore, WordStat } from "./matrix-types";
import { VoiceMicButton } from "@/components/ui/misc/voice-mic-button";

interface MatrixWordCardProps {
  wordStat: EnrichedWordStat;
  index?: number;
  activeMicWordId: string | null;
  status: string;
  error: string | null;
  activeTtsKey: string | null;
  isTtsPlaying: boolean;
  isTtsLoading: boolean;
  sessionResult?: SessionScore;
  onListen: (wordStat: WordStat, speed: number, gender?: "m" | "f") => void;
  onPronunciationTest: (wordStat: WordStat) => void;
  onSelectRelatedWord: (wordId: string) => void;
  onOpenDetail?: (wordStat: EnrichedWordStat) => void;
}

const STATUS_BADGE: Record<string, { pill: string; dot: string }> = {
  MASTERED: {
    pill: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  FAMILIAR: {
    pill: "bg-sky-50 text-blue-700 ring-1 ring-sky-200",
    dot: "bg-blue-500",
  },
  LEARNING: {
    pill: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
    dot: "bg-amber-500",
  },
  NEW: {
    pill: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
    dot: "bg-slate-400",
  },
};

export function MatrixWordCard({
  wordStat,
  activeMicWordId,
  status,
  error,
  activeTtsKey,
  isTtsPlaying,
  isTtsLoading,
  sessionResult,
  onListen,
  onPronunciationTest,
  onSelectRelatedWord,
  onOpenDetail,
}: MatrixWordCardProps) {
  const [showLinks, setShowLinks] = useState(false);

  const isThisCardActive = activeMicWordId === wordStat.id;
  const isListening = isThisCardActive && status === "listening";
  const isAnalyzing = isThisCardActive && status === "analyzing";
  const isOtherCardBusy =
    status !== "idle" && activeMicWordId !== wordStat.id;

  const displayScore = sessionResult?.overall ?? wordStat.avgSpokenScore;

  const isPlayingNormal =
    (activeTtsKey === `${wordStat.id}-0.9` ||
      activeTtsKey === `${wordStat.id}-0.9-f`) &&
    (isTtsPlaying || isTtsLoading);
  const isPlayingSlow =
    activeTtsKey === `${wordStat.id}-0.6` && (isTtsPlaying || isTtsLoading);

  const linkedItems = [
    ...wordStat.relatedPhrases,
    ...wordStat.linkedComponentWords,
    ...wordStat.sameLemmaWords,
  ].filter(
    (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
  );

  const statusMeta = STATUS_BADGE[wordStat.status] || STATUS_BADGE.NEW;

  return (
    <div
      className={`group relative flex flex-col justify-between rounded-3xl border bg-white p-5 transition-all duration-200 ${
        isListening
          ? "border-rose-400 ring-4 ring-rose-500/15 shadow-lg"
          : isAnalyzing
            ? "border-indigo-400 ring-4 ring-indigo-500/15 shadow-lg"
            : "border-slate-200/80 shadow-2xs hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md"
      }`}
    >
      {/* 1. TOP META BAR: Part of Speech + Gender + Status Pill */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black tracking-wider uppercase">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-500">
              {wordStat.partOfSpeech || wordStat.structuralType}
            </span>

            {wordStat.grammaticalGender === "M" && (
              <span className="rounded-md bg-sky-50 px-2 py-0.5 text-blue-600">
                ♂ Masc
              </span>
            )}
            {wordStat.grammaticalGender === "F" && (
              <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-600">
                ♀ Fem
              </span>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${statusMeta.pill}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
            {wordStat.status}
          </span>
        </div>

        {/* 2. FULL-WIDTH TARGET WORD / PHRASE (Never truncated at 12 chars!) */}
        <button
          type="button"
          onClick={() => onOpenDetail?.(wordStat)}
          className="w-full text-left focus:outline-none"
          title="Click for full word X-Ray details"
        >
          <h3 className="text-xl font-black tracking-tight text-slate-900 transition-colors group-hover:text-blue-600 sm:text-2xl leading-snug">
            {wordStat.cleanWord}
          </h3>

          <p className="mt-1.5 line-clamp-2 text-xs sm:text-sm font-semibold leading-relaxed text-slate-500">
            {wordStat.translation || "Tap to view details and usage."}
          </p>
        </button>
      </div>

      {/* 3. SINGLE CLEAN BOTTOM BAR: Compact Telemetry Left + Audio/Mic Controls Right */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
        {/* Compact Telemetry Strip */}
        <div className="flex items-center gap-2.5 text-[11px] font-extrabold text-slate-400">
          <span
            title={`Seen ${wordStat.seenCount}x`}
            className={`inline-flex items-center gap-1 ${
              wordStat.seenCount > 0 ? "text-slate-600" : ""
            }`}
          >
            <Eye className="h-3.5 w-3.5 text-sky-500" />
            {wordStat.seenCount}
          </span>

          <span
            title={`Heard ${wordStat.heardCount}x`}
            className={`inline-flex items-center gap-1 ${
              wordStat.heardCount > 0 ? "text-slate-600" : ""
            }`}
          >
            <Ear className="h-3.5 w-3.5 text-indigo-500" />
            {wordStat.heardCount}
          </span>

          <span
            title={`Correct Taps: ${wordStat.tappedCorrect}`}
            className={`inline-flex items-center gap-1 ${
              wordStat.tappedCorrect > 0 ? "text-slate-600" : ""
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5 text-amber-500" />
            {wordStat.tappedCorrect}
          </span>

          {linkedItems.length > 0 && (
            <button
              type="button"
              onClick={() => setShowLinks((prev) => !prev)}
              className="inline-flex items-center gap-0.5 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-600 transition hover:bg-indigo-100"
            >
              <span>+{linkedItems.length}</span>
              {showLinks ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          )}
        </div>

        {/* Action Controls: Listen + Slow + VoiceMicButton */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onListen(wordStat, 0.9, "f")}
            disabled={status !== "idle"}
            title="Listen"
            className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-black transition-all active:scale-95 disabled:opacity-40 ${
              isPlayingNormal
                ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-blue-600"
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Listen</span>
          </button>

          <button
            type="button"
            onClick={() => onListen(wordStat, 0.6)}
            disabled={status !== "idle"}
            title="Slow Audio (0.6x)"
            className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-all active:scale-95 disabled:opacity-40 ${
              isPlayingSlow
                ? "border-amber-500 bg-amber-400 text-slate-950"
                : "border-slate-200 bg-slate-50 text-amber-600 hover:border-amber-300 hover:bg-amber-50"
            }`}
          >
            <Turtle className="h-3.5 w-3.5" />
          </button>

          <VoiceMicButton
            size="sm"
            isListening={isListening}
            isAnalyzing={isAnalyzing}
            disabled={isOtherCardBusy}
            score={displayScore}
            idleLabel="Speak"
            onClick={() => onPronunciationTest(wordStat)}
          />
        </div>
      </div>

      {/* Error Notice */}
      {isThisCardActive && error && status === "idle" && (
        <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{error}</span>
        </div>
      )}

      {/* Collapsible Related Drawer */}
      {showLinks && linkedItems.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-dashed border-slate-200 pt-2.5 animate-in fade-in duration-150">
          {linkedItems.map((rel) => (
            <button
              key={rel.id}
              type="button"
              onClick={() => onSelectRelatedWord(rel.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-blue-700"
            >
              <span>{rel.word}</span>
              <ArrowUpRight className="h-3 w-3 opacity-60" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}