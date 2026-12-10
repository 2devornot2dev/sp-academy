// components/sheets/verb-pronunciation-modal.tsx
"use client";

import React, { useEffect, useState } from "react";
import {
  Mic,
  Square,
  Volume2,
  Turtle,
  Loader2,
  CheckCircle2,
  RotateCcw,
  X,
  Activity,
  Sparkles,
} from "lucide-react";
import { usePronunciation } from "@/context/pronunciation-context";
import { useMatrix } from "@/context/matrix-context";
import { playSfx } from "@/lib/sfx";
import type { VerbRow } from "@/lib/schema/sheet-generation";

interface VerbPronunciationModalProps {
  isOpen: boolean;
  row: VerbRow | null;
  verb: string;
  tense: string;
  targetLangCode: string;
  userId?: string;
  existingScore?: number;
  onClose: () => void;
  onPlayRowAudio: (row: VerbRow, phrase: string, speed?: number) => void;
  onSaveScore: (rowId: string, score: number) => void;
}

export function formatSpokenVerbRow(subject: string, conjugation: string) {
  const sub = (subject || "").trim();
  if (sub.endsWith("'") || sub.endsWith("’")) {
    return `${sub}${conjugation.trim()}`;
  }
  const primarySub = sub.split("/")[0].trim();
  return `${primarySub} ${conjugation.trim()}`;
}

