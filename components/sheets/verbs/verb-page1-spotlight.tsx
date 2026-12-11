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

  const formsInline = (activeTable.rows || [])
    .map((r) => r.conjugation)
    .join(" · ");

  return (
    <Reveal
      key={`spotlight-${activeTable.id}`}
      y={16}
      delay={0.1}
      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/50 px-6 py-4 lg:h-[156px]"
    >
      {/* TOP BAR: Clean 2-Group Navigation (Verb Switcher Left | View Switcher Right) */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-200/70 pb-2.5">
        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5">
            {tables.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSpotlightIdx(idx)}
                className={`rounded-md px-3 py-0.5 text-xs font-bold transition ${
                  spotlightIdx === idx
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {idx + 1}. {t.verb}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-baseline gap-2">
            <span className="font-serif text-xl font-black italic text-blue-600">
              {activeTable.verb}
            </span>
            <span className="text-xs font-medium italic text-slate-400">
              &ldquo;{activeIntro?.meaning || activeTable.meaning}&rdquo;
            </span>
          </div>
        </div>

        {/* Minimal Segmented View Toggle */}
        <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setIntroSlide("MEANING")}
            className={`rounded-md px-3 py-0.5 transition ${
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
            className={`rounded-md px-3 py-0.5 transition ${
              introSlide === "ENDINGS"
                ? "bg-white text-indigo-600 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Ending Pattern
          </button>
        </div>
      </div>

      {/* BODY: Fixed-Height 2-Column Editorial Split (Zero Inner Boxes) */}
      {introSlide === "MEANING" ? (
        <div className="grid flex-1 grid-cols-1 items-center gap-4 pt-2.5 lg:grid-cols-12 lg:gap-7">
          {/* Left Column (7 cols): Usage + Inline Contrast Note */}
          <div className="space-y-1.5 lg:col-span-7">
            <p className="line-clamp-2 text-[13px] sm:text-sm font-medium leading-snug text-slate-700">
              {activeIntro?.whenToUse ||
                `Use ${activeTable.verb} (${activeTable.meaning}) to build core everyday sentences in ${sheet.targetLanguage}.`}
            </p>

            {activeIntro?.proTip && (
              <p className="line-clamp-1 text-xs font-normal text-slate-500">
                <span className="mr-1.5 font-bold uppercase tracking-wider text-indigo-600">
                  Tip:
                </span>
                {activeIntro.proTip}
              </p>
            )}
          </div>

          {/* Right Column (5 cols): Hairline Divider + Editorial Spoken Quote */}
          <div className="flex items-center justify-between gap-3 lg:col-span-5 lg:border-l lg:border-slate-200/80 lg:pl-7">
            <div className="min-w-0 space-y-0.5">
              <span className="block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                Example in Context
              </span>
              <p className="truncate text-base sm:text-lg font-black tracking-tight text-slate-900">
                &ldquo;{exampleSentence}&rdquo;
              </p>
              <p className="truncate text-xs font-medium italic text-slate-400">
                {exampleTranslation}
              </p>
            </div>

            <button
              type="button"
              onClick={() => speakText(exampleSentence)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 transition hover:bg-blue-100"
              title="Hear Example"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* SLIDE 2: Pure Typographic Ending Rules + Ear Trick (Zero Inner Boxes or Duplicate Pills) */
        patternData && (
          <div className="grid flex-1 grid-cols-1 items-center gap-4 pt-2.5 lg:grid-cols-12 lg:gap-7">
            {/* Left Column (7 cols): Inline Forms + 3 Digestible Rules */}
            <div className="space-y-1.5 lg:col-span-7">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold tracking-wider text-indigo-600 uppercase">
                  {patternData.badge.replace(/^[^\w]+/, "")}:
                </span>
                <span className="font-mono font-bold text-slate-800">
                  {formsInline}
                </span>
              </div>

              <ul className="space-y-0.5 text-xs leading-snug text-slate-600">
                {patternData.rules.slice(0, 3).map((rule, idx) => (
                  <li key={idx} className="truncate">
                    <span className="mr-2 font-bold text-slate-400">
                      0{idx + 1}
                    </span>
                    <span className="font-medium text-slate-700">{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Column (5 cols): Hairline Divider + Sound/Ear Shortcut */}
            <div className="space-y-1 lg:col-span-5 lg:border-l lg:border-slate-200/80 lg:pl-7">
              <span className="block text-[10px] font-bold tracking-widest text-indigo-500 uppercase">
                Sound &amp; Ear Shortcut
              </span>
              <p className="line-clamp-3 text-xs sm:text-[13px] font-medium leading-relaxed text-slate-700">
                {patternData.earTrick}
              </p>
            </div>
          </div>
        )
      )}
    </Reveal>
  );
}