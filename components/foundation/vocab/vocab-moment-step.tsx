// components/foundation/vocab/vocab-moment-step.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Volume2,
  Check,
  Sparkles,
  Lock,
  Headphones,
  Zap,
  HelpCircle,
  Lightbulb,
} from "lucide-react";
import { useWordAudio } from "@/context/word-audio-context";
import { useMatrix } from "@/context/matrix-context";
import { useSpeakWord, cleanWord } from "@/components/foundation/word-tap";
import { getPresignedUrls } from "@/app/actions/s3";
import { playSfx } from "@/lib/sfx";

// Extracts gender icon, badge theme, and splits article ("le", "la", "l'") from the root noun
function parseWordLinguistics(rawWord: string): {
  symbol: string;
  label: string;
  badgeClass: string;
  articleClass: string;
  article: string | null;
  noun: string;
} {
  const trimmed = (rawWord || "").trim();
  const lower = trimmed.toLowerCase();

  if (
    lower.startsWith("le ") ||
    lower.startsWith("un ") ||
    lower.startsWith("el ")
  ) {
    const spaceIdx = trimmed.indexOf(" ");
    return {
      symbol: "♂",
      label: "Masculine",
      badgeClass:
        "bg-sky-100 text-blue-700 ring-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/30",
      articleClass:
        "bg-sky-100 text-blue-700 border-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30",
      article: trimmed.slice(0, spaceIdx),
      noun: trimmed.slice(spaceIdx + 1),
    };
  }

  if (
    lower.startsWith("la ") ||
    lower.startsWith("une ") ||
    lower.startsWith("una ")
  ) {
    const spaceIdx = trimmed.indexOf(" ");
    return {
      symbol: "♀",
      label: "Feminine",
      badgeClass:
        "bg-rose-100 text-rose-700 ring-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/30",
      articleClass:
        "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30",
      article: trimmed.slice(0, spaceIdx),
      noun: trimmed.slice(spaceIdx + 1),
    };
  }

  if (lower.startsWith("l'") || lower.startsWith("l’")) {
    return {
      symbol: "⚡",
      label: "Vowel Link (l')",
      badgeClass:
        "bg-violet-100 text-purple-700 ring-violet-200 dark:bg-violet-500/20 dark:text-violet-300 dark:ring-violet-500/30",
      articleClass:
        "bg-violet-100 text-purple-700 border-violet-200 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-500/30",
      article: trimmed.slice(0, 2),
      noun: trimmed.slice(2),
    };
  }

  if (
    lower.startsWith("les ") ||
    lower.startsWith("des ") ||
    lower.startsWith("los ") ||
    lower.startsWith("las ")
  ) {
    const spaceIdx = trimmed.indexOf(" ");
    return {
      symbol: "✦",
      label: "Plural",
      badgeClass:
        "bg-amber-100 text-amber-800 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/30",
      articleClass:
        "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30",
      article: trimmed.slice(0, spaceIdx),
      noun: trimmed.slice(spaceIdx + 1),
    };
  }

  return {
    symbol: "★",
    label: "Key Expression",
    badgeClass:
      "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700",
    articleClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
    article: null,
    noun: trimmed,
  };
}

