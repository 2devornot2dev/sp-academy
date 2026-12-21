// components/sheets/ai-sidebar/coach-instructions-box.tsx
"use client";

import React from "react";
import { Check } from "lucide-react";
import type {
  AiSessionPhase,
  PracticeSubStep,
} from "./use-sheet-livekit-stage";

interface CoachInstructionsBoxProps {
  aiPhase: AiSessionPhase;
  practiceSubStep: PracticeSubStep;
  stepType?: string;
  optionA?: string;
  optionB?: string;
  correctAnswer?: string;
  fullSentence?: string;
  practicePicked?: string | null;
  targets: string[];
}

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractSubjectFromSentence(
  fullSentence?: string,
  correctAnswer?: string,
): string | null {
  if (!fullSentence || !correctAnswer) return null;
  const rx = new RegExp(
    `^(.+?)\\s+${escapeRegExp(correctAnswer.trim())}(?![\\p{L}\\p{N}])`,
    "iu",
  );
  const m = fullSentence.trim().match(rx);
  if (m?.[1] && m[1].trim().split(/\s+/).length <= 3) {
    return m[1].trim();
  }
  return null;
}

function StepRow({
  index,
  state,
  children,
}: {
  index: number;
  state: "active" | "done" | "upcoming";
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span
        className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-black ${
          state === "done"
            ? "bg-emerald-500 text-white"
            : state === "active"
              ? "bg-blue-600 text-white"
              : "bg-slate-200 text-slate-500"
        }`}
      >
        {state === "done" ? <Check className="h-3 w-3 stroke-[3]" /> : index}
      </span>
      <div
        className={`text-[13.5px] leading-snug ${
          state === "active"
            ? "font-bold text-slate-800"
            : state === "done"
              ? "font-semibold text-slate-400 line-through decoration-slate-300"
              : "font-medium text-slate-400"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function CoachInstructionsBox({
  aiPhase,
  practiceSubStep,
  stepType,
  optionA,
  optionB,
  correctAnswer,
  fullSentence,
  practicePicked,
  targets,
}: CoachInstructionsBoxProps) {
  const isMistake =
    (aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
    stepType === "MISTAKE_ENDING";

  const isPickVerb =
    (aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
    !isMistake &&
    practiceSubStep === "PICK_VERB";

  const isPronounce =
    (aiPhase === "REVIEW" || aiPhase === "PRACTICE") &&
    !isMistake &&
    practiceSubStep === "PRONOUNCE";

  const subject = extractSubjectFromSentence(fullSentence, correctAnswer);
  const verbLabel = targets.length > 0 ? targets.join(" & ") : "these verbs";

  const wasWrongPick =
    Boolean(practicePicked) &&
    Boolean(correctAnswer) &&
    practicePicked!.trim().toLowerCase() !==
      correctAnswer!.trim().toLowerCase();

  const badge = isPickVerb
    ? "Step 1 of 2"
    : isPronounce
      ? "Step 2 of 2"
      : isMistake
        ? "Quick Review"
        : aiPhase === "QA"
          ? "Optional"
          : "Next Steps";

  return (
    <div className="w-full rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
          Instructions
        </span>
        <span className="text-[10px] font-black tracking-wider text-blue-600 uppercase">
          {badge}
        </span>
      </div>

      {/* PRACTICE: STEP A (PICK VERB) or STEP B (PRONOUNCE) */}
      {(isPickVerb || isPronounce) && (
        <div className="space-y-2.5">
          <StepRow index={1} state={isPronounce ? "done" : "active"}>
            {isPronounce ? (
              <span>
                Matched <strong className="text-slate-600">{correctAnswer}</strong>
                {subject ? ` for ${subject}` : ""}
              </span>
            ) : (
              <span>
                Tap{" "}
                {optionA && (
                  <span className="rounded bg-sky-100/90 px-1 font-extrabold text-blue-700">
                    {optionA}
                  </span>
                )}{" "}
                or{" "}
                {optionB && (
                  <span className="rounded bg-purple-100/90 px-1 font-extrabold text-purple-700">
                    {optionB}
                  </span>
                )}
                {subject ? (
                  <>
                    {" "}
                    for <strong className="font-black text-slate-900">{subject}</strong>
                  </>
                ) : null}{" "}
                below
                {wasWrongPick && (
                  <span className="mt-1 block text-xs font-extrabold text-rose-600">
                    Not &ldquo;{practicePicked}&rdquo; — try the other verb!
                  </span>
                )}
              </span>
            )}
          </StepRow>

          <StepRow index={2} state={isPronounce ? "active" : "upcoming"}>
            {isPronounce && fullSentence ? (
              <span>
                Tap the mic below and say{" "}
                <strong className="font-black text-blue-700">
                  {fullSentence}
                </strong>{" "}
                out loud once
              </span>
            ) : (
              <span>Tap the mic and say the full sentence out loud once</span>
            )}
          </StepRow>
        </div>
      )}

      {/* MISTAKE REVIEW */}
      {isMistake && (
        <div className="space-y-2.5">
          <StepRow index={1} state="active">
            Check the correct form
            {fullSentence ? (
              <>
                :{" "}
                <strong className="font-black text-blue-700">
                  {fullSentence}
                </strong>
              </>
            ) : null}
          </StepRow>
          <StepRow index={2} state="upcoming">
            Tap <strong>Got It — Next Step</strong> below when ready
          </StepRow>
        </div>
      )}

      {/* Q&A */}
      {aiPhase === "QA" && (
        <div className="space-y-2.5">
          <StepRow index={1} state="active">
            Tap <strong>Ask by Voice</strong> or type a question about{" "}
            <strong className="text-blue-700">{verbLabel}</strong>
          </StepRow>
          <StepRow index={2} state="upcoming">
            All set? Tap <strong>No Questions</strong> below to finish
          </StepRow>
        </div>
      )}

      {/* OUTRO */}
      {aiPhase === "OUTRO" && (
        <div className="space-y-2.5">
          <StepRow index={1} state="done">
            Digital drills &amp; voice review complete
          </StepRow>
          <StepRow index={2} state="active">
            Write your answers on paper and tap{" "}
            <strong>Upload Paper Photo</strong> (or upload later)
          </StepRow>
        </div>
      )}
    </div>
  );
}