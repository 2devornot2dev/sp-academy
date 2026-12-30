"use client";

import React from "react";
import { Volume2 } from "lucide-react";
import { VerbHeroMedia, type HeroMediaSlide } from "../verb-hero-media";
import {
  renderFormattedCopy,
  type EndingPill,
  type TableTheme,
} from "./table-utils";

interface ExampleSegment {
  text: string;
  highlight?: boolean;
  trailingPunct?: string;
}

interface VerbHeroCardProps {
  theme: TableTheme;
  verb: string;
  meaning: string;
  badgeLabel: string;
  whenToUseText: string;
  targetTokens: Set<string>;
  endingsPills: EndingPill[];
  example: string;
  exampleNative: string;
  exampleSegments: ExampleSegment[];
  hasMedia: boolean;
  heroSlides: HeroMediaSlide[];
  activeSlideIdx: number;
  syncedRowId: string | null;
  onSpeakText: (text: string, speed?: number) => void;
  onMediaEnded: () => void;
}

export function VerbHeroCard({
  theme,
  verb,
  meaning,
  badgeLabel,
  whenToUseText,
  targetTokens,
  endingsPills,
  example,
  exampleNative,
  exampleSegments,
  hasMedia,
  heroSlides,
  activeSlideIdx,
  syncedRowId,
  onSpeakText,
  onMediaEnded,
}: VerbHeroCardProps) {
  return (
    <div
      className={`grid shrink-0 overflow-hidden rounded-3xl border-2 border-b-[4px] shadow-xs sm:min-h-[280px] sm:grid-cols-12 ${theme.heroCard}`}
    >
      <div
        className={`flex min-h-0 min-w-0 flex-col justify-between p-3.5 sm:p-5 ${
          hasMedia ? "sm:col-span-6" : "sm:col-span-12"
        } ${theme.heroLeftBg}`}
      >
        <div className="space-y-2.5 sm:space-y-3">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2
              className={`font-serif text-3xl font-black italic tracking-tight sm:text-4xl sm:leading-none ${theme.text}`}
            >
              {verb}
            </h2>
            {meaning && (
              <span className="text-sm font-semibold italic text-slate-400 sm:text-base dark:text-zinc-400">
                {meaning}
              </span>
            )}
            <span
              className={`self-center rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase ${theme.pill}`}
            >
              {badgeLabel}
            </span>
          </div>

          <p className="line-clamp-2 text-sm font-medium leading-relaxed text-slate-600 dark:text-zinc-300">
            {renderFormattedCopy(whenToUseText, theme, targetTokens)}
          </p>

          {endingsPills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 sm:gap-2">
              {endingsPills.map((ep, i) => (
                <div
                  key={i}
                  className={`inline-flex shrink-0 items-baseline gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1 shadow-2xs sm:px-3 sm:py-1.5 ${theme.endingPill}`}
                >
                  <span className="font-serif text-xs font-bold text-slate-500 sm:text-base dark:text-zinc-400">
                    {ep.subject}
                  </span>
                  <span
                    className={`font-mono text-sm font-black sm:text-lg ${theme.text}`}
                  >
                    {ep.badge}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSpeakText(example)}
          className="group/ex mt-2.5 flex w-full items-center gap-3 border-t border-slate-200/80 pt-2.5 text-left transition sm:mt-3 sm:pt-3 dark:border-zinc-800"
          title="Hear example"
          aria-label="Hear example"
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition group-hover/ex:scale-105 ${theme.soft}`}
          >
            <Volume2 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-serif text-base font-bold leading-snug text-slate-900 sm:text-lg dark:text-zinc-100">
              “
              {exampleSegments.map((seg, i) => (
                <React.Fragment key={i}>
                  {i > 0 && " "}
                  {seg.highlight ? (
                    <span className={`font-black italic ${theme.text}`}>
                      {seg.text}
                    </span>
                  ) : (
                    seg.text
                  )}
                  {seg.trailingPunct}
                </React.Fragment>
              ))}
              ”
            </p>
            <p className="truncate text-xs font-medium text-slate-500 sm:text-sm dark:text-zinc-400">
              {exampleNative}
            </p>
          </div>
        </button>
      </div>

      {hasMedia && (
        <div className="relative min-h-0 min-w-0 overflow-hidden border-t border-slate-200/80 sm:col-span-6 sm:border-t-0 sm:border-l dark:border-zinc-800">
          <VerbHeroMedia
            slides={heroSlides}
            activeSlideIdx={activeSlideIdx}
            syncedRowId={syncedRowId}
            onSpeakText={onSpeakText}
            onMediaEnded={onMediaEnded}
          />
        </div>
      )}
    </div>
  );
}