export function VocabMomentStep({
  data = [],
  onNext,
}: {
  data: any[];
  onNext: () => void;
}) {
  const { activeWord, isPlaying, stopAudio } = useWordAudio();
  const { trackInteraction } = useMatrix();
  const speak = useSpeakWord();

  const [heardIndices, setHeardIndices] = useState<Set<number>>(new Set());
  const [matchedIndices, setMatchedIndices] = useState<Set<number>>(new Set());
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [signedImages, setSignedImages] = useState<Record<string, string>>({});

  useEffect(() => {
    const keysToSign = data
      .map((item) => item?.imageS3Key || item?.image_s3_key)
      .filter(
        (k): k is string =>
          Boolean(k) &&
          typeof k === "string" &&
          !k.startsWith("http://") &&
          !k.startsWith("https://"),
      );

    if (keysToSign.length === 0) return;

    let cancelled = false;
    getPresignedUrls(keysToSign)
      .then((res) => {
        if (!cancelled && res) {
          setSignedImages(res);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [data]);

  const getItemImageUrl = (item: any): string | null => {
    if (!item) return null;
    if (item.imageUrl) return item.imageUrl;
    const rawKey = item.imageS3Key || item.image_s3_key;
    if (!rawKey) return null;
    if (rawKey.startsWith("http://") || rawKey.startsWith("https://")) {
      return rawKey;
    }
    return signedImages[rawKey] || null;
  };

  const quizOrder = useMemo(() => {
    const indices = data.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices;
  }, [data]);

  useEffect(() => {
    data.forEach((item) => {
      const key = cleanWord(item.word);
      if (key) trackInteraction(key, { seen: 1 });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalWords = data.length;
  const allHeard = heardIndices.size >= totalWords && totalWords > 0;
  const allMatched = matchedIndices.size >= totalWords && totalWords > 0;

  const activeQuizTargetIdx = useMemo(() => {
    if (!allHeard || allMatched) return null;
    return quizOrder.find((idx) => !matchedIndices.has(idx)) ?? null;
  }, [allHeard, allMatched, quizOrder, matchedIndices]);

  const activeQuizItem =
    activeQuizTargetIdx !== null ? data[activeQuizTargetIdx] : null;
  const activeQuizImageUrl = getItemImageUrl(activeQuizItem);

  const handleCardTap = (idx: number, item: any) => {
    speak(item.word);

    if (!allHeard) {
      playSfx("tap");
      setHeardIndices((prev) => {
        const next = new Set(prev);
        next.add(idx);
        return next;
      });
      return;
    }

    if (allHeard && !allMatched && activeQuizTargetIdx !== null) {
      if (matchedIndices.has(idx)) return;

      if (idx === activeQuizTargetIdx) {
        const willComplete = matchedIndices.size + 1 >= totalWords;
        playSfx(willComplete ? "spark" : "correct");
        setWrongIdx(null);
        setMatchedIndices((prev) => {
          const next = new Set(prev);
          next.add(idx);
          return next;
        });
      } else {
        playSfx("wrong");
        setWrongIdx(idx);
        setTimeout(() => setWrongIdx(null), 500);
      }
    }
  };

  const handleNext = () => {
    stopAudio();
    onNext();
  };

  return (
    <div className="flex h-full flex-1 flex-col justify-between p-3 sm:p-8 animate-in fade-in duration-500">
      {/* =====================================================================
          1. HEADER + STICKY HIGH-VISIBILITY DIRECTION BANNER
          ===================================================================== */}
      <div className="space-y-2.5 sm:space-y-4 text-center">
        <div>
          <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-3xl dark:text-zinc-100">
            {allMatched
              ? "Vocabulary Locked In! 🎉"
              : allHeard
                ? "Picture & Word Match"
                : "New Scene Vocabulary"}
          </h2>
          <p className="hidden sm:block mt-1 text-sm font-semibold text-slate-500 md:text-base dark:text-zinc-400">
            {allMatched
              ? "You've unlocked and connected every word. Tap any card to listen again or start your drills."
              : allHeard
                ? "Match the highlighted English meaning below to the right target word card."
                : "Tap each card below to hear its native pronunciation, gender article, and visual."}
          </p>
        </div>

        {/* Sticky Direction Banner */}
        <div
          className={`sticky top-0 z-20 mx-auto flex w-full max-w-2xl items-center justify-center gap-3 sm:gap-4 rounded-2xl border-2 border-b-4 px-3.5 py-2.5 sm:px-6 sm:py-4 shadow-md backdrop-blur-md transition-colors ${
            allMatched
              ? "border-emerald-300 border-b-emerald-400 bg-emerald-50/95 dark:border-emerald-500/40 dark:border-b-emerald-700 dark:bg-emerald-950/60"
              : allHeard
                ? "border-amber-300 border-b-amber-400 bg-amber-50/95 dark:border-amber-500/40 dark:border-b-amber-700 dark:bg-amber-950/50"
                : "border-sky-200 border-b-sky-300 bg-sky-50/95 dark:border-sky-500/40 dark:border-b-sky-700 dark:bg-sky-950/50"
          }`}
        >
          {allHeard && !allMatched && activeQuizImageUrl ? (
            <div className="h-12 w-14 sm:h-16 sm:w-20 shrink-0 overflow-hidden rounded-xl border-2 border-amber-400 bg-white shadow-xs dark:bg-zinc-900">
              <img
                src={activeQuizImageUrl}
                alt={activeQuizItem?.gloss || "Target"}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div
              className={`flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl border-b-[3px] text-white shadow-2xs ${
                allMatched
                  ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600"
                  : allHeard
                    ? "border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                    : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600"
              }`}
            >
              {allMatched ? (
                <Sparkles className="h-5 w-5 sm:h-6 sm:w-6" />
              ) : allHeard ? (
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 fill-current" />
              ) : (
                <Headphones className="h-5 w-5 sm:h-6 sm:w-6" />
              )}
            </div>
          )}

          <div className="min-w-0 flex-1 text-left">
            {!allHeard ? (
              <>
                <p className="text-[11px] sm:text-xs font-black tracking-wider text-blue-700 uppercase dark:text-sky-300">
                  Step 1 of 2 • Audio Discovery ({heardIndices.size}/
                  {totalWords})
                </p>
                <p className="text-sm font-black text-slate-900 sm:text-lg md:text-xl leading-snug dark:text-zinc-100">
                  Tap all {totalWords} cards below to hear their pronunciation
                </p>
              </>
            ) : !allMatched && activeQuizItem ? (
              <>
                <p className="text-[11px] sm:text-xs font-black tracking-wider text-amber-800 uppercase dark:text-amber-300">
                  Step 2 of 2 • Match Meaning ({matchedIndices.size + 1} of{" "}
                  {totalWords})
                </p>
                <p className="text-sm font-black text-slate-900 sm:text-lg md:text-xl leading-snug dark:text-zinc-100">
                  Tap the card that means:{" "}
                  <span className="inline-block rounded-xl bg-amber-300/90 px-2.5 py-0.5 font-black text-slate-950 ring-1 ring-amber-400">
                    &ldquo;{activeQuizItem.gloss}&rdquo;
                  </span>
                </p>
              </>
            ) : (
              <>
                <p className="text-[11px] sm:text-xs font-black tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                  Step 2 of 2 Complete • {totalWords}/{totalWords} Mastered
                </p>
                <p className="text-sm font-black text-slate-900 sm:text-lg md:text-xl leading-snug dark:text-zinc-100">
                  All words locked in! Begin your Cooldown Drills below.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. RESPONSIVE CARDS GRID
          ===================================================================== */}
      <div className="my-auto py-2.5 sm:py-4">
        <div className="grid grid-cols-1 gap-2.5 sm:gap-4 md:grid-cols-3">
          {data.map((item, idx) => {
            const isSpeakingThis = isPlaying && activeWord === item.word;
            const isHeard = heardIndices.has(idx);
            const isMatched = matchedIndices.has(idx);
            const isWrongShake = wrongIdx === idx;
            const ling = parseWordLinguistics(item.word);
            const imageUrl = getItemImageUrl(item);

            const hideGlossForQuiz = allHeard && !isMatched;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleCardTap(idx, item)}
                className={`group relative flex min-w-0 flex-row items-center gap-3 overflow-hidden rounded-2xl p-3 text-left transition-all duration-200 focus:outline-none md:flex-col md:justify-between md:rounded-3xl md:p-5 md:text-center ${
                  isWrongShake
                    ? "translate-x-1 border-2 border-b-[5px] md:border-b-[6px] border-rose-400 bg-rose-50/70 dark:border-rose-500 dark:bg-rose-950/50"
                    : isMatched
                      ? "border-2 border-b-[5px] md:border-b-[6px] border-emerald-500 bg-gradient-to-b from-emerald-50/80 via-white to-white shadow-md shadow-emerald-500/10 dark:border-emerald-500/70 dark:from-emerald-950/50 dark:via-zinc-900 dark:to-zinc-900"
                      : isSpeakingThis
                        ? "-translate-y-0.5 border-2 border-b-[5px] md:border-b-[6px] border-blue-600 bg-gradient-to-b from-sky-50 via-white to-white shadow-lg shadow-blue-500/15 dark:border-sky-400 dark:from-sky-950/50 dark:via-zinc-900 dark:to-zinc-900"
                        : isHeard && !allHeard
                          ? "border-2 border-b-[5px] md:border-b-[6px] border-sky-400 bg-gradient-to-b from-sky-50/60 via-white to-white shadow-sm dark:border-sky-500/60 dark:from-sky-950/40 dark:via-zinc-900 dark:to-zinc-900"
                          : "border-2 border-b-[5px] md:border-b-[6px] border-slate-200 border-b-slate-300 bg-white shadow-xs hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md active:translate-y-0.5 active:border-b-2 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/70 dark:hover:border-sky-500/60"
                }`}
              >
                {/* DESKTOP TOP ROW: Gender Icon Badge + Status Pill */}
                <div className="hidden md:mb-3 md:flex md:w-full md:items-center md:justify-between md:gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wide uppercase ring-1 ${ling.badgeClass}`}
                  >
                    <span className="text-xs leading-none">{ling.symbol}</span>
                    <span>{ling.label}</span>
                  </span>

                  {isMatched ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-black text-white shadow-2xs">
                      <Check className="h-3 w-3 stroke-[3]" />
                      Matched
                    </span>
                  ) : isHeard ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
                      <Check className="h-3 w-3 stroke-[3]" />
                      Heard
                    </span>
                  ) : (
                    <span className="animate-pulse rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      Tap to Hear
                    </span>
                  )}
                </div>

                {/* VISUAL THUMBNAIL */}
                {imageUrl ? (
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 shadow-inner md:mb-3.5 md:h-36 md:w-full md:rounded-2xl dark:border-zinc-800 dark:bg-zinc-800">
                    <img
                      src={imageUrl}
                      alt={item.word}
                      className={`h-full w-full object-cover transition-all duration-300 group-hover:scale-105 ${
                        hideGlossForQuiz ? "scale-105 opacity-75 blur-[6px]" : ""
                      }`}
                    />
                    <div
                      className={`absolute right-1.5 bottom-1.5 md:right-2.5 md:bottom-2.5 flex h-7 w-7 md:h-9 md:w-9 items-center justify-center rounded-lg md:rounded-xl border-b-2 md:border-b-[3px] shadow-md transition-all ${
                        isMatched
                          ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                          : isSpeakingThis
                            ? "scale-110 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                            : "border-slate-300 bg-white/95 text-blue-600 group-hover:border-blue-800 group-hover:bg-gradient-to-b group-hover:from-sky-400 group-hover:to-blue-600 group-hover:text-white dark:border-zinc-950 dark:bg-zinc-900/95 dark:text-sky-400"
                      }`}
                    >
                      <Volume2
                        size={14}
                        className={isSpeakingThis ? "animate-bounce" : ""}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex shrink-0 flex-col items-center md:my-3">
                    <div
                      className={`flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-2xl border-b-4 transition-all duration-200 ${
                        isMatched
                          ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-md"
                          : isSpeakingThis
                            ? "scale-110 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-lg"
                            : isHeard
                              ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-sm"
                              : "border-sky-200 bg-sky-50 text-blue-600 group-hover:border-blue-800 group-hover:bg-gradient-to-b group-hover:from-sky-400 group-hover:to-blue-600 group-hover:text-white dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300"
                      }`}
                    >
                      <Volume2
                        size={20}
                        className={isSpeakingThis ? "animate-bounce" : ""}
                      />
                    </div>
                  </div>
                )}

                {/* RIGHT COLUMN ON MOBILE / BOTTOM STACK ON DESKTOP */}
                <div className="flex min-w-0 flex-1 flex-col md:w-full md:items-center">
                  {/* MOBILE TOP ROW: Gender Badge + Status Pill */}
                  <div className="mb-1 flex w-full items-center justify-between gap-1.5 md:hidden">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black tracking-wide uppercase ring-1 ${ling.badgeClass}`}
                    >
                      <span>{ling.symbol}</span>
                      <span>{ling.label}</span>
                    </span>

                    {isMatched ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500 px-2 py-0.5 text-[9px] font-black text-white">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                        Matched
                      </span>
                    ) : isHeard ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-100 px-2 py-0.5 text-[9px] font-extrabold text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                        Heard
                      </span>
                    ) : (
                      <span className="animate-pulse rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                        Tap to Hear
                      </span>
                    )}
                  </div>

                  {/* Color-Split Article Pill + Root Noun */}
                  <div className="mb-1.5 md:mb-3 flex flex-wrap items-baseline gap-1.5 md:justify-center">
                    {ling.article && (
                      <span
                        className={`rounded-lg border px-1.5 py-0.5 text-sm font-black sm:text-base md:px-2 md:text-lg ${ling.articleClass}`}
                      >
                        {ling.article}
                      </span>
                    )}
                    <h3 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl md:text-2xl dark:text-zinc-100">
                      {ling.noun}
                    </h3>
                  </div>

                  {/* Meaning & Memory Hook Slot */}
                  <div className="w-full rounded-xl md:rounded-2xl bg-slate-50 px-2.5 py-1.5 md:px-3 md:py-2.5 ring-1 ring-slate-200/70 dark:bg-zinc-900/90 dark:ring-zinc-800">
                    {hideGlossForQuiz ? (
                      <span className="inline-flex items-center gap-1.5 py-0.5 text-xs font-extrabold text-blue-600 dark:text-sky-400">
                        <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                        Tap to match meaning
                      </span>
                    ) : (
                      <div className="space-y-0.5 md:space-y-1">
                        <p className="text-xs font-black text-slate-800 sm:text-sm md:text-base dark:text-zinc-100">
                          &ldquo;{item.gloss}&rdquo;
                        </p>
                        {item.labelHint &&
                          item.labelHint.toLowerCase() !==
                            item.gloss?.toLowerCase() && (
                            <div className="flex w-full items-start md:justify-center gap-1 text-[10px] md:text-[11px] leading-snug font-bold text-slate-500 dark:text-zinc-400">
                              <Lightbulb className="mt-0.5 h-3 w-3 shrink-0 text-amber-500" />
                              <span className="line-clamp-1 md:line-clamp-none break-words">
                                {item.labelHint}
                              </span>
                            </div>
                          )}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          3. CLEAN FOOTER CTA
          ===================================================================== */}
      <div className="flex justify-center border-t border-slate-100 pt-3 sm:pt-5 dark:border-zinc-800">
        <button
          type="button"
          disabled={!allMatched}
          onClick={handleNext}
          className={`inline-flex w-full items-center justify-center gap-2.5 rounded-2xl px-10 py-3.5 text-sm font-black transition-all sm:w-auto sm:text-base ${
            allMatched
              ? "border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/25 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              : "cursor-not-allowed bg-slate-200/80 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500"
          }`}
        >
          {!allMatched && <Lock className="h-4 w-4" />}
          <span>Begin Cooldown Drills</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}