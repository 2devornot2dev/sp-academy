// components/spoon-books/book-checkpoint-drawer.tsx
"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Mic, Loader2, ChevronRight } from "lucide-react";
import { playSfx } from "@/lib/sfx";
import type { LocalizedPage, CheckpointOption } from "@/lib/schema/book-schema";
import {
  CELEBRATION_EMOJIS,
  cleanTokenKey,
  type PagePronResult,
} from "./book-types";

interface BookCheckpointDrawerProps {
  isOpen: boolean;
  isCinema?: boolean;
  currentPage: number;
  totalPages: number;
  activePageContent?: LocalizedPage;
  checkpointTargetPhrase: string;
  shuffledOptions: CheckpointOption[];
  selectedOption: CheckpointOption | null;
  setSelectedOption: (opt: CheckpointOption) => void;
  emojiBurstKey: number;
  setEmojiBurstKey: React.Dispatch<React.SetStateAction<number>>;
  wrongShakeKey: number;
  setWrongShakeKey: React.Dispatch<React.SetStateAction<number>>;
  checkpointPronResult: PagePronResult | null;
  recordingTarget: "page" | "checkpoint" | null;
  pronStatus: "idle" | "listening" | "analyzing";
  isCurrentPageSolved: boolean;
  onClose: () => void;
  onCompleteCheckpoint: () => void;
  onCheckpointSpeak: () => void;
  onNextPage: () => void;
}

