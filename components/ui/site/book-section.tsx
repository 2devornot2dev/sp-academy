// components/ui/book-section.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Headphones,
  Layers,
  Pause,
  Play,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";

type BookChapter = "read" | "listen" | "levels";

const CHAPTERS: Array<{ id: BookChapter; label: string; tag: string }> = [
  { id: "read", label: "Read Along", tag: "Ch. 01" },
  { id: "listen", label: "Listen Along", tag: "Ch. 02" },
  { id: "levels", label: "Levels & Drops", tag: "Ch. 03" },
];

const AUTO_SWITCH_MS = 5500;

const SAMPLE_WORDS = [
  { text: "Le", gloss: "the" },
  { text: "petit", gloss: "little · adj" },
  { text: "chat", gloss: "cat · noun" },
  { text: "saute", gloss: "jumps · verb" },
  { text: "sur", gloss: "onto" },
  { text: "la", gloss: "the" },
  { text: "table.", gloss: "table · noun" },
];

const LEVEL_TIERS = [
  {
    badge: "Zero (A0)",
    title: "1 Short Sentence Per Page",
    desc: "3–6 concrete words with clear visuals and instant audio.",
    accent: "bg-secondary/15 text-secondary",
  },
  {
    badge: "Beginner (A1)",
    title: "Everyday Mini-Stories",
    desc: "1–2 natural sentences per page building present-tense flow.",
    accent: "bg-primary/15 text-primary",
  },
  {
    badge: "Intermediate (A2–B1)",
    title: "Plot Twists & Natural Idioms",
    desc: "Richer storytelling, dialogue, and native-speed audio.",
    accent: "bg-tertiary/15 text-tertiary",
  },
];

