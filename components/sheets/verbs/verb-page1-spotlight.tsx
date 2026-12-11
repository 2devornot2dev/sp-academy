// components/sheets/verbs/verb-page1-spotlight.tsx
"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, Ear, KeyRound, Lightbulb, Volume2 } from "lucide-react";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { resolveEndingPattern } from "./verb-ending-patterns";

export function VerbPage1Spotlight() {
  const {
    sheet,
    targetLangCode,
    verbIntros,
    tables,
    playRowAudio,
    speakText,
  } = useSheet();

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [introSlide, setIntroSlide] = useState<"MEANING" | "ENDINGS">(
    "MEANING",
  );

  const activeTable = tables[spotlightIdx] || tables[0];
  const nextTable = tables[(spotlightIdx + 1) % Math.max(1, tables.length)];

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

  return (
    <Reveal
      key={`spotlight-${activeTable.id}`}
      y={24}
      delay={0.12}
      className="rounded-3xl border-2 border-sky-100 bg-gradient-to-br from-sky-50/70 via-white to-indigo-50/40 p-5 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-black tracking-wider text-slate-400 uppercase">
            Verb Spotlight
          </span>
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
            {tables.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSpotlightIdx(idx)}
                className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                  spotlightIdx === idx
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {idx + 1}. {t.verb}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-0.5">
            <button
              type="button"
              onClick={() => setIntroSlide("MEANING")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                introSlide === "MEANING"
                  ? "bg-white text-blue-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Lightbulb className="h-3 w-3" />
              <span>1. Meaning &amp; Usage</span>
            </button>
            <button
              type="button"
              onClick={() => setIntroSlide("ENDINGS")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                introSlide === "ENDINGS"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-indigo-700 hover:text-indigo-950"
              }`}
            >
              <KeyRound className="h-3 w-3" />
              <span>2. Ending Pattern</span>
            </button>
          </div>

          {tables.length > 1 && nextTable && (
            <button
              type="button"
              onClick={() =>
                setSpotlightIdx((prev) => (prev + 1) % tables.length)
              }
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-black text-slate-700 hover:bg-slate-50"
            >
              <span>Swap to &ldquo;{nextTable.verb}&rdquo;</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {introSlide === "MEANING" ? (
        <Reveal
          key={`slide-meaning-${activeTable.id}`}
          y={12}
          duration={0.35}
          className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center"
        >
          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-baseline gap-2.5">
              <h3 className="font-serif text-3xl sm:text-4xl font-black italic text-blue-600">
                {activeTable.verb}
              </h3>
              <span className="text-base font-bold italic text-slate-400">
                — &ldquo;{activeIntro?.meaning || activeTable.meaning}&rdquo;
              </span>
            </div>

            <p className="text-xs sm:text-sm font-bold leading-relaxed text-slate-700">
              {activeIntro?.whenToUse ||
                `Use ${activeTable.verb} (${activeTable.meaning}) to build core everyday sentences in ${sheet.targetLanguage}.`}
            </p>

            {activeIntro?.proTip && (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs font-bold text-amber-950">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>{activeIntro.proTip}</span>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-2xs lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
                Real-World Example • Tap to Hear
              </span>
              <button
                type="button"
                onClick={() => speakText(exampleSentence)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-blue-600 transition hover:bg-sky-200"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-base sm:text-lg font-black text-slate-900">
              &ldquo;{exampleSentence}&rdquo;
            </p>
            <p className="mt-1 text-xs font-semibold italic text-slate-400">
              {exampleTranslation}
            </p>
          </div>
        </Reveal>
      ) : (
        patternData && (
          <Reveal
            key={`slide-endings-${activeTable.id}`}
            y={12}
            duration={0.35}
            className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center"
          >
            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-black text-white uppercase">
                  {patternData.badge}
                </span>
                <span className="text-xs font-black text-slate-700">
                  {activeTable.verb} ({activeTable.tense || "Présent"})
                </span>
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2 text-xs sm:text-sm font-black text-indigo-950">
                {patternData.formula}
              </div>

              <div className="space-y-1.5">
                {patternData.rules.map((rule, rIdx) => (
                  <div
                    key={rIdx}
                    className="flex items-start gap-2 text-xs font-bold text-slate-700"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-black text-indigo-700">
                      {rIdx + 1}
                    </span>
                    <span>{rule}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-indigo-200 bg-white p-4 shadow-2xs lg:col-span-5">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-indigo-600 uppercase">
                  <Ear className="h-3.5 w-3.5" />
                  1-Second Sound &amp; Ear Trick
                </span>
                <p className="text-xs sm:text-sm font-bold leading-relaxed text-slate-800">
                  {patternData.earTrick}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
                {(activeTable.rows || []).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      void playRowAudio(r, `${r.subject} ${r.conjugation}`)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-black text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <span className="text-slate-400">{r.subject}</span>
                    <span className="text-indigo-700">{r.conjugation}</span>
                    <Volume2 className="h-3 w-3 opacity-60" />
                  </button>
                ))}
              </div>
            </div>
          </Reveal>
        )
      )}
    </Reveal>
  );
}