function TelemetryBar({ label, value }: { label: string; value: number }) {
  const v = Math.round(value || 0);
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3">
      <div className="flex items-center justify-between text-[10px] font-black tracking-wider uppercase">
        <span className="text-slate-400">{label}</span>
        <span
          className={
            v >= 80
              ? "text-emerald-600"
              : v >= 60
                ? "text-amber-600"
                : "text-rose-600"
          }
        >
          {v}%
        </span>
      </div>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            v >= 80
              ? "bg-emerald-500"
              : v >= 60
                ? "bg-amber-400"
                : "bg-rose-500"
          }`}
          style={{ width: `${Math.min(100, Math.max(5, v))}%` }}
        />
      </div>
    </div>
  );
}

export function VerbPronunciationModal({
  isOpen,
  row,
  verb,
  tense,
  targetLangCode,
  userId,
  onClose,
  onPlayRowAudio,
  onSaveScore,
}: VerbPronunciationModalProps) {
  const {
    status,
    score,
    error,
    assessSpeech,
    stopRecording,
    cancelAssessment,
    reset,
  } = usePronunciation();
  const { trackInteraction, syncCart } = useMatrix();

  const [localResult, setLocalResult] = useState<{
    overall: number;
    accuracy: number;
    fluency: number;
  } | null>(null);

  const spokenPhrase = row
    ? formatSpokenVerbRow(row.subject, row.conjugation)
    : "";

  useEffect(() => {
    if (!isOpen || !row) return;
    reset();
    setLocalResult(null);

    // Log 'seen' for both the single conjugated verb and the subject+verb phrase in Matrix
    trackInteraction(row.conjugation.trim().toLowerCase(), { seen: 1 });
    trackInteraction(spokenPhrase.toLowerCase(), { seen: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, row?.id]);

  if (!isOpen || !row) return null;

  const isListening = status === "listening";
  const isAnalyzing = status === "analyzing";

  const handleListen = (speed = 0.95) => {
    if (isListening || isAnalyzing) return;
    onPlayRowAudio(row, spokenPhrase, speed);
    trackInteraction(row.conjugation.trim().toLowerCase(), { heard: 1 });
    trackInteraction(spokenPhrase.toLowerCase(), { heard: 1 });
    if (userId) void syncCart(userId, targetLangCode);
  };

  const handleSpeakAttempt = async () => {
    if (isListening) {
      stopRecording();
      return;
    }
    if (isAnalyzing) return;

    playSfx("tap");
    const res: any = await assessSpeech(spokenPhrase, targetLangCode);

    const s = res || score;
    if (s) {
      const overall = Math.round(
        typeof s === "number"
          ? s
          : (s.pronunciationScore ?? s.accuracyScore ?? s.overallScore ?? 0),
      );
      const accuracy = Math.round(s?.accuracyScore ?? overall);
      const fluency = Math.round(s?.fluencyScore ?? overall);

      setLocalResult({ overall, accuracy, fluency });
      onSaveScore(row.id, overall);
      playSfx(overall >= 75 ? "correct" : "tap");

      // Sync both the single verb form ("ai") and the full phrase ("j'ai") to the Word Matrix!
      trackInteraction(row.conjugation.trim().toLowerCase(), {
        spokenAttempt: true,
        spokenScore: overall,
        tappedCorrect: overall >= 65 ? 1 : 0,
      });
      trackInteraction(spokenPhrase.toLowerCase(), {
        spokenAttempt: true,
        spokenScore: overall,
        tappedCorrect: overall >= 65 ? 1 : 0,
      });

      if (userId) {
        await syncCart(userId, targetLangCode);
      }
    }
  };

  const handleClose = () => {
    if (status !== "idle") cancelAssessment();
    onClose();
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white p-6 shadow-2xl"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-[11px] font-black tracking-wider text-blue-700 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            {verb.toUpperCase()} • {tense}
          </span>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl bg-slate-100 p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Target Phrase Stage Card */}
        <div
          className={`mt-4 rounded-2xl border-2 p-6 text-center transition-all ${
            isListening
              ? "border-indigo-500 bg-indigo-50/40 ring-4 ring-indigo-500/15"
              : localResult && localResult.overall >= 70
                ? "border-emerald-400 bg-emerald-50/30"
                : "border-slate-200 bg-slate-50/60"
          }`}
        >
          <p className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            <span className="text-slate-500">{row.subject}</span>{" "}
            <span className="text-blue-600">{row.conjugation}</span>
          </p>
          <p className="mt-1.5 text-sm font-bold text-slate-500">
            &ldquo;{row.translation}&rdquo;
          </p>

          {row.pronunciationTip && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-900">
              <span>💡 {row.pronunciationTip}</span>
            </div>
          )}
        </div>

        {/* Voice Telemetry Breakdown */}
        {localResult && !isListening && !isAnalyzing && (
          <div className="mt-4 space-y-2.5 animate-in slide-in-from-bottom-2 duration-200">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-black text-slate-700 uppercase">
                <Activity className="h-3.5 w-3.5 text-blue-600" />
                Voice Telemetry
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                <CheckCircle2 className="h-3 w-3" />
                Saved to Word Matrix
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <TelemetryBar label="Overall" value={localResult.overall} />
              <TelemetryBar label="Accuracy" value={localResult.accuracy} />
              <TelemetryBar label="Fluency" value={localResult.fluency} />
            </div>
          </div>
        )}

        {error && !isListening && !isAnalyzing && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-bold text-rose-600">
            {error}
          </p>
        )}

        {/* Controls: Listen + Slow + Speak */}
        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleListen(0.95)}
            disabled={isListening || isAnalyzing}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-4 py-3 text-xs font-black text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-blue-600 active:translate-y-0.5 active:border-b-2 disabled:opacity-40"
          >
            <Volume2 className="h-4 w-4 text-blue-600" />
            <span>Listen</span>
          </button>

          <button
            type="button"
            onClick={() => handleListen(0.6)}
            disabled={isListening || isAnalyzing}
            title="Slow Audio (0.6x)"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white text-amber-600 transition hover:border-amber-300 hover:bg-amber-50 active:translate-y-0.5 active:border-b-2 disabled:opacity-40"
          >
            <Turtle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleSpeakAttempt}
            disabled={isAnalyzing}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3 text-xs sm:text-sm font-black text-white shadow-md transition active:translate-y-0.5 active:border-b-0 ${
              isListening
                ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-500 to-rose-600"
                : localResult
                  ? "border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600"
                  : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 hover:brightness-105"
            }`}
          >
            {isListening ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                <span>Stop &amp; Score</span>
              </>
            ) : isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Scoring...</span>
              </>
            ) : localResult ? (
              <>
                <RotateCcw className="h-4 w-4" />
                <span>Try Again ({localResult.overall}%)</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                <span>Tap to Speak</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}