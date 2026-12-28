"use client";

import React, { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  buildSentenceSegments,
  joinPhrase,
  MOTION_EASE,
  type CaptionBeat,
  type HeroMediaSlide,
} from "./utils";

interface VerbIntroCardProps {
  slide: HeroMediaSlide;
  compact?: boolean;
}

export function VerbIntroCard({ slide, compact = false }: VerbIntroCardProps) {
  return (
    <motion.div
      initial={{ opacity: 1, scale: 1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.45, ease: MOTION_EASE }}
      className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-white px-6 text-center dark:bg-zinc-950"
    >
      <div
        className={`pointer-events-none absolute -top-20 h-52 w-52 rounded-full opacity-[0.09] blur-3xl dark:opacity-[0.18] ${slide.accentClass}`}
      />
      <div
        className={`pointer-events-none absolute -bottom-24 h-56 w-56 rounded-full opacity-[0.07] blur-3xl dark:opacity-[0.14] ${slide.accentClass}`}
      />

      <div className="relative z-10 flex flex-col items-center">
        <div className="overflow-hidden">
          <motion.p
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.04, ease: MOTION_EASE }}
            className={`font-bold tracking-[0.22em] text-slate-400 uppercase dark:text-zinc-500 ${
              compact ? "text-[10px]" : "text-xs"
            }`}
          >
            {slide.tense}
          </motion.p>
        </div>

        <div className="mt-1 overflow-hidden pb-1">
          <motion.h3
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1, ease: MOTION_EASE }}
            className={`font-serif font-black italic tracking-[-0.025em] ${
              slide.accentTextClass
            } ${compact ? "text-4xl sm:text-5xl" : "text-6xl sm:text-7xl"}`}
          >
            {slide.verbBase}
          </motion.h3>
        </div>

        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.44, delay: 0.22, ease: MOTION_EASE }}
          className={`my-2 h-[2px] origin-center rounded-full ${
            compact ? "w-10" : "my-3.5 w-14"
          } ${slide.accentClass}`}
        />

        {slide.meaning && (
          <div className="overflow-hidden">
            <motion.p
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{ duration: 0.42, delay: 0.28, ease: MOTION_EASE }}
              className={`font-serif italic font-medium text-slate-500 dark:text-zinc-400 ${
                compact ? "text-sm sm:text-base" : "text-lg sm:text-xl"
              }`}
            >
              {slide.meaning}
            </motion.p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

interface VerbCaptionOverlayProps {
  slide: HeroMediaSlide;
  rows: HeroMediaSlide["rows"];
  spotlightIdx: number;
  beat: CaptionBeat;
  compact?: boolean;
}

export function VerbCaptionOverlay({
  slide,
  rows,
  spotlightIdx,
  beat,
  compact = false,
}: VerbCaptionOverlayProps) {
  const activeRow = rows[spotlightIdx] || rows[0];
  const segments = useMemo(
    () => buildSentenceSegments(slide.exampleTarget, activeRow),
    [slide.exampleTarget, activeRow],
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.35, delay: 0.16, ease: MOTION_EASE }}
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end ${
        compact ? "px-4 pb-3.5" : "px-7 pb-6"
      }`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {beat === "all" && rows.length > 0 && (
          <motion.div
            key="beat-all"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            className="flex flex-wrap items-baseline gap-x-4 gap-y-1"
          >
            {rows.map((row, idx) => {
              const isMatch = idx === spotlightIdx;
              return (
                <motion.span
                  key={row.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: isMatch ? 1 : 0.65, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: idx * 0.05,
                    ease: MOTION_EASE,
                  }}
                  className={`relative pb-1 font-serif italic tracking-[-0.01em] text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] ${
                    isMatch
                      ? compact
                        ? "text-lg font-black sm:text-xl"
                        : "text-2xl font-black sm:text-[26px]"
                      : compact
                        ? "text-[15px] font-medium sm:text-base"
                        : "text-lg font-medium sm:text-xl"
                  }`}
                >
                  {joinPhrase(row.subject, row.conjugation)}
                  {isMatch && (
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: 0.36,
                        delay: 0.12,
                        ease: MOTION_EASE,
                      }}
                      className={`absolute inset-x-0 bottom-0 h-[2.5px] origin-left rounded-full ${slide.accentClass}`}
                    />
                  )}
                </motion.span>
              );
            })}
          </motion.div>
        )}

        {beat === "focus" && activeRow && (
          <motion.div
            key={`beat-focus-${activeRow.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            className="flex items-center"
          >
            <span
              className={`relative isolate inline-block font-serif font-black italic tracking-[-0.02em] text-white ${
                compact
                  ? "px-2.5 py-0.5 text-2xl sm:text-[28px]"
                  : "px-3.5 py-1 text-3xl sm:text-5xl"
              }`}
            >
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.34, delay: 0.04, ease: MOTION_EASE }}
                className={`absolute inset-0 -z-10 origin-left rounded-lg shadow-md ${slide.accentClass}`}
              />
              {joinPhrase(activeRow.subject, activeRow.conjugation)}
            </span>
          </motion.div>
        )}

        {beat === "sentence" && segments.length > 0 && (
          <motion.div
            key={`beat-sentence-${slide.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            className="flex flex-col items-start gap-1"
          >
            <p
              className={`max-w-[95%] font-serif font-semibold leading-[1.35] text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.5)] ${
                compact ? "text-[15px] sm:text-[17px]" : "text-xl sm:text-2xl"
              }`}
            >
              {segments.map((seg, idx) =>
                seg.highlight ? (
                  <span key={`seg-${idx}`} className="whitespace-nowrap">
                    <span className="relative isolate mr-[0.26em] inline-block px-1.5 py-[1px] font-black italic text-white">
                      <motion.span
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: 0.36,
                          delay: 0.1 + Math.min(idx * 0.04, 0.2),
                          ease: MOTION_EASE,
                        }}
                        className={`absolute inset-0 -z-10 origin-left rounded-md shadow-sm ${slide.accentClass}`}
                      />
                      {seg.text}
                    </span>
                    {seg.trailingPunct && (
                      <span className="mr-[0.26em]">{seg.trailingPunct}</span>
                    )}
                  </span>
                ) : (
                  <motion.span
                    key={`seg-${idx}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.26,
                      delay: Math.min(idx * 0.04, 0.36),
                      ease: MOTION_EASE,
                    }}
                    className="mr-[0.26em] inline-block"
                  >
                    {seg.text}
                  </motion.span>
                ),
              )}
            </p>

            {slide.exampleNative && (
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.24, ease: MOTION_EASE }}
                className={`line-clamp-1 font-medium text-white/80 [text-shadow:0_1px_8px_rgba(0,0,0,0.55)] ${
                  compact ? "text-[11px] sm:text-xs" : "text-sm"
                }`}
              >
                {slide.exampleNative}
              </motion.p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}