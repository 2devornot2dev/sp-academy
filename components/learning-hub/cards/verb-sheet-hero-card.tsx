"use client";

import Link from "next/link";
import { ArrowRight, Scroll, Sparkles } from "lucide-react";
import {
  HERO_BUTTON,
  HERO_BUTTON_THEME,
  IMAGE_PANEL_MASK,
  type HeroLesson,
} from "./hero-card-shared";

type VerbSheetHeroCardProps = {
  sheetDue: HeroLesson;
};

export function VerbSheetHeroCard({ sheetDue }: VerbSheetHeroCardProps) {
  const st = sheetDue.sheetTouch;
  if (!st) return null;

  const isFinalTouch = st.touch === 3;

  const capVerb = st.verb
    ? st.verb.trim().charAt(0).toUpperCase() + st.verb.trim().slice(1)
    : "Verb";

  const partTitle =
    st.touch === 1
      ? `${capVerb} — Singulars`
      : st.touch === 2
        ? `${capVerb} — Plurals`
        : `${capVerb} — Full Review`;

  const ctaLabel = isFinalTouch
    ? `Final Review: ${capVerb}`
    : `Practice: ${capVerb}`;

  const partDesc =
    st.touch === 1
      ? "Practice the 3 singular forms (Je, Tu, Il/Elle) with quick visual blanks."
      : st.touch === 2
        ? "Practice the 3 plural forms (Nous, Vous, Ils/Elles) with quick visual blanks."
        : "Put all 6 forms together on the AI Whiteboard and verify your paper sheet.";

  return (
    <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-emerald-950/40 bg-gradient-to-b from-teal-600 via-teal-600 to-emerald-700 text-white shadow-[0_12px_30px_rgba(16,185,129,0.32),inset_0_2px_0_rgba(255,255,255,0.35)] md:bg-gradient-to-br md:from-emerald-500 md:via-teal-600 md:to-teal-700">
      <div className="pointer-events-none absolute -top-16 -left-10 hidden h-52 w-52 rounded-full bg-emerald-300/30 blur-3xl md:block" />
      <div className="pointer-events-none absolute -bottom-16 left-20 hidden h-48 w-48 rounded-full bg-teal-300/25 blur-3xl md:block" />

      {/* Mobile clean top banner */}
      {st.imageUrl && (
        <div className="relative h-48 w-full overflow-hidden md:hidden">
          <img
            src={st.imageUrl}
            alt={st.verb}
            className="h-full w-full object-cover object-[50%_42%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-teal-600 via-teal-600/40 to-transparent" />
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/60 bg-emerald-950/60 px-2.5 py-1 text-[10px] font-black tracking-wide text-emerald-100 uppercase backdrop-blur-md">
            <Scroll className="h-3 w-3 text-amber-300" />
            Verb Sheet • Part {st.touch} of 3 ({st.tense})
          </span>
        </div>
      )}

      {/* Desktop right-side masked artwork */}
      {st.imageUrl && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] overflow-hidden md:block ${IMAGE_PANEL_MASK}`}
        >
          <img
            src={st.imageUrl}
            alt={st.verb}
            className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-teal-800/45 via-teal-800/15 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/60 via-transparent to-transparent" />
        </div>
      )}

      <div
        className={`relative z-10 flex flex-col justify-between p-4 sm:p-9 ${
          st.imageUrl ? "pt-1 md:pt-9" : ""
        }`}
      >
        <div className="max-w-xl">
          <span
            className={`${
              st.imageUrl ? "hidden md:inline-flex" : "inline-flex"
            } items-center gap-1.5 rounded-full border border-emerald-200/60 bg-emerald-950/35 px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide text-emerald-100 uppercase backdrop-blur-md`}
          >
            <Scroll className="h-3.5 w-3.5 text-amber-300" />
            Verb Sheet • Part {st.touch} of 3 ({st.tense})
          </span>

          <div
            className={`${
              st.imageUrl ? "mt-1 md:mt-4" : "mt-4"
            } flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5`}
          >
            <h2 className="font-serif text-2xl font-black italic tracking-tight text-white drop-shadow-xs sm:text-4xl">
              {partTitle}
            </h2>
            {st.meaning && (
              <span className="text-sm font-semibold italic text-emerald-100 sm:text-lg">
                &ldquo;{st.meaning}&rdquo;
              </span>
            )}
          </div>

          <p className="mt-1.5 max-w-md text-xs sm:mt-2 sm:text-sm font-medium leading-relaxed text-emerald-50/95">
            {partDesc}
          </p>

          {st.rows.length > 0 && (
            <div className="mt-3.5 grid grid-cols-3 gap-1.5 sm:mt-4 sm:gap-2">
              {st.rows.map((r, i) => {
                const subj = r.subject.trim();
                return (
                  <div
                    key={i}
                    className="rounded-xl border border-white/20 bg-emerald-950/35 px-2.5 py-2 backdrop-blur-md sm:rounded-2xl sm:px-3.5 sm:py-2.5"
                  >
                    {/* Mobile compact 2-line verb card */}
                    <div className="sm:hidden">
                      <p className="truncate font-serif text-[11px] font-medium text-emerald-200/90">
                        {subj}
                      </p>
                      <p className="truncate font-serif text-[15px] font-bold italic leading-tight text-white">
                        {r.conjugation}
                      </p>
                    </div>

                    {/* Desktop inline layout */}
                    <p className="hidden font-serif text-xl leading-tight text-white sm:block sm:text-2xl">
                      <span className="text-emerald-100">{subj}</span>
                      {/['’]$/.test(subj) ? "" : " "}
                      <span className="font-bold italic">{r.conjugation}</span>
                    </p>

                    {r.translation && (
                      <p className="mt-0.5 truncate text-[10px] font-semibold text-emerald-100/80 sm:text-xs">
                        {r.translation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 sm:mt-6 flex flex-wrap items-center justify-between gap-3 sm:gap-3.5 border-t border-white/25 pt-3.5 sm:pt-5">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-50">
            <Sparkles className="h-4 w-4 text-amber-200" />
            <span>
              {isFinalTouch
                ? "AI Whiteboard + Paper Check"
                : "~90 sec • Visual Conjugation"}
            </span>
          </div>

          <Link
            href={`/sheets/${st.sheetId}?touch=${st.touch}&from=hub`}
            className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.sheet}`}
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}