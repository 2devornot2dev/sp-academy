"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, Volume2, X } from "lucide-react";
import { HeroMediaStage } from "./stage";
import {
  findMatchingRowIdx,
  joinPhrase,
  MOTION_EASE,
  type CaptionBeat,
  type HeroMediaSlide,
  type StagePhase,
} from "./utils";

interface HeroTheaterModalProps {
  open: boolean;
  slides: HeroMediaSlide[];
  initialSlideIdx: number;
  onClose: () => void;
  onSpeakText: (text: string) => void;
}

export function HeroTheaterModal({
  open,
  slides,
  initialSlideIdx,
  onClose,
  onSpeakText,
}: HeroTheaterModalProps) {
  const [slideIdx, setSlideIdx] = useState(initialSlideIdx);
  const [replaySignal, setReplaySignal] = useState(0);
  const [beat, setBeat] = useState<CaptionBeat>("all");
  const [phase, setPhase] = useState<StagePhase>("intro");

  const slide = slides[slideIdx] || slides[0];
  const rows = slide?.rows.slice(0, 3) ?? [];

  const matchIdx = useMemo(
    () => (slide ? findMatchingRowIdx(slide.rows, slide.exampleTarget) : 0),
    [slide],
  );

  useEffect(() => {
    if (!open) return;
    setSlideIdx(initialSlideIdx);
    setReplaySignal((n) => n + 1);
  }, [open, initialSlideIdx]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleBeatChange = useCallback(
    (nextBeat: CaptionBeat, nextPhase: StagePhase) => {
      setBeat(nextBeat);
      setPhase(nextPhase);
    },
    [],
  );

  if (!slide) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${slide.verbBase} video`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm dark:bg-black/75"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl ring-1 ring-slate-200/80 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-800"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-3.5 dark:border-zinc-800">
              <div className="flex min-w-0 items-baseline gap-2.5">
                <span
                  className={`font-serif text-xl font-black italic tracking-[-0.01em] ${slide.accentTextClass}`}
                >
                  {slide.verbBase}
                </span>
                {slide.meaning && (
                  <span className="truncate font-serif text-sm italic text-slate-400 dark:text-zinc-500">
                    {slide.meaning}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {slides.length > 1 && (
                  <div className="hidden items-center gap-1 rounded-full bg-slate-100 p-0.5 sm:flex dark:bg-zinc-950">
                    {slides.map((s, idx) => {
                      const active = idx === slideIdx;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSlideIdx(idx);
                            setReplaySignal((n) => n + 1);
                          }}
                          className={`rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.1em] uppercase transition ${
                            active
                              ? "bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-white"
                              : "text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100"
                          }`}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close theater view"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Shared playback stage */}
            <HeroMediaStage
              slide={slide}
              spotlightIdx={matchIdx}
              isActive={open}
              replaySignal={replaySignal}
              onBeatChange={handleBeatChange}
            />

            {/* Footer */}
            <div className="flex flex-col gap-4 border-t border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
              <div className="min-w-0 space-y-1.5">
                {rows.length > 0 && (
                  <div className="flex flex-wrap items-center gap-4">
                    {rows.map((row, idx) => {
                      const isMatch = idx === matchIdx;
                      const active =
                        phase === "ended"
                          ? isMatch
                          : isMatch && beat !== "all";
                      return (
                        <div key={row.id} className="relative pb-1">
                          <span
                            className={`font-serif text-sm italic sm:text-base ${
                              active
                                ? `font-black ${slide.accentTextClass}`
                                : "font-medium text-slate-400 dark:text-zinc-500"
                            }`}
                          >
                            {joinPhrase(row.subject, row.conjugation)}
                          </span>
                          {active && (
                            <motion.div
                              layoutId="modal-active-row-underline"
                              transition={{ duration: 0.28, ease: MOTION_EASE }}
                              className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full ${slide.accentClass}`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div>
                  <p className="font-serif text-base font-bold text-slate-900 sm:text-lg dark:text-zinc-100">
                    “{slide.exampleTarget}”
                  </p>
                  {slide.exampleNative && (
                    <p className="text-xs text-slate-500 sm:text-sm dark:text-zinc-400">
                      {slide.exampleNative}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSpeakText(slide.exampleTarget)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Listen
                </button>
                <button
                  type="button"
                  onClick={() => setReplaySignal((n) => n + 1)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-90 ${slide.accentClass}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}