export function BookCheckpointDrawer({
  isOpen,
  isCinema = false,
  currentPage,
  totalPages,
  activePageContent,
  checkpointTargetPhrase,
  shuffledOptions,
  selectedOption,
  setSelectedOption,
  emojiBurstKey,
  setEmojiBurstKey,
  wrongShakeKey,
  setWrongShakeKey,
  checkpointPronResult,
  recordingTarget,
  pronStatus,
  isCurrentPageSolved,
  onClose,
  onCompleteCheckpoint,
  onCheckpointSpeak,
  onNextPage,
}: BookCheckpointDrawerProps) {
  const checkpoint = activePageContent?.checkpoint;
  const isMultipleChoice =
    checkpoint?.type === "multiple_choice" && shuffledOptions.length > 0;

  return (
    <AnimatePresence>
      {isOpen && checkpoint && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className={`fixed inset-0 bg-slate-950/50 backdrop-blur-xs ${
              isCinema ? "z-[70]" : "z-40"
            }`}
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className={`fixed mx-auto flex w-auto max-w-xl flex-col overflow-y-auto rounded-[2rem] border-2 border-b-[6px] border-slate-200 bg-white text-slate-900 shadow-2xl ${
              isCinema
                ? "inset-x-4 top-3 bottom-3 z-[80] my-auto max-h-[92dvh] p-4 sm:p-6"
                : "inset-x-3 bottom-3 z-50 max-h-[85dvh] p-5 sm:inset-x-0 sm:bottom-5 sm:w-full sm:p-7"
            }`}
          >
            {/* Confetti / Emoji Burst */}
            <AnimatePresence>
              {emojiBurstKey > 0 && (
                <div
                  key={emojiBurstKey}
                  className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
                >
                  {CELEBRATION_EMOJIS.map((item, idx) => (
                    <motion.span
                      key={idx}
                      initial={{
                        y: -40,
                        x: 0,
                        opacity: 1,
                        scale: 0.5,
                        rotate: -15,
                      }}
                      animate={{
                        y: [0, 140, 280],
                        x: [0, item.xDrift, item.xDrift * 1.3],
                        opacity: [1, 1, 0],
                        scale: [0.8, 1.35, 1],
                        rotate: [-15, 18, -10],
                      }}
                      transition={{
                        duration: 1.25,
                        delay: item.delay,
                        ease: "easeOut",
                      }}
                      style={{ left: item.left }}
                      className="absolute top-0 text-2xl select-none sm:text-3xl"
                    >
                      {item.emoji}
                    </motion.span>
                  ))}
                </div>
              )}
            </AnimatePresence>

            {/* Drawer Header */}
            <div className="mb-3.5 flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-0.5 text-[10px] font-black tracking-wide text-blue-700 uppercase">
                  <Sparkles className="h-3 w-3" />
                  Page {currentPage} Challenge
                </span>
                <h3 className="mt-1.5 text-base font-extrabold text-slate-900 sm:text-lg">
                  {checkpoint.questionNative}
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-slate-100 p-2 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Multiple Choice vs Speak Phrase */}
            {isMultipleChoice ? (
              <div
                className={
                  isCinema
                    ? "grid grid-cols-1 gap-2 sm:grid-cols-2"
                    : "space-y-2.5"
                }
              >
                {shuffledOptions.map((opt, i) => {
                  const isSelected = selectedOption?.text === opt.text;
                  const isCorrectSelection = isSelected && opt.isCorrect;
                  const isWrongSelection = isSelected && !opt.isCorrect;

                  return (
                    <motion.button
                      key={i}
                      type="button"
                      animate={
                        isWrongSelection
                          ? { x: [0, -6, 6, -4, 4, 0] }
                          : isCorrectSelection
                            ? { scale: [1, 1.02, 1] }
                            : { x: 0, scale: 1 }
                      }
                      transition={{ duration: 0.32 }}
                      onClick={() => {
                        setSelectedOption(opt);
                        if (opt.isCorrect) {
                          playSfx("correct");
                          setEmojiBurstKey((prev) => prev + 1);
                          onCompleteCheckpoint();
                        } else {
                          playSfx("wrong");
                          setWrongShakeKey((prev) => prev + 1);
                        }
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl border-2 border-b-4 px-4 py-3 text-left text-sm font-black transition-all duration-150 ${
                        isCorrectSelection
                          ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/25"
                          : isWrongSelection
                            ? "border-rose-400 bg-rose-50 text-rose-900"
                            : "border-slate-200 border-b-slate-300 bg-white text-slate-800 hover:-translate-y-0.5 hover:border-sky-300"
                      }`}
                    >
                      <span>{opt.text}</span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black transition-all ${
                          isCorrectSelection
                            ? "scale-110 bg-white/25 text-white"
                            : isWrongSelection
                              ? "bg-rose-200 text-rose-800"
                              : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {isCorrectSelection
                          ? "✓"
                          : isWrongSelection
                            ? "✗"
                            : String.fromCharCode(65 + i)}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl bg-sky-50 p-4 text-center">
                  <p className="flex flex-wrap items-center justify-center gap-1.5 text-lg font-black text-sky-900">
                    {checkpointTargetPhrase
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((w, idx) => {
                        const entry =
                          checkpointPronResult?.wordScores[`idx:${idx}`] ||
                          checkpointPronResult?.wordScores[cleanTokenKey(w)];
                        const pillClass = !entry
                          ? ""
                          : entry.accuracy >= 80
                            ? "rounded-lg bg-emerald-100 px-1.5 py-0.5 text-emerald-800 ring-1 ring-emerald-300"
                            : entry.accuracy >= 60
                              ? "rounded-lg bg-amber-100 px-1.5 py-0.5 text-amber-900 ring-1 ring-amber-300"
                              : "rounded-lg bg-rose-100 px-1.5 py-0.5 text-rose-800 underline decoration-wavy ring-1 ring-rose-300";
                        return (
                          <span key={idx} className={pillClass}>
                            {w}
                          </span>
                        );
                      })}
                  </p>
                  {checkpoint.speakChallenge?.phoneticGuide && (
                    <p className="mt-1 text-xs font-medium text-sky-600">
                      /{checkpoint.speakChallenge.phoneticGuide}/
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onCheckpointSpeak}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 py-3.5 text-sm font-black transition ${
                    recordingTarget === "checkpoint" &&
                    pronStatus === "listening"
                      ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                      : isCurrentPageSolved
                        ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/25"
                        : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                  }`}
                >
                  {recordingTarget === "checkpoint" &&
                  pronStatus === "analyzing" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Highlighting Pronunciation...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      <span>
                        {recordingTarget === "checkpoint" &&
                        pronStatus === "listening"
                          ? "Listening... Tap when done"
                          : isCurrentPageSolved
                            ? "Great Job Reading! 🎉"
                            : "Tap & Read Phrase Out Loud"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Drawer Footer */}
            <div className="mt-4 flex min-h-[68px] items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
              <div className="flex-1 text-xs leading-relaxed">
                {selectedOption ? (
                  <motion.p
                    key={`${selectedOption.text}-${wrongShakeKey}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={
                      selectedOption.isCorrect
                        ? "font-semibold text-emerald-800"
                        : "font-medium text-rose-700"
                    }
                  >
                    <span className="font-black">
                      {selectedOption.isCorrect ? "🎉 Spot on! " : "💡 Hint: "}
                    </span>
                    {selectedOption.spriteReaction}
                  </motion.p>
                ) : isCurrentPageSolved ? (
                  <p className="font-semibold text-emerald-700">
                    🎉 Challenge complete! You&apos;re ready for the next page.
                  </p>
                ) : (
                  <p className="font-medium text-slate-400">
                    Complete the challenge above to unlock the next page...
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={!isCurrentPageSolved}
                onClick={onNextPage}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-black transition-all ${
                  isCurrentPageSolved
                    ? "border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0"
                    : "cursor-not-allowed bg-slate-200/70 text-slate-400"
                }`}
              >
                <span>
                  {currentPage === totalPages ? "Finish" : "Next Page"}
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}