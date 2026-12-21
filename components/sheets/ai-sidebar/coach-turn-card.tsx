// components/sheets/ai-sidebar/coach-turn-card.tsx
"use client";

import React from "react";
import {
  CheckCircle2,
  Lightbulb,
  MessageCircle,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { CoachTurn } from "./use-sheet-livekit-stage";

interface CoachTurnCardProps {
  coachName: string;
  turn: CoachTurn;
  optionA?: string;
  optionB?: string;
  correctAnswer?: string;
  showHearSentence?: boolean;
  onReplayCoach: () => void;
  onHearSentence?: () => void;
}

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Pure typographic inline emphasis — NO borders or vertical padding that break line-height.
 * Matches button colors: optionA = blue, optionB = purple, pronouns = crisp dark bold.
 */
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

  // Split multi-sentence text into clean, airy paragraphs (max 2 sentences per block)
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
                // Short quoted word ("suis", "sont", "Tu") -> crisp inline highlight
                if (inner.trim().split(/\s+/).length <= 2) {
                  return (
                    <span key={i} className={getWordStyle(inner)}>
                      {inner}
                    </span>
                  );
                }
                // English meaning phrase ("You are very kind.") -> soft italic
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

/** Highlights the conjugated verb inside a focal French sentence block */
function HighlightedFocusSentence({
  sentence,
  verb,
}: {
  sentence: string;
  verb?: string;
}) {
  if (!verb?.trim()) return <>{sentence}</>;
  const rx = new RegExp(
    `(?<![\\p{L}\\p{N}])(${escapeRegExp(verb.trim())})(?![\\p{L}\\p{N}])`,
    "giu",
  );
  const parts = sentence.split(rx);
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === verb.trim().toLowerCase() ? (
          <span
            key={i}
            className="rounded bg-blue-100/90 px-1 text-blue-700"
          >
            {part}
          </span>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

export function CoachTurnCard({
  coachName,
  turn,
  optionA,
  optionB,
  correctAnswer,
  showHearSentence,
  onReplayCoach,
  onHearSentence,
}: CoachTurnCardProps) {
  const tone = turn.tone || "default";

  const kickerStyles =
    tone === "success"
      ? "border-emerald-100 bg-emerald-50/80 text-emerald-800"
      : tone === "warning"
        ? "border-amber-100 bg-amber-50/90 text-amber-800"
        : tone === "qa"
          ? "border-purple-100 bg-purple-50/80 text-purple-800"
          : "border-slate-100 bg-slate-50/80 text-slate-600";

  const KickerIcon =
    tone === "success"
      ? CheckCircle2
      : tone === "warning"
        ? Lightbulb
        : tone === "qa"
          ? MessageCircle
          : Sparkles;

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-xs">
      {/* 1. Optional Kicker / Feedback Header (only when present) */}
      {turn.kicker && (
        <div
          className={`flex items-start gap-2 border-b px-4 py-2.5 text-xs leading-snug font-extrabold ${kickerStyles}`}
        >
          <KickerIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{turn.kicker}</span>
        </div>
      )}

      {/* 2. Vox's Actual Spoken Message (ALWAYS visible) */}
      <div className="space-y-3 px-4 py-3.5">
        {!turn.kicker && (
          <span className="block text-[10px] font-black tracking-wider text-slate-400 uppercase">
            {coachName} says
          </span>
        )}

        <StyledCoachText
          text={turn.message}
          optionA={optionA}
          optionB={optionB}
        />

        {/* 3. Optional Focal Sentence Block (Step B Pronounce / Mistake Review) */}
        {turn.focusPhrase && (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 px-3.5 py-2.5">
            <p className="text-[15px] leading-snug font-black text-slate-900">
              <HighlightedFocusSentence
                sentence={turn.focusPhrase}
                verb={correctAnswer}
              />
            </p>
            {turn.subtext && (
              <p className="mt-0.5 text-xs font-medium italic text-slate-500">
                &ldquo;{turn.subtext}&rdquo;
              </p>
            )}
          </div>
        )}

        {/* 4. Optional Subtext (only when not already shown inside focusPhrase) */}
        {turn.subtext && !turn.focusPhrase && (
          <p className="text-xs font-medium text-slate-400">{turn.subtext}</p>
        )}
      </div>

      {/* 5. Compact Audio Action Footer */}
      <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-2">
        <button
          type="button"
          onClick={onReplayCoach}
          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200/80 transition hover:bg-sky-50 hover:text-blue-600"
        >
          <Volume2 className="h-3 w-3" />
          <span>Hear {coachName}</span>
        </button>

        {showHearSentence && onHearSentence && (
          <button
            type="button"
            onClick={onHearSentence}
            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-blue-600 ring-1 ring-sky-200/70 transition hover:bg-sky-100"
          >
            <Volume2 className="h-3 w-3" />
            <span>Hear Sentence</span>
          </button>
        )}
      </div>
    </div>
  );
}