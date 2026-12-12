// components/sheets/verbs/verb-page1-spotlight.tsx
"use client";

import React, { useMemo, useState } from "react";
import { Volume2 } from "lucide-react";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { resolveEndingPattern } from "./verb-ending-patterns";

export function VerbPage1Spotlight() {
  const { sheet, targetLangCode, verbIntros, tables, speakText } = useSheet();

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [introSlide, setIntroSlide] = useState<"MEANING" | "ENDINGS">(
    "MEANING",
  );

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

  return (
    <Reveal
      key={`spotlight-${activeTable.id}`}
      y={16}
      delay={0.1}
      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/50 px-6 py-4 lg:h-[236px]"
    >
      {/* 1. TOP BAR: Only Switcher Controls Above the Horizontal Line */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 pb-2.5">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5">
          {tables.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSpotlightIdx(idx)}
              className={`rounded-md px-3.5 py-1 text-xs font-bold transition ${
                spotlightIdx === idx
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {idx + 1}. {t.verb}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setIntroSlide("MEANING")}
            className={`rounded-md px-3.5 py-1 transition ${
              introSlide === "MEANING"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Meaning &amp; Usage
          </button>
          <button
            type="button"
            onClick={() => setIntroSlide("ENDINGS")}
            className={`rounded-md px-3.5 py-1 transition ${
              introSlide === "ENDINGS"
                ? "bg-white text-indigo-600 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Ending Pattern
          </button>
        </div>
      </div>

      {/* 2. BODY BELOW HORIZONTAL LINE */}
      {introSlide === "MEANING" ? (
        <div className="flex flex-1 flex-col justify-between pt-3">
          {/* Top Section: Double-Layered Cursive/Serif Verb Title + Usage & Tip */}
          <div className="space-y-1.5">
            <div className="relative flex items-baseline gap-3 pt-1">
              {/* Background Larger Watermark Text */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2.5 left-1 select-none font-serif text-5xl font-black italic tracking-tight text-slate-200/80 sm:text-6xl"
              >
                {activeTable.verb}
              </span>

              {/* Foreground Primary Blue Title */}
              <h3 className="relative z-10 font-serif text-3xl font-black italic tracking-tight text-blue-600 sm:text-4xl">
                {activeTable.verb}
              </h3>

              <span className="relative z-10 text-sm font-semibold italic text-slate-400 sm:text-base">
                — &ldquo;{verbMeaning}&rdquo;
              </span>
            </div>

            <p className="text-[13px] font-medium leading-relaxed text-slate-700 sm:text-sm">
              {activeIntro?.whenToUse ||
                `Use ${activeTable.verb} (${verbMeaning}) to build core everyday sentences in ${sheet.targetLanguage}.`}
            </p>

            {activeIntro?.proTip && (
              <p className="text-xs leading-snug text-slate-500">
                <span className="mr-1.5 font-black tracking-wider text-indigo-600 uppercase">
                  Tip:
                </span>
                {activeIntro.proTip}
              </p>
            )}
          </div>

          {/* Bottom Section Under Native Text: Full-Width Example in Context (Never Truncates!) */}
          <div className="mt-2.5 flex items-center justify-between gap-4 border-t border-slate-200/70 pt-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="text-[10px] font-extrabold tracking-widest text-slate-400 uppercase">
                  Example in Context:
                </span>
                <p className="text-sm font-black tracking-tight text-slate-900 sm:text-base">
                  &ldquo;{exampleSentence}&rdquo;
                </p>
                <span className="text-xs font-medium italic text-slate-400">
                  — {exampleTranslation}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => speakText(exampleSentence)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 transition hover:bg-blue-100"
              title="Hear Example"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* SLIDE 2: Ending Pattern (Cleanly Formatted Inside Same Height) */
        patternData && (
          <div className="flex flex-1 flex-col justify-between pt-3">
            {/* Top Row: Double-Layered Verb Title Left | 6 Conjugated Forms Right */}
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="relative flex items-baseline gap-3 pt-1">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2.5 left-1 select-none font-serif text-5xl font-black italic tracking-tight text-slate-200/80 sm:text-6xl"
                >
                  {activeTable.verb}
                </span>
                <h3 className="relative z-10 font-serif text-3xl font-black italic tracking-tight text-indigo-600 sm:text-4xl">
                  {activeTable.verb}
                </h3>
                <span className="relative z-10 text-xs font-extrabold tracking-wider text-slate-400 uppercase">
                  {patternData.badge.replace(/^[^\w]+/, "")}
                </span>
              </div>

              {/* Clean Inline Form Sequence */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-700">
                {formsList.map((form, i) => (
                  <React.Fragment key={i}>
                    <span className="rounded bg-white px-2 py-0.5 font-mono text-indigo-700 shadow-2xs ring-1 ring-slate-200/80">
                      {form}
                    </span>
                    {i < formsList.length - 1 && (
                      <span className="text-slate-300">·</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Bottom 2-Column Split: 3 Pattern Rules Left | Sound & Ear Shortcut Right */}
            <div className="grid grid-cols-1 items-center gap-4 border-t border-slate-200/70 pt-3 lg:grid-cols-12 lg:gap-7">
              <ul className="space-y-1.5 text-xs leading-snug text-slate-700 lg:col-span-7">
                {patternData.rules.slice(0, 3).map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-0.5 font-mono text-[11px] font-black text-indigo-500">
                      0{idx + 1}
                    </span>
                    <span className="font-medium text-slate-700">{rule}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-1 lg:col-span-5 lg:border-l lg:border-slate-200/80 lg:pl-6">
                <span className="block text-[10px] font-extrabold tracking-widest text-indigo-500 uppercase">
                  Sound &amp; Ear Shortcut
                </span>
                <p className="text-xs font-medium leading-relaxed text-slate-600 sm:text-[13px]">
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