// components/sheets/ai-sidebar/coach-transcript-text.tsx
"use client";

import React from "react";

interface CoachTranscriptTextProps {
  text: string;
  /** First practice button (styled sky/blue) */
  optionA?: string;
  /** Second practice button (styled purple/indigo) */
  optionB?: string;
  /** Target verbs on this sheet (e.g. ["être"]) */
  targets?: string[];
  /** Strip redundant "Round 2 of 4:" prefix since the top bar shows it */
  stripRoundPrefix?: boolean;
}

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function CoachTranscriptText({
  text,
  optionA,
  optionB,
  targets = [],
  stripRoundPrefix = true,
}: CoachTranscriptTextProps) {
  let cleaned = text.trim();

  // 1. Strip any outer wrapping quotes
  cleaned = cleaned.replace(/^[“"]|[”"]$/g, "");

  // 2. Strip redundant "Round 2 of 4:" prefix (already in header)
  if (stripRoundPrefix) {
    cleaned = cleaned.replace(/^Round\s+\d+\s+of\s+\d+:\s*/i, "");
  }

  const normA = optionA?.trim().toLowerCase() || "";
  const normB = optionB?.trim().toLowerCase() || "";

  const getPillClass = (word: string) => {
    const lower = word.trim().toLowerCase();
    if (normA && lower === normA) {
      return "border-sky-300 bg-sky-50 text-blue-700";
    }
    if (normB && lower === normB) {
      return "border-purple-300 bg-purple-50 text-purple-700";
    }
    // Full French sentence (e.g. Step B: `Tu es très gentil.`)
    if (word.trim().split(/\s+/).length >= 3) {
      return "border-blue-200 bg-blue-50/90 text-blue-800";
    }
    // Subject pronoun or target verb (e.g. `Tu`, `être`)
    return "border-slate-300 bg-slate-100 text-slate-900";
  };

  // Tokenize `code`, **bold**, *italic*, or legacy "quoted" text
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|"[^"]+")/g;
  const tokens = cleaned.split(tokenRegex);

  // Unicode-safe matcher to highlight unquoted target verbs (e.g. "être")
  const cleanTargets = targets.map((t) => t.trim()).filter(Boolean);
  const targetRegex =
    cleanTargets.length > 0
      ? new RegExp(
          `(?<![\\p{L}\\p{N}-])(${cleanTargets.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}-])`,
          "giu",
        )
      : null;

  const renderPlainWithTargets = (plain: string, keyPrefix: string) => {
    if (!targetRegex) return plain;
    const subParts = plain.split(targetRegex);
    return subParts.map((sub, i) => {
      if (!sub) return null;
      const isTarget = cleanTargets.some(
        (t) => t.toLowerCase() === sub.toLowerCase(),
      );
      if (isTarget) {
        return (
          <span
            key={`${keyPrefix}-t-${i}`}
            className="mx-0.5 inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 font-extrabold text-blue-700"
          >
            {sub}
          </span>
        );
      }
      return <React.Fragment key={`${keyPrefix}-p-${i}`}>{sub}</React.Fragment>;
    });
  };

  return (
    <p className="text-[14px] leading-relaxed font-medium text-slate-700">
      {tokens.map((part, idx) => {
        if (!part) return null;

        // 1. `target word / sentence` -> Styled pill
        if (part.startsWith("`") && part.endsWith("`")) {
          const inner = part.slice(1, -1);
          return (
            <span
              key={idx}
              className={`mx-0.5 inline-flex items-center rounded-lg border px-2 py-0.5 font-extrabold ${getPillClass(inner)}`}
            >
              {inner}
            </span>
          );
        }

        // 2. **emphasis / pronoun** -> Dark crisp highlight
        if (part.startsWith("**") && part.endsWith("**")) {
          const inner = part.slice(2, -2);
          return (
            <strong
              key={idx}
              className="mx-0.5 rounded-md bg-slate-100 px-1.5 py-0.5 font-black text-slate-900"
            >
              {inner}
            </strong>
          );
        }

        // 3. *English translation* -> Soft italic
        if (part.startsWith("*") && part.endsWith("*")) {
          const inner = part.slice(1, -1);
          return (
            <em key={idx} className="font-semibold text-slate-500">
              {inner}
            </em>
          );
        }

        // 4. Legacy "quoted" tokens (handles existing SPEAK_STEP strings immediately)
        if (part.startsWith('"') && part.endsWith('"')) {
          const inner = part.slice(1, -1);
          const wordCount = inner.trim().split(/\s+/).length;

          // Short word like "es", "est", "Tu" -> Matching pill badge
          if (wordCount <= 2) {
            return (
              <span
                key={idx}
                className={`mx-0.5 inline-flex items-center rounded-lg border px-2 py-0.5 font-extrabold ${getPillClass(inner)}`}
              >
                {inner}
              </span>
            );
          }

          // Longer English phrase like "You are very kind." -> Clean italic quote
          return (
            <span key={idx} className="font-semibold italic text-slate-600">
              &ldquo;{inner}&rdquo;
            </span>
          );
        }

        // 5. Plain text (auto-highlights target verbs like "être")
        return (
          <React.Fragment key={idx}>
            {renderPlainWithTargets(part, String(idx))}
          </React.Fragment>
        );
      })}
    </p>
  );
}