export function BookSection({ ctaHref = "/signup" }: { ctaHref?: string }) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [karaokeIdx, setKaraokeIdx] = useState(2);
  const [speed, setSpeed] = useState<"0.75x" | "1.0x">("1.0x");
  const [selectedWord, setSelectedWord] = useState<{
    text: string;
    gloss: string;
  }>({ text: "chat", gloss: "cat · noun" });

  const reduceMotion = useReducedMotion();
  const activeChapter = CHAPTERS[chapterIdx].id;

  useEffect(() => {
    if (isHovered || reduceMotion) return;
    const timer = window.setInterval(() => {
      setChapterIdx((prev) => (prev + 1) % CHAPTERS.length);
    }, AUTO_SWITCH_MS);
    return () => window.clearInterval(timer);
  }, [isHovered, reduceMotion, chapterIdx]);

  useEffect(() => {
    if (!isPlaying || reduceMotion || activeChapter === "levels") return;
    const ms = speed === "0.75x" ? 850 : 600;
    const timer = window.setInterval(() => {
      setKaraokeIdx((prev) => (prev + 1) % SAMPLE_WORDS.length);
    }, ms);
    return () => window.clearInterval(timer);
  }, [isPlaying, reduceMotion, speed, activeChapter]);

  return (
    <section
      id="books"
      aria-labelledby="books-heading"
      className="relative isolate overflow-clip py-20 sm:py-28 lg:flex lg:min-h-[95svh] lg:items-center lg:py-20"
      style={{
        background:
          "linear-gradient(135deg, #f3e8ff 0%, #ecdcfd 52%, #f5f3ff 100%)",
      }}
    >
      {/* Subtle Brand-Token Ambient Shapes */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        aria-hidden="true"
      >
        <motion.div
          className="absolute left-[10%] top-[16%] h-80 w-80 rounded-full bg-tertiary/20 mix-blend-multiply blur-[95px]"
          animate={
            reduceMotion
              ? undefined
              : { scale: [1, 1.12, 1], opacity: [0.3, 0.48, 0.3] }
          }
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute right-[8%] bottom-[12%] h-72 w-72 rounded-full bg-primary/15 mix-blend-multiply blur-[95px]"
          animate={
            reduceMotion
              ? undefined
              : { scale: [1.08, 1, 1.08], opacity: [0.25, 0.42, 0.25] }
          }
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute right-[6%] top-[12%] h-28 w-28 rounded-full border-2 border-tertiary/20"
          animate={
            reduceMotion ? undefined : { y: [0, 14, 0], rotate: [0, -10, 0] }
          }
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="mx-auto w-full max-w-[72rem] px-4 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-10 sm:gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)] lg:gap-[clamp(2.5rem,5.5vw,5rem)]">
          {/* LEFT: STACKED OPEN STORYBOOK SHOWCASE */}
          <Reveal y={22} className="order-2 lg:order-1">
            <div
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              className="relative mx-auto w-full max-w-[38rem]"
            >
              {/* Layered Physical Book Pages (Desktop/sm+ only so mobile stays crisp) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 -bottom-2.5 top-3 -z-10 hidden rotate-[1.4deg] rounded-[1.8rem] border border-tertiary/25 bg-[#F8F3FF] shadow-md sm:block"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-5 -bottom-4.5 top-5 -z-20 hidden -rotate-[1.1deg] rounded-[1.8rem] border border-tertiary/20 bg-white/75 shadow-sm sm:block"
              />

              {/* FIXED-HEIGHT STORYBOOK FRAME (Tuned per breakpoint so zero slides clip on mobile!) */}
              <div className="flex h-[540px] sm:h-[455px] flex-col overflow-hidden rounded-[1.5rem] border border-white/90 bg-[#FFFDF9] shadow-[0_22px_55px_rgba(11,25,44,0.11)] ring-1 ring-tertiary/10 sm:rounded-[1.75rem] sm:shadow-[0_26px_65px_rgba(11,25,44,0.12)]">
                {/* Book Top Spine Header */}
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/65 bg-white/85 px-4 py-3 text-xs backdrop-blur-sm sm:px-5 sm:py-3.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-tertiary text-white shadow-2xs">
                      <BookOpen className="h-3.5 w-3.5" />
                    </span>
                    <span className="truncate font-bold tracking-tight text-foreground">
                      Spoon Reader
                    </span>
                    <span className="hidden text-muted-foreground/60 sm:inline">
                      ·
                    </span>
                    <span className="hidden truncate font-semibold text-tertiary sm:inline">
                      {CHAPTERS[chapterIdx].tag} · {CHAPTERS[chapterIdx].label}
                    </span>
                  </div>

                  <span className="shrink-0 rounded-full bg-tertiary/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-tertiary uppercase ring-1 ring-inset ring-tertiary/20">
                    6–8 Pages
                  </span>
                </div>

                {/* Animated Slide Content Area */}
                <div className="relative min-h-0 flex-1 overflow-hidden p-4 sm:p-6">
                  <AnimatePresence mode="wait">
                    {/* SLIDE 01: READ ALONG */}
                    {activeChapter === "read" && (
                      <motion.div
                        key="read"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="flex h-full flex-col justify-between gap-3.5 sm:gap-4"
                      >
                        <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-tertiary/20 bg-gradient-to-r from-tertiary/10 via-white to-primary/5 px-3.5 py-3 sm:px-4 sm:py-3.5">
                          <div className="min-w-0">
                            <span className="block text-[10px] font-bold tracking-wider text-tertiary uppercase">
                              Page 2 · Scene + Live SFX
                            </span>
                            <p className="mt-0.5 text-xs font-semibold text-foreground sm:text-sm">
                              Bespoke page art with synced ambient sound effects
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-white/90 bg-white px-2.5 py-1 text-[11px] font-bold text-foreground shadow-sm ring-1 ring-foreground/[0.06] sm:px-3 sm:text-xs">
                            🐱 Miaou!
                          </span>
                        </div>

                        <div className="space-y-2.5 sm:space-y-3">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
                            <span className="truncate">
                              Tap any word to translate
                            </span>
                            <button
                              type="button"
                              onClick={() => setIsPlaying((p) => !p)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-white px-2.5 py-0.5 text-[11px] font-semibold text-foreground shadow-2xs hover:bg-muted"
                            >
                              {isPlaying ? (
                                <Pause className="h-3 w-3 text-tertiary" />
                              ) : (
                                <Play className="h-3 w-3 text-tertiary" />
                              )}
                              <span>{isPlaying ? "Sync On" : "Paused"}</span>
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 font-serif text-lg font-bold leading-snug text-foreground sm:text-2xl">
                            {SAMPLE_WORDS.map((w, idx) => {
                              const isKaraoke = isPlaying && idx === karaokeIdx;
                              const isSelected = selectedWord.text === w.text;
                              return (
                                <button
                                  key={w.text + idx}
                                  type="button"
                                  onClick={() =>
                                    setSelectedWord({
                                      text: w.text,
                                      gloss: w.gloss,
                                    })
                                  }
                                  className={`rounded-xl px-2 py-1 transition-all sm:px-2.5 ${
                                    isSelected
                                      ? "bg-tertiary text-white shadow-xs"
                                      : isKaraoke
                                        ? "bg-tertiary/20 text-tertiary"
                                        : "bg-foreground/[0.04] hover:bg-foreground/[0.08]"
                                  }`}
                                >
                                  {w.text}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-between rounded-xl border border-tertiary/20 bg-white px-3.5 py-2 text-xs shadow-2xs sm:px-4 sm:py-2.5">
                            <div className="flex items-center gap-2 font-semibold text-foreground">
                              <span className="font-serif text-sm font-bold italic text-tertiary">
                                {selectedWord.text}
                              </span>
                              <span className="text-muted-foreground">→</span>
                              <span>{selectedWord.gloss}</span>
                            </div>
                            <span className="text-[10px] font-medium text-muted-foreground sm:text-[11px]">
                              Tap-to-define
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground sm:pt-3 sm:text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                            <Sparkles className="h-3.5 w-3.5 shrink-0 text-tertiary" />
                            <span>Check at every page turn</span>
                          </span>
                          <span className="shrink-0 font-medium">
                            No textbook walls
                          </span>
                        </div>
                      </motion.div>
                    )}

                    {/* SLIDE 02: LISTEN ALONG */}
                    {activeChapter === "listen" && (
                      <motion.div
                        key="listen"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="flex h-full flex-col justify-between gap-3 sm:gap-4"
                      >
                        <div className="rounded-2xl border border-border/75 bg-white p-3.5 shadow-2xs sm:p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-tertiary uppercase sm:text-[11px]">
                              <Headphones className="h-3.5 w-3.5" />
                              <span>Hands-Free Audiobook</span>
                            </span>

                            <div className="inline-flex rounded-full border border-border bg-muted/60 p-0.5 text-[11px] font-bold">
                              {(["0.75x", "1.0x"] as const).map((sp) => (
                                <button
                                  key={sp}
                                  type="button"
                                  onClick={() => setSpeed(sp)}
                                  className={`rounded-full px-2 py-0.5 transition sm:px-2.5 ${
                                    speed === sp
                                      ? "bg-white text-foreground shadow-2xs"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  {sp}
                                </button>
                              ))}
                            </div>
                          </div>

                          <p className="mt-2 text-xs font-medium leading-relaxed text-muted-foreground sm:mt-2.5 sm:text-sm">
                            Listen straight through like an interactive
                            audiobook, drop tricky lines to{" "}
                            <strong className="text-foreground">0.75x</strong>,
                            and internalize native rhythm before speaking.
                          </p>

                          <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-muted/45 px-3 py-2 sm:mt-3.5 sm:gap-3 sm:px-3.5 sm:py-2.5">
                            <button
                              type="button"
                              onClick={() => setIsPlaying((p) => !p)}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tertiary text-white shadow-xs"
                            >
                              {isPlaying ? (
                                <Pause className="h-3.5 w-3.5" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                            </button>

                            <div className="flex flex-1 items-center gap-1">
                              {[
                                12, 22, 16, 26, 20, 24, 14, 20, 24, 16, 20, 12,
                              ].map((h, idx) => (
                                <span
                                  key={idx}
                                  className={`flex-1 rounded-full transition-all duration-300 ${
                                    isPlaying && idx <= karaokeIdx + 3
                                      ? "bg-tertiary"
                                      : "bg-border"
                                  }`}
                                  style={{ height: `${h}px` }}
                                />
                              ))}
                            </div>

                            <span className="text-xs font-bold text-foreground">
                              {speed}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                          <div className="rounded-2xl border border-border/75 bg-white p-3 shadow-2xs sm:p-3.5">
                            <span className="text-[10px] font-bold tracking-wider text-primary uppercase">
                              Odd Pages
                            </span>
                            <h4 className="mt-0.5 text-xs font-bold text-foreground sm:mt-1 sm:text-sm">
                              Story Comprehension
                            </h4>
                            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground sm:mt-1 sm:text-xs">
                              Quick visual checks to confirm you understood the
                              scene.
                            </p>
                          </div>

                          <div className="rounded-2xl border border-border/75 bg-white p-3 shadow-2xs sm:p-3.5">
                            <span className="text-[10px] font-bold tracking-wider text-tertiary uppercase">
                              Even Pages
                            </span>
                            <h4 className="mt-0.5 text-xs font-bold text-foreground sm:mt-1 sm:text-sm">
                              Speak to Turn the Page
                            </h4>
                            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground sm:mt-1 sm:text-xs">
                              Say a key line aloud for instant pronunciation
                              scoring.
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* SLIDE 03: LEVELS & WEEKLY DROPS */}
                    {activeChapter === "levels" && (
                      <motion.div
                        key="levels"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="flex h-full flex-col justify-between gap-2.5 sm:gap-3"
                      >
                        <div className="space-y-2">
                          {LEVEL_TIERS.map((tier) => (
                            <div
                              key={tier.badge}
                              className="flex items-start justify-between gap-2.5 rounded-2xl border border-border/75 bg-white px-3 py-2 shadow-2xs sm:px-3.5 sm:py-2.5"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                  <span
                                    className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase sm:text-[10px] ${tier.accent}`}
                                  >
                                    {tier.badge}
                                  </span>
                                  <h4 className="truncate text-xs font-bold text-foreground sm:text-sm">
                                    {tier.title}
                                  </h4>
                                </div>
                                <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
                                  {tier.desc}
                                </p>
                              </div>
                              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-secondary" />
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="flex items-center gap-2 rounded-xl border border-secondary/30 bg-secondary/10 px-3 py-2 text-[11px] font-bold text-foreground sm:text-xs">
                            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-secondary sm:h-4 sm:w-4" />
                            <span>New Spoon Books Weekly</span>
                          </div>

                          <div className="flex items-center gap-2 rounded-xl border border-tertiary/30 bg-tertiary/10 px-3 py-2 text-[11px] font-bold text-foreground sm:text-xs">
                            <Wand2 className="h-3.5 w-3.5 shrink-0 text-tertiary sm:h-4 sm:w-4" />
                            <span>Custom Books (Coming Soon)</span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Bottom Auto-Advancing Chapter Progress Bar Spine */}
                <div className="grid shrink-0 grid-cols-3 gap-2 border-t border-border/65 bg-white/90 px-3 py-2.5 sm:px-4 sm:py-3">
                  {CHAPTERS.map((ch, idx) => {
                    const isActive = idx === chapterIdx;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setChapterIdx(idx)}
                        className="group flex flex-col gap-1.5 text-left focus:outline-none"
                      >
                        <div className="h-1 w-full overflow-hidden rounded-full bg-border/70">
                          {isActive ? (
                            <motion.div
                              key={`progress-${chapterIdx}-${isHovered ? "paused" : "run"}`}
                              className="h-full rounded-full bg-tertiary"
                              initial={{ width: "0%" }}
                              animate={{ width: "100%" }}
                              transition={{
                                duration:
                                  isHovered || reduceMotion
                                    ? 0
                                    : AUTO_SWITCH_MS / 1000,
                                ease: "linear",
                              }}
                            />
                          ) : (
                            <div
                              className={`h-full rounded-full transition-colors ${
                                idx < chapterIdx
                                  ? "w-full bg-tertiary/35"
                                  : "w-0"
                              }`}
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`truncate text-[10px] font-bold transition-colors sm:text-[11px] ${
                              isActive
                                ? "text-foreground"
                                : "text-muted-foreground group-hover:text-foreground"
                            }`}
                          >
                            {ch.label}
                          </span>
                          <span className="hidden text-[10px] font-semibold text-tertiary/80 sm:inline">
                            {ch.tag}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Reveal>

          {/* RIGHT: EDITORIAL COPY */}
          <Reveal
            delay={0.1}
            y={20}
            className="relative isolate order-1 flex items-center lg:order-2"
          >
            <BookOpen
              className="pointer-events-none absolute -right-4 top-0 -z-10 size-44 -rotate-[8deg] text-tertiary opacity-[0.06] md:top-1/2 md:size-[19rem] md:-translate-y-1/2"
              strokeWidth={1.15}
              aria-hidden="true"
            />

            <div className="relative z-10 w-full max-w-[28rem]">
              <span className="inline-flex items-center gap-[0.6rem] text-[0.75rem] font-[750] uppercase tracking-[0.1em] text-tertiary before:h-px before:w-7 before:bg-current before:content-['']">
                Spoon Books
              </span>

              <h2
                id="books-heading"
                className="mt-3 text-balance text-[clamp(1.95rem,3.6vw,3.35rem)] font-[750] leading-[1.04] tracking-[-0.04em] text-[#0B192C]"
              >
                Read along, listen along,{" "}
                <span className="text-tertiary">grow at your level.</span>
              </h2>

              <p className="mt-4 text-[15px] leading-[1.65] text-muted-foreground sm:text-[1.08rem]">
                Interactive 6-to-8 page illustrated books built for{" "}
                <strong className="font-semibold text-foreground">
                  Zero, Beginner, and Intermediate
                </strong>{" "}
                learners. Follow synced native audio word by word, tap anything
                to translate, and look forward to{" "}
                <strong className="font-semibold text-foreground">
                  new books every week
                </strong>{" "}
                — with{" "}
                <strong className="font-semibold text-tertiary">
                  custom books coming soon
                </strong>
                .
              </p>

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-foreground/80">
                <span className="inline-flex items-center gap-1.5">
                  <Headphones className="h-3.5 w-3.5 text-tertiary" />
                  Read &amp; Listen Along
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-tertiary" />
                  Zero · Beginner · Intermediate
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-tertiary" />
                  New Weekly · Custom Soon
                </span>
              </div>

              <Link
                href={ctaHref}
                className="mt-7 inline-flex h-[2.95rem] items-center gap-2 rounded-full bg-[#0B192C] px-7 text-sm font-[650] text-white shadow-sm transition-all duration-180 hover:-translate-y-px hover:opacity-90"
              >
                <span>Start Reading Spoon Books</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}