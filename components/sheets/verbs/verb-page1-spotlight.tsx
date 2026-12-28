// components/sheets/verbs/verb-page1-spotlight.tsx
"use client";

import React, { useMemo, useState } from "react";
import { Volume2 } from "lucide-react";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { resolveEndingPattern } from "./verb-ending-patterns";

function extractEndingsPills(
  verb: string,
  rows: Array<{ subject: string; conjugation: string }>,
): Array<{ subject: string; badge: string }> {
  const cleanVerb = (verb || "").trim().toLowerCase();
  const baseStem =
    cleanVerb.length > 3 && /(er|ir|re|ar)$/i.test(cleanVerb)
      ? cleanVerb.slice(0, -2)
      : "";

  const matchesStem =
    baseStem.length >= 2 &&
    rows.length > 0 &&
    rows.every((r) =>
      (r.conjugation || "").trim().toLowerCase().startsWith(baseStem),
    );

  return rows.slice(0, 3).map((r) => {
    const subj = (r.subject || "").trim();
    const conj = (r.conjugation || "").trim();
    if (matchesStem && conj.length > baseStem.length) {
      return { subject: subj, badge: `-${conj.slice(baseStem.length)}` };
    }
    return { subject: subj, badge: conj };
  });
}

export function VerbPage1Spotlight() {
  const { sheet, targetLangCode, verbIntros, tables, speakText } = useSheet();

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [introSlide, setIntroSlide] = useState<"MEANING" | "ENDINGS">(
    "MEANING",
  );

  const isSecondVerb = spotlightIdx === 1;
  const activeTable = tables[spotlightIdx] || tables[0];

  const activeIntro = useMemo(() => {
    if (!activeTable) return verbIntros[0];
    return (
      verbIntros.find(
        (i) => i.verb.toLowerCase() === activeTable.verb.toLowerCase(),
      ) || verbIntros[spotlightIdx]
    );
  }, [verbIntros, activeTable, spotlightIdx]);

  const patternData = useMemo(
    () =>
      activeTable
        ? resolveEndingPattern(activeTable, activeIntro, targetLangCode)
        : null,
    [activeTable, activeIntro, targetLangCode],
  );

  const endingsPills = useMemo(
    () =>
      activeTable
        ? extractEndingsPills(activeTable.verb, activeTable.rows || [])
        : [],
    [activeTable],
  );

  if (!activeTable) return null;

  const exampleSentence =
    activeIntro?.exampleTarget ||
    (activeTable as any)?.exampleSentence ||
    `${activeTable.rows?.[0]?.subject || ""} ${activeTable.rows?.[0]?.conjugation || ""}`;
  const exampleTranslation =
    activeIntro?.exampleNative ||
    (activeTable as any)?.exampleTranslation ||
    activeTable.rows?.[0]?.translation ||
    "";

  const formsList = (activeTable.rows || []).map((r) => r.conjugation);
  const verbMeaning = activeIntro?.meaning || activeTable.meaning;

  const accentText = isSecondVerb
    ? "text-purple-600 dark:text-purple-400"
    : "text-blue-600 dark:text-sky-400";
  const watermarkText = isSecondVerb
    ? "text-purple-200/60 dark:text-purple-500/10"
    : "text-sky-200/75 dark:text-sky-500/10";
  const containerStyle = isSecondVerb
    ? "border-purple-200/90 bg-purple-50/30 dark:border-purple-500/30 dark:bg-zinc-900"
    : "border-sky-200/90 bg-sky-50/30 dark:border-sky-500/30 dark:bg-zinc-900";

  return (
    <Reveal
      key={`spotlight-${activeTable.id}`}
      y={14}
      delay={0.1}
      className={`flex h-full flex-1 flex-col justify-between rounded-3xl border-2 px-6 py-5 transition-colors duration-300 ${containerStyle}`}
    >
      {/* 1. TOP BAR */}
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 pb-3 dark:border-zinc-800">
        <div className="inline-flex rounded-xl bg-slate-200/70 p-0.5 dark:bg-zinc-950">
          {tables.map((t, idx) => {
            const isActive = spotlightIdx === idx;
            const activePill =
              idx === 0
                ? "bg-blue-600 text-white shadow-2xs"
                : "bg-purple-600 text-white shadow-2xs";
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSpotlightIdx(idx)}
                className={`rounded-lg px-3.5 py-1 text-xs font-black transition ${
                  isActive
                    ? activePill
                    : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                {idx + 1}. {t.verb}
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-0.5 text-xs font-bold dark:bg-zinc-950">
          <button
            type="button"
            onClick={() => setIntroSlide("MEANING")}
            className={`rounded-lg px-3.5 py-1 transition ${
              introSlide === "MEANING"
                ? `bg-white ${accentText} shadow-2xs dark:bg-zinc-800`
                : "text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            Meaning &amp; Endings
          </button>
          <button
            type="button"
            onClick={() => setIntroSlide("ENDINGS")}
            className={`rounded-lg px-3.5 py-1 transition ${
              introSlide === "ENDINGS"
                ? `bg-white ${accentText} shadow-2xs dark:bg-zinc-800`
                : "text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            Full Pattern
          </button>
        </div>
      </div>

      {/* 2. BODY */}
      {introSlide === "MEANING" ? (
        <div className="flex flex-1 flex-col justify-between pt-4">
          <div className="space-y-3">
            <div className="relative flex items-baseline gap-3 pt-1">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -top-3 left-1 select-none font-serif text-5xl font-black italic tracking-tight sm:text-6xl ${watermarkText}`}
              >
                {activeTable.verb}
              </span>

              <h3
                className={`relative z-10 font-serif text-3xl font-black italic tracking-tight sm:text-4xl ${accentText}`}
              >
                {activeTable.verb}
              </h3>

              <span className="relative z-10 text-sm font-semibold italic text-slate-400 sm:text-base dark:text-zinc-400">
                — &ldquo;{verbMeaning}&rdquo;
              </span>
            </div>

            <p className="line-clamp-2 text-sm font-medium leading-relaxed text-slate-700 dark:text-zinc-300">
              {activeIntro?.whenToUse ||
                `Use ${activeTable.verb} (${verbMeaning}) to build core everyday sentences in ${sheet.targetLanguage}.`}
            </p>

            {/* Scannable Subject -> Ending Pills (replaces tiny Tip text) */}
            {endingsPills.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {endingsPills.map((p, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-baseline gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 shadow-2xs dark:border-zinc-700 dark:bg-zinc-950"
                  >
                    <span className="font-serif text-sm font-bold text-slate-500 dark:text-zinc-400">
                      {p.subject}
                    </span>
                    <span
                      className={`font-mono text-base font-black ${accentText}`}
                    >
                      {p.badge}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Example in Context */}
          <div className="mt-3 flex items-center justify-between gap-4 border-t border-slate-200/70 pt-3 dark:border-zinc-800">
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-extrabold tracking-widest text-slate-400 uppercase dark:text-zinc-500">
                Example in Context
              </span>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <p className="text-base font-black tracking-tight text-slate-900 sm:text-lg dark:text-zinc-100">
                  &ldquo;{exampleSentence}&rdquo;
                </p>
                <span className="text-xs font-medium italic text-slate-400 sm:text-sm dark:text-zinc-400">
                  — {exampleTranslation}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => speakText(exampleSentence)}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                isSecondVerb
                  ? "bg-purple-100 text-purple-600 hover:bg-purple-200 dark:bg-purple-500/20 dark:text-purple-300 dark:hover:bg-purple-500/30"
                  : "bg-blue-100 text-blue-600 hover:bg-blue-200 dark:bg-sky-500/20 dark:text-sky-300 dark:hover:bg-sky-500/30"
              }`}
              title="Hear Example"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* SLIDE 2: Full Pattern */
        patternData && (
          <div className="flex flex-1 flex-col justify-between pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="relative flex items-baseline gap-3 pt-1">
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-3 left-1 select-none font-serif text-5xl font-black italic tracking-tight sm:text-6xl ${watermarkText}`}
                >
                  {activeTable.verb}
                </span>
                <h3
                  className={`relative z-10 font-serif text-3xl font-black italic tracking-tight sm:text-4xl ${accentText}`}
                >
                  {activeTable.verb}
                </h3>
                <span className="relative z-10 text-xs font-extrabold tracking-wider text-slate-400 uppercase dark:text-zinc-400">
                  {patternData.badge.replace(/^[^\w]+/, "")}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200">
                {formsList.map((form, i) => (
                  <React.Fragment key={i}>
                    <span
                      className={`rounded-md bg-white px-2.5 py-1 font-mono shadow-2xs ring-1 ring-slate-200/80 dark:bg-zinc-950 dark:ring-zinc-700 ${accentText}`}
                    >
                      {form}
                    </span>
                    {i < formsList.length - 1 && (
                      <span className="text-slate-300 dark:text-zinc-600">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 items-center gap-4 border-t border-slate-200/70 pt-3.5 lg:grid-cols-12 lg:gap-7 dark:border-zinc-800">
              <ul className="space-y-2 text-xs leading-relaxed text-slate-700 lg:col-span-7 sm:text-[13px] dark:text-zinc-300">
                {patternData.rules.slice(0, 3).map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 font-mono text-xs font-black ${accentText}`}
                    >
                      0{idx + 1}
                    </span>
                    <span className="font-medium text-slate-700 dark:text-zinc-300">
                      {rule}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="space-y-1.5 lg:col-span-5 lg:border-l lg:border-slate-200/80 lg:pl-6 dark:lg:border-zinc-800">
                <span
                  className={`block text-[10px] font-extrabold tracking-widest uppercase ${accentText}`}
                >
                  Sound &amp; Ear Shortcut
                </span>
                <p className="text-xs font-medium leading-relaxed text-slate-600 sm:text-[13px] dark:text-zinc-400">
                  {patternData.earTrick}
                </p>
              </div>
            </div>
          </div>
        )
      )}
    </Reveal>
  );
}