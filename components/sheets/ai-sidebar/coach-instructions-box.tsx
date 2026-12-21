// components/sheets/ai-sidebar/coach-instructions-box.tsx
"use client";

import React from "react";
import { Check, Mic } from "lucide-react";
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

function GuideRow({
  num,
  state,
  rightIcon,
  children,
}: {
  num: string;
  state: "active" | "done" | "upcoming";
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-2.5 py-1">
      <div className="flex items-start gap-2 text-[13px] leading-snug">
        {state === "done" ? (
          <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
            <Check className="h-2.5 w-2.5 stroke-[3]" />
          </span>
        ) : (
          <span
            className={`shrink-0 font-black tabular-nums ${
              state === "active" ? "text-blue-600" : "text-slate-400"
            }`}
          >
            {num} &bull;
          </span>
        )}

        <div
          className={
            state === "active"
              ? "font-bold text-slate-900"
              : state === "done"
                ? "font-semibold text-slate-400 line-through decoration-slate-300"
                : "font-medium text-slate-500"
          }
        >
          {children}
        </div>
      </div>

      {rightIcon && (
        <span
          className={`mt-0.5 shrink-0 ${
            state === "active" ? "text-blue-600" : "text-slate-400"
          }`}
        >
          {rightIcon}
        </span>
      )}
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

  const headerLabel = isPickVerb
    ? "Learning Guide • Step 1 of 2"
    : isPronounce
      ? "Learning Guide • Step 2 of 2"
      : isMistake
        ? "Learning Guide • Quick Review"
        : aiPhase === "QA"
          ? "Learning Guide • Q&A"
          : "Learning Guide • Next Steps";

  const progressPct = isPickVerb
    ? "w-1/2"
    : isPronounce || aiPhase === "OUTRO"
      ? "w-full"
      : "w-1/2";

  return (
    <div className="w-full shrink-0 border-t border-slate-200/90 bg-slate-100/95 px-4 py-3 text-left">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-black tracking-wider text-slate-500 uppercase">
          {headerLabel}
        </span>
        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200/90">
          <div
            className={`h-full rounded-full bg-gradient-to-r from-blue-500 to-teal-400 transition-all duration-300 ${progressPct}`}
          />
        </div>
      </div>

      {/* PRACTICE: STEP 1 (PICK VERB) / STEP 2 (PRONOUNCE) */}
      {(isPickVerb || isPronounce) && (
        <div className="divide-y divide-slate-200/70">
          <div className="pb-1.5">
            <GuideRow num="01" state={isPronounce ? "done" : "active"}>
              {isPronounce ? (
                <span>
                  Tapped <strong>{correctAnswer}</strong>
                  {subject ? ` for ${subject}` : ""}
                </span>
              ) : (
                <span>
                  Tap{" "}
                  {optionA && (
                    <span className="rounded bg-sky-100 px-1.5 py-0.5 font-extrabold text-blue-700">
                      {optionA}
                    </span>
                  )}{" "}
                  or{" "}
                  {optionB && (
                    <span className="rounded bg-purple-100 px-1.5 py-0.5 font-extrabold text-purple-700">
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
                      Not &ldquo;{practicePicked}&rdquo; — try the other option!
                    </span>
                  )}
                </span>
              )}
            </GuideRow>
          </div>

          <div className="pt-1.5">
            <GuideRow
              num="02"
              state={isPronounce ? "active" : "upcoming"}
              rightIcon={<Mic className="h-3.5 w-3.5" />}
            >
              {isPronounce && fullSentence ? (
                <span>
                  Tap the mic and say{" "}
                  <strong className="font-black text-blue-700">
                    {fullSentence}
                  </strong>{" "}
                  out loud once
                </span>
              ) : (
                <span>Tap the mic and say the full sentence out loud once</span>
              )}
            </GuideRow>
          </div>
        </div>
      )}

      {/* MISTAKE REVIEW */}
      {isMistake && (
        <div className="divide-y divide-slate-200/70">
          <div className="pb-1.5">
            <GuideRow num="01" state="active">
              Check the correct form
              {fullSentence ? (
                <>
                  :{" "}
                  <strong className="font-black text-blue-700">
                    {fullSentence}
                  </strong>
                </>
              ) : null}
            </GuideRow>
          </div>
          <div className="pt-1.5">
            <GuideRow num="02" state="upcoming">
              Tap <strong>Got It — Next Step</strong> below when ready
            </GuideRow>
          </div>
        </div>
      )}

      {/* Q&A */}
      {aiPhase === "QA" && (
        <div className="divide-y divide-slate-200/70">
          <div className="pb-1.5">
            <GuideRow
              num="01"
              state="active"
              rightIcon={<Mic className="h-3.5 w-3.5" />}
            >
              Ask by voice or type a question about{" "}
              <strong className="text-blue-700">{verbLabel}</strong>
            </GuideRow>
          </div>
          <div className="pt-1.5">
            <GuideRow num="02" state="upcoming">
              All set? Tap <strong>No Questions</strong> below to finish
            </GuideRow>
          </div>
        </div>
      )}

      {/* OUTRO */}
      {aiPhase === "OUTRO" && (
        <div className="divide-y divide-slate-200/70">
          <div className="pb-1.5">
            <GuideRow num="01" state="done">
              Digital drills &amp; voice review complete
            </GuideRow>
          </div>
          <div className="pt-1.5">
            <GuideRow num="02" state="active">
              Write your answers on paper &amp; tap{" "}
              <strong>Upload Paper Photo</strong> (or upload later)
            </GuideRow>
          </div>
        </div>
      )}
    </div>
  );
}