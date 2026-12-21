// components/sheets/ai-sidebar/coach-turn-card.tsx
"use client";

import React from "react";
import { Volume2 } from "lucide-react";
import type { CoachTurn } from "./use-sheet-livekit-stage";

interface CoachTurnCardProps {
  coachName: string;
  turn: CoachTurn;
  optionA?: string;
  optionB?: string;
  showHearSentence?: boolean;
  onReplayCoach: () => void;
  onHearSentence?: () => void;
}

function StyledCoachText({
  text,
  optionA,
  optionB,
}: {
  text: string;
  optionA?: string;
  optionB?: string;
}) {
  const normA = optionA?.trim().toLowerCase() || "";
  const normB = optionB?.trim().toLowerCase() || "";

  const getWordStyle = (word: string) => {
    const lower = word.trim().toLowerCase();
    if (normA && lower === normA) {
      return "rounded bg-sky-100/90 px-1 font-extrabold text-blue-700";
    }
    if (normB && lower === normB) {
      return "rounded bg-purple-100/90 px-1 font-extrabold text-purple-700";
    }
    return "rounded bg-slate-100 px-1 font-extrabold text-slate-900";
  };

  const paragraphs = text
    .trim()
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|"[^"]+")/g;

  return (
    <div className="space-y-2">
      {paragraphs.map((para, pIdx) => {
        const parts = para.split(tokenRegex);
        return (
          <p
            key={pIdx}
            className="text-[14.5px] leading-[1.6] font-medium text-slate-700"
          >
            {parts.map((part, i) => {
              if (!part) return null;

              if (part.startsWith("`") && part.endsWith("`")) {
                const inner = part.slice(1, -1);
                return (
                  <span key={i} className={getWordStyle(inner)}>
                    {inner}
                  </span>
                );
              }

              if (part.startsWith("**") && part.endsWith("**")) {
                return (
                  <strong key={i} className="font-black text-slate-900">
                    {part.slice(2, -2)}
                  </strong>
                );
              }

              if (part.startsWith("*") && part.endsWith("*")) {
                return (
                  <em key={i} className="font-semibold text-slate-500">
                    {part.slice(1, -1)}
                  </em>
                );
              }

              if (part.startsWith('"') && part.endsWith('"')) {
                const inner = part.slice(1, -1);
                if (inner.trim().split(/\s+/).length <= 2) {
                  return (
                    <span key={i} className={getWordStyle(inner)}>
                      {inner}
                    </span>
                  );
                }
                return (
                  <span key={i} className="font-semibold italic text-slate-500">
                    &ldquo;{inner}&rdquo;
                  </span>
                );
              }

              return <React.Fragment key={i}>{part}</React.Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export function CoachTurnCard({
  coachName,
  turn,
  optionA,
  optionB,
  showHearSentence,
  onReplayCoach,
  onHearSentence,
}: CoachTurnCardProps) {
  const kickerColor =
    turn.tone === "success"
      ? "text-emerald-700"
      : turn.tone === "warning"
        ? "text-rose-600"
        : turn.tone === "qa"
          ? "text-purple-700"
          : "text-blue-700";

  return (
    <div className="w-full rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-xs">
      {/* Top row: Label + inline audio controls */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
          {coachName} Says
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReplayCoach}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-sky-50 hover:text-blue-600"
          >
            <Volume2 className="h-3 w-3" />
            <span>{coachName}</span>
          </button>

          {showHearSentence && onHearSentence && (
            <button
              type="button"
              onClick={onHearSentence}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-bold text-blue-600 transition hover:bg-sky-100"
            >
              <Volume2 className="h-3 w-3" />
              <span>Sentence</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional kicker (flat text, no inner box) */}
      {turn.kicker && (
        <p className={`mb-1.5 text-xs leading-snug font-extrabold ${kickerColor}`}>
          {turn.kicker}
        </p>
      )}

      {/* Vox's actual spoken message */}
      <StyledCoachText
        text={turn.message}
        optionA={optionA}
        optionB={optionB}
      />
    </div>
  );
}