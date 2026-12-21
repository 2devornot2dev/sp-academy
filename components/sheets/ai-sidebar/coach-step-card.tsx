// components/sheets/ai-sidebar/coach-step-card.tsx
"use client";

import React from "react";
import {
  Check,
  Lightbulb,
  MessageCircle,
  Pencil,
  Sparkles,
  Trophy,
  Volume2,
} from "lucide-react";
import type { AiSessionPhase } from "./use-sheet-livekit-stage";

interface CoachStepCardProps {
  coachName: string;
  aiPhase: AiSessionPhase;
  practiceSubStep: "PICK_VERB" | "PRONOUNCE";
  agentSubtitle: string;
  agentTranslation: string;
  optionA?: string;
  optionB?: string;
  correctAnswer?: string;
  fullSentence?: string;
  stepType?: string;
  practicePicked?: string | null;
  targets: string[];
  onReplayCoach: () => void;
  onHearSentence?: () => void;
}

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Pulls the subject pronoun (e.g. "Je", "Tu", "Il") from the prompt or sentence */
function extractSubject(
  subtitle: string,
  fullSentence?: string,
  correctAnswer?: string,
): string | null {
  // 1. Match `for "Je"` or ``for `Je` `` in coach prompt
  const forMatch = subtitle.match(/for\s+[`"“]([^`"”]+)[`"”]/i);
  if (forMatch?.[1]) return forMatch[1].trim();

  // 2. Fallback: words right before the verb in the full sentence
  if (fullSentence && correctAnswer) {
    const rx = new RegExp(
      `^(.+?)\\s+${escapeRegExp(correctAnswer)}(?![\\p{L}\\p{N}])`,
      "iu",
    );
    const m = fullSentence.trim().match(rx);
    if (m?.[1] && m[1].trim().split(/\s+/).length <= 3) {
      return m[1].trim();
    }
  }
  return null;
}

