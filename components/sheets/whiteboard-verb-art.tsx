"use client";

import React, { useMemo } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Lock } from "lucide-react";
import type { VerbRow, VerbTable } from "@/lib/schema/sheet-generation";

interface WhiteboardVerbArtProps {
  tables: VerbTable[];
  isSecondVerbStep: boolean;
  activeRowId?: string | null;
  revealAnswer: boolean;
  onPlayRow?: (row: VerbRow, phrase: string) => void;
}

const baseVerbName = (s = "") => s.replace(/\s*\([^)]*\)\s*$/, "").trim();
const shortSubject = (s = "") => s.split("/")[0].trim();

/** Subtle staggered typographic weights/offsets so it reads as poster art, not a second table */
const ART_SLOTS = [
  { size: "text-2xl lg:text-[26px]", offset: "translate-y-0", delay: 0 },
  { size: "text-xl lg:text-2xl", offset: "translate-y-1.5", delay: 1.1 },
  { size: "text-lg lg:text-xl", offset: "-translate-y-0.5", delay: 2.2 },
  { size: "text-xl lg:text-2xl", offset: "translate-y-1", delay: 0.7 },
  { size: "text-2xl lg:text-[26px]", offset: "-translate-y-1", delay: 1.8 },
  { size: "text-lg lg:text-xl", offset: "translate-y-0.5", delay: 2.8 },
] as const;

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function WhiteboardVerbArt({
  tables,
  isSecondVerbStep,
  activeRowId,
  revealAnswer,
  onPlayRow,
}: WhiteboardVerbArtProps) {
  const { items, watermark } = useMemo(() => {
    const all = tables.flatMap((t, tIdx) =>
      (t.rows || []).map((row) => ({
        row,
        tableIdx: tIdx,
        isSecond: tIdx === 1,
      })),
    );

    const activeTable = tables[isSecondVerbStep ? 1 : 0] || tables[0];
    const wm = baseVerbName(activeTable?.verb || "");

    // Up to 6 forms looks airy (e.g. 3 Singulier + 3 Pluriel); if 2 large tables, focus active verb
    if (all.length <= 6) {
      return { items: all, watermark: wm };
    }

    const activeIdx = isSecondVerbStep && tables[1] ? 1 : 0;
    const scoped = (tables[activeIdx]?.rows || []).slice(0, 6).map((row) => ({
      row,
      tableIdx: activeIdx,
      isSecond: activeIdx === 1,
    }));
    return { items: scoped, watermark: wm };
  }, [tables, isSecondVerbStep]);

  if (items.length === 0) return null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-[168px] w-full items-center justify-center overflow-hidden px-3 py-2 select-none">
        {/* Soft ambient theme glow */}
        <motion.div
          aria-hidden="true"
          animate={{
            opacity: [0.14, 0.24, 0.14],
            scale: [0.96, 1.04, 0.96],
          }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className={`pointer-events-none absolute h-40 w-56 rounded-full blur-3xl ${
            isSecondVerbStep ? "bg-purple-300" : "bg-sky-300"
          }`}
        />

        {/* Oversized faint infinitive watermark */}
        {watermark && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 flex items-center justify-center font-serif text-[88px] font-black italic tracking-tighter lg:text-[108px] ${
              isSecondVerbStep ? "text-purple-200/40" : "text-sky-200/45"
            }`}
          >
            {watermark}
          </span>
        )}

        {/* Calm staggered verb-ending typographic collage */}
        <div className="relative z-10 grid w-full max-w-[330px] grid-cols-2 items-center gap-x-5 gap-y-3.5">
          {items.map(({ row, isSecond }, idx) => {
            const slot = ART_SLOTS[idx % ART_SLOTS.length];
            const isActive = Boolean(activeRowId && activeRowId === row.id);
            const isHidden = isActive && !revealAnswer;
            const subj = shortSubject(row.subject);
            const phrase = `${row.subject}${/['’]$/.test(row.subject) ? "" : " "}${row.conjugation}`;

            const activeText = isSecond ? "text-purple-600" : "text-blue-600";
            const mutedText = isSecond
              ? "text-purple-400/75 hover:text-purple-600"
              : "text-blue-400/75 hover:text-blue-600";
            const activeRule = isSecond ? "bg-purple-500" : "bg-blue-500";
            const lockRing = isSecond
              ? "border-purple-300 bg-purple-50/90 text-purple-600"
              : "border-sky-300 bg-sky-50/90 text-blue-600";

            return (
              <motion.button
                key={row.id}
                type="button"
                disabled={isHidden}
                onClick={() => {
                  if (isHidden) return;
                  onPlayRow?.(row, phrase);
                }}
                animate={
                  isActive
                    ? {
                        opacity: 1,
                        scale: revealAnswer ? 1.08 : 1.04,
                      }
                    : {
                        opacity: [0.42, 0.62, 0.42],
                        scale: 1,
                      }
                }
                transition={
                  isActive
                    ? { duration: 0.45, ease: EASE }
                    : {
                        duration: 6.5,
                        delay: slot.delay,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                }
                className={`group/art flex flex-col items-center text-center transition-colors focus:outline-none ${
                  slot.offset
                } ${isHidden ? "cursor-default" : "cursor-pointer"}`}
                title={isHidden ? "Locked until solved" : `Hear "${phrase}"`}
              >
                <span
                  className={`text-[9px] font-black tracking-[0.16em] uppercase transition-colors ${
                    isActive ? activeText : "text-slate-400/80"
                  }`}
                >
                  {subj}
                </span>

                <AnimatePresence mode="wait" initial={false}>
                  {isHidden ? (
                    <motion.span
                      key="locked"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.25, ease: EASE }}
                      className={`mt-0.5 inline-flex items-center gap-1 rounded-xl border border-dashed px-3 py-0.5 font-serif text-lg font-black italic ${lockRing}`}
                    >
                      <Lock className="h-3 w-3 opacity-75" />
                      <span>?</span>
                    </motion.span>
                  ) : (
                    <motion.span
                      key={`open-${row.conjugation}-${isActive && revealAnswer}`}
                      initial={
                        isActive ? { opacity: 0, y: 6, scale: 0.94 } : false
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.4, ease: EASE }}
                      className={`relative font-serif italic leading-tight tracking-[-0.02em] ${
                        isActive
                          ? `text-3xl font-black lg:text-[34px] ${activeText}`
                          : `${slot.size} font-bold ${mutedText}`
                      }`}
                    >
                      {row.conjugation}
                      {isActive && revealAnswer && (
                        <motion.span
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: 0.45,
                            delay: 0.08,
                            ease: EASE,
                          }}
                          className={`mt-0.5 block h-[2.5px] w-full origin-center rounded-full ${activeRule}`}
                        />
                      )}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </div>
    </MotionConfig>
  );
}