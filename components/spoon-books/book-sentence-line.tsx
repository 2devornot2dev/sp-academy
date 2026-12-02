// components/spoon-books/book-sentence-line.tsx
"use client";

import React from "react";
import { motion } from "framer-motion";
import type {
  BookSentence,
  PageDefinition,
  SentenceSfxCue,
} from "@/lib/schema/book-schema";

interface BookSentenceLineProps {
  sentences: BookSentence[];
  isCinemaView: boolean;
  isPlayDisabled: boolean;
  activeSentenceIdx: number | null;
  activeWordIdx: number | null;
  activeSfxSentenceIdx: number | null;
  pageVocabSet: Map<string, PageDefinition>;
  getWordPronClass: (wordToken: string, flatWordIdx: number) => string | null;
  onTapSentence: (index: number, sentence: BookSentence) => void;
  onTapVocab: (defn: PageDefinition) => void;
  onTapInlineSfx: (sfx: SentenceSfxCue, sentenceIdx: number) => void;
}

export function BookSentenceLine({
  sentences,
  isCinemaView,
  isPlayDisabled,
  activeSentenceIdx,
  activeWordIdx,
  activeSfxSentenceIdx,
  pageVocabSet,
  getWordPronClass,
  onTapSentence,
  onTapVocab,
  onTapInlineSfx,
}: BookSentenceLineProps) {
  let runningFlatWordIdx = 0;

  return (
    <>
      {sentences.map((sent, sIdx) => {
        const isSentenceActive = activeSentenceIdx === sIdx;
        const words = sent.textTarget.trim().split(/\s+/);
        const sfx = sent.sfx?.audioS3Key ? sent.sfx : null;
        const isSfxPlaying = activeSfxSentenceIdx === sIdx;

        // Place inline emoji right after anchorWordIndex if trigger="after_word", else right after last word
        const inlineEmojiAfterIdx =
          sfx &&
          sfx.trigger === "after_word" &&
          typeof sfx.anchorWordIndex === "number" &&
          sfx.anchorWordIndex >= 0 &&
          sfx.anchorWordIndex < words.length
            ? sfx.anchorWordIndex
            : sfx
              ? words.length - 1
              : -1;

        return (
          <span
            key={sent.sentenceIndex ?? sIdx}
            onClick={() => onTapSentence(sIdx, sent)}
            className={`mr-2 inline rounded-lg px-0.5 py-0.5 transition-opacity ${
              !isCinemaView ? "sm:mr-2.5 sm:px-1" : ""
            } ${isPlayDisabled ? "cursor-default" : "cursor-pointer"} ${
              activeSentenceIdx !== null && !isSentenceActive
                ? "opacity-65 hover:opacity-100"
                : "opacity-100"
            }`}
          >
            {words.map((wordToken, wIdx) => {
              const flatIdx = runningFlatWordIdx++;
              const isWordHighlighted =
                isSentenceActive && activeWordIdx === wIdx;
              const cleanToken = wordToken
                .toLowerCase()
                .replace(/[.,!?'"«»]/g, "");
              const matchedDefn = pageVocabSet.get(cleanToken);
              const pronClass = getWordPronClass(wordToken, flatIdx);

              return (
                <React.Fragment key={wIdx}>
                  <span
                    onClick={(e) => {
                      if (matchedDefn) {
                        e.stopPropagation();
                        onTapVocab(matchedDefn);
                      }
                    }}
                    className={`mr-1 inline-block rounded-lg px-1 py-0.5 transition-all duration-150 ${
                      !isCinemaView ? "sm:px-1.5" : ""
                    } ${
                      isWordHighlighted
                        ? "-translate-y-0.5 scale-105 bg-amber-300 text-slate-950 shadow-[0_0_20px_rgba(252,211,77,0.75)]"
                        : pronClass
                          ? pronClass
                          : matchedDefn
                            ? "text-emerald-300 underline decoration-emerald-400 decoration-2 underline-offset-4 hover:bg-white/15"
                            : !isCinemaView
                              ? "hover:text-sky-300"
                              : ""
                    }`}
                  >
                    {wordToken}
                  </span>

                  {/* INLINE ANIMATED SFX EMOJI RIGHT AT THE EXACT ANCHOR WORD OR SENTENCE END */}
                  {sfx && wIdx === inlineEmojiAfterIdx && (
                    <motion.button
                      type="button"
                      animate={
                        isSfxPlaying
                          ? { scale: [1, 1.35, 1.1, 1], rotate: [0, -10, 10, 0] }
                          : { scale: 1, rotate: 0 }
                      }
                      transition={{ duration: 0.45 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onTapInlineSfx(sfx, sIdx);
                      }}
                      title={`${sfx.label} — Tap to hear sound effect`}
                      className={`mr-1.5 inline-flex align-middle items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs font-black transition-all ${
                        isSfxPlaying
                          ? "border-amber-300 bg-amber-300 text-slate-950 shadow-[0_0_18px_rgba(252,211,77,0.85)]"
                          : "border-white/25 bg-white/15 text-white hover:bg-white/25"
                      }`}
                    >
                      <span className="text-sm leading-none">
                        {sfx.emoji || "🔊"}
                      </span>
                      {isSfxPlaying && (
                        <span className="pr-0.5 text-[10px] tracking-wide uppercase">
                          {sfx.label}
                        </span>
                      )}
                    </motion.button>
                  )}
                </React.Fragment>
              );
            })}
          </span>
        );
      })}
    </>
  );
}