/** Pulls a short celebration/praise kicker if the prompt starts with one (e.g. Round 1) */
function extractIntroPraise(subtitle: string): string | null {
  const cleaned = subtitle.trim().replace(/^[“"]|[”"]$/g, "");
  // Cut everything from "Round X of Y:" or "To say" onward
  const beforeTask = cleaned
    .split(/(?:Round\s+\d+\s+of\s+\d+:|To say\s+)/i)[0]
    ?.trim();
  if (!beforeTask || beforeTask.length < 8) return null;

  // Keep only the first punchy sentence (drop "Let's lock them in with 4 quick rounds.")
  const firstSentence = beforeTask.split(/(?<=[!.])\s+/)[0]?.trim() || "";
  // Clean verbose "(Singulier) and être (Pluriel)" noise into a crisp kicker
  const tidy = firstSentence
    .replace(/\s*\(Singulier\)\s*and\s+[^\s!]+\s*\(Pluriel\)/gi, "")
    .replace(/[`*]/g, "")
    .trim();

  return tidy || null;
}

/** Highlights the target verb cleanly inside a focal French sentence */
function HighlightedSentence({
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
            className="rounded-md bg-blue-100/90 px-1.5 py-0.5 text-blue-700"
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

/** Clean inline formatting for free-form teacher notes (no chunky borders breaking line-height) */
function FormattedNoteLine({ text }: { text: string }) {
  const cleaned = text.trim().replace(/^[“"]|[”"]$/g, "");
  const parts = cleaned.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|"[^"]+")/g);

  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <span
              key={i}
              className="rounded bg-blue-50 px-1 font-extrabold text-blue-700"
            >
              {part.slice(1, -1)}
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
          if (inner.trim().split(/\s+/).length <= 3) {
            return (
              <span
                key={i}
                className="rounded bg-blue-50 px-1 font-extrabold text-blue-700"
              >
                {inner}
              </span>
            );
          }
          return (
            <span key={i} className="font-semibold italic text-slate-600">
              &ldquo;{inner}&rdquo;
            </span>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
}

/** Splits multi-sentence AI replies into clean, airy left-aligned lines */
function splitIntoLines(text: string): string[] {
  const cleaned = text
    .trim()
    .replace(/^[“"]|[”"]$/g, "")
    .replace(/^Round\s+\d+\s+of\s+\d+:\s*/i, "");
  return cleaned
    .split(/(?<=[.!?])\s+(?=[A-ZÀ-ÿ`"“])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function CoachStepCard({
  coachName,
  aiPhase,
  practiceSubStep,
  agentSubtitle,
  agentTranslation,
  optionA,
  optionB,
  correctAnswer,
  fullSentence,
  stepType,
  practicePicked,
  targets,
  onReplayCoach,
  onHearSentence,
}: CoachStepCardProps) {
  const cleanTargets = targets
    .map((t) => t.replace(/\s*\((Singulier|Pluriel)\)/gi, "").trim())
    .filter(Boolean);
  const uniqueTargets = Array.from(new Set(cleanTargets));
  const verbLabel =
    uniqueTargets.length > 0 ? uniqueTargets.join(" & ") : "your verbs";

  const isMistakeStep =
    (aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
    stepType === "MISTAKE_ENDING";

  const isPickVerbStep =
    (aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
    !isMistakeStep &&
    practiceSubStep === "PICK_VERB";

  const isPronounceStep =
    (aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
    !isMistakeStep &&
    practiceSubStep === "PRONOUNCE";

  const isQaIntro =
    aiPhase === "QA" &&
    /any questions|before we wrap up|pronunciation rounds/i.test(agentSubtitle);

  const wasWrongPick =
    Boolean(practicePicked) &&
    Boolean(correctAnswer) &&
    practicePicked!.trim().toLowerCase() !==
      correctAnswer!.trim().toLowerCase();

  const subject = extractSubject(agentSubtitle, fullSentence, correctAnswer);
  const introPraise = extractIntroPraise(agentSubtitle);

  return (
    <div className="w-full overflow-hidden rounded-2xl border-2 border-slate-200/90 bg-white shadow-2xs">
      {/* ================= 1. STEP A: PICK THE VERB ================= */}
      {isPickVerbStep && (
        <>
          {wasWrongPick ? (
            <div className="flex items-center gap-2 border-b border-rose-100 bg-rose-50 px-3.5 py-2 text-left text-xs font-extrabold text-rose-700">
              <Lightbulb className="h-3.5 w-3.5 shrink-0" />
              <span>
                Not quite &ldquo;{practicePicked}&rdquo; — check the blue row
                {subject ? ` for ${subject}` : ""}!
              </span>
            </div>
          ) : introPraise ? (
            <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-50/90 px-3.5 py-2 text-left text-xs font-extrabold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>{introPraise}</span>
            </div>
          ) : null}

          <div className="space-y-3 p-4 text-left">
            {/* Step 1 */}
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-black text-white">
                1
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-[13.5px] font-bold text-slate-800">
                <span>Pick</span>
                {optionA && (
                  <span className="rounded-lg border border-sky-300 bg-sky-50 px-2 py-0.5 text-xs font-black text-blue-700">
                    {optionA}
                  </span>
                )}
                <span className="text-xs font-semibold text-slate-400">or</span>
                {optionB && (
                  <span className="rounded-lg border border-purple-300 bg-purple-50 px-2 py-0.5 text-xs font-black text-purple-700">
                    {optionB}
                  </span>
                )}
                {subject && (
                  <>
                    <span className="text-xs font-semibold text-slate-400">
                      for
                    </span>
                    <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-black text-white">
                      {subject}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-black text-slate-600">
                2
              </span>
              <span className="text-[13px] font-semibold text-slate-500">
                Say the full sentence out loud once
              </span>
            </div>
          </div>
        </>
      )}

      {/* ================= 2. STEP B: PRONOUNCE SENTENCE ================= */}
      {isPronounceStep && (
        <>
          <div className="flex items-center gap-1.5 border-b border-emerald-100 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800">
            <Check className="h-3.5 w-3.5 stroke-[3] text-emerald-600" />
            <span>Spot on! Now say it out loud:</span>
          </div>

          <div className="space-y-1.5 px-4 py-4 text-center">
            <p className="text-[17px] leading-snug font-black text-slate-900">
              {fullSentence ? (
                <HighlightedSentence
                  sentence={fullSentence}
                  verb={correctAnswer}
                />
              ) : (
                <FormattedNoteLine text={agentSubtitle} />
              )}
            </p>
            {agentTranslation && (
              <p className="text-xs font-semibold italic text-slate-400">
                &ldquo;{agentTranslation}&rdquo;
              </p>
            )}
          </div>
        </>
      )}

      {/* ================= 3. MISTAKE REVIEW CARD ================= */}
      {isMistakeStep && (
        <>
          <div className="flex items-center gap-1.5 border-b border-amber-100 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-800">
            <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
            <span>Quick Review</span>
          </div>

          <div className="space-y-2.5 p-4 text-left">
            <div className="space-y-1.5 text-[13.5px] leading-relaxed font-medium text-slate-700">
              {splitIntoLines(agentSubtitle).map((line, i) => (
                <p key={i}>
                  <FormattedNoteLine text={line} />
                </p>
              ))}
            </div>

            {fullSentence && (
              <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2 text-sm font-black text-slate-900">
                <Check className="h-3.5 w-3.5 shrink-0 stroke-[3] text-blue-600" />
                <span>
                  <HighlightedSentence
                    sentence={fullSentence}
                    verb={correctAnswer}
                  />
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {/* ================= 4. Q&A PHASE ================= */}
      {aiPhase === "QA" && (
        <>
          <div className="flex items-center gap-1.5 border-b border-purple-100 bg-purple-50/80 px-3.5 py-2 text-xs font-extrabold text-purple-800">
            <MessageCircle className="h-3.5 w-3.5 text-purple-600" />
            <span>{isQaIntro ? "Worksheet Q&A" : `${coachName}'s Answer`}</span>
          </div>

          {isQaIntro ? (
            <div className="space-y-1.5 p-4 text-left">
              <p className="text-sm font-black text-slate-900">
                Any questions about{" "}
                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">
                  {verbLabel}
                </span>
                ?
              </p>
              <p className="text-xs leading-relaxed font-medium text-slate-500">
                Tap <strong className="text-slate-700">Ask by Voice</strong> or
                type below — or tap{" "}
                <strong className="text-slate-700">No Questions</strong> to
                finish.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5 p-4 text-left text-[13.5px] leading-relaxed font-medium text-slate-700">
              {splitIntoLines(agentSubtitle).map((line, i) => (
                <p key={i}>
                  <FormattedNoteLine text={line} />
                </p>
              ))}
            </div>
          )}
        </>
      )}

      {/* ================= 5. OUTRO / SESSION COMPLETE ================= */}
      {aiPhase === "OUTRO" && (
        <>
          <div className="flex items-center gap-1.5 border-b border-emerald-100 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800">
            <Trophy className="h-3.5 w-3.5 text-emerald-600" />
            <span>Session Complete</span>
          </div>

          <div className="space-y-3 p-4 text-left">
            <p className="text-sm font-black text-slate-900">
              Great work locking in{" "}
              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">
                {verbLabel}
              </span>
              !
            </p>

            <div className="space-y-2 text-xs font-semibold text-slate-600">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
                <span>Keep practicing those endings out loud</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                  <Pencil className="h-2.5 w-2.5" />
                </span>
                <span>
                  Write your answers on paper &amp; upload a photo to finish the
                  sheet
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================= COMPACT AUDIO FOOTER ================= */}
      <div className="flex items-center justify-center gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2">
        <button
          type="button"
          onClick={onReplayCoach}
          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 shadow-2xs ring-1 ring-slate-200/80 transition hover:bg-sky-50 hover:text-blue-600"
        >
          <Volume2 className="h-3 w-3" />
          <span>Hear {coachName}</span>
        </button>

        {onHearSentence && aiPhase !== "OUTRO" && (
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