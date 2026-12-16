// components/ui/book-section.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Headphones,
  Play,
  Pause,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";
import { Button } from "@/components/ui/button";

type BookSample = {
  id: string;
  num: string;
  character: string;
  levelBadge: string;
  series: string;
  title: string;
  pageLabel: string;
  avatarUrl: string;
  sceneCaption: string;
  sfxEmoji: string;
  sfxLabel: string;
  words: Array<{ text: string; gloss?: string }>;
  translation: string;
  storyQuestion: string;
  storyOptions: Array<{ text: string; isCorrect: boolean }>;
};

const BOOK_SAMPLES: BookSample[] = [
  {
    id: "silly-dada",
    num: "01",
    character: "Silly Dada",
    levelBadge: "A0 Zero",
    series: "Silly Dada's World",
    title: "Le Chat Chapeau",
    pageLabel: "Page 3 of 8",
    avatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1796234347/Screenshot_from_2026-12-02_12-58-36.png",
    sceneCaption: "Silly Dada wears a sleepy orange cat on his head like a hat.",
    sfxEmoji: "🐱",
    sfxLabel: "Miaou !",
    words: [
      { text: "Le" },
      { text: "chat", gloss: "the cat · noun" },
      { text: "est" },
      { text: "sur" },
      { text: "mon" },
      { text: "chapeau", gloss: "hat · noun" },
      { text: "!" },
    ],
    translation: "The cat is on my hat!",
    storyQuestion: "What did Silly Dada put on his head?",
    storyOptions: [
      { text: "Le chat", isCorrect: true },
      { text: "La chaussure", isCorrect: false },
      { text: "La banane", isCorrect: false },
    ],
  },
  {
    id: "the-peabodies",
    num: "02",
    character: "The Peabodies",
    levelBadge: "A1 Beginner",
    series: "Tales from Pod Town",
    title: "Le Gâteau de Bebe Pea",
    pageLabel: "Page 5 of 8",
    avatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1796248252/peabodies.jpg",
    sceneCaption: "Billy Pea and Anna Pea tiptoe into Grandpa Pea's kitchen.",
    sfxEmoji: "🎂",
    sfxLabel: "Boing!",
    words: [
      { text: "Billy" },
      { text: "Pea" },
      { text: "cache", gloss: "hides · verb" },
      { text: "le" },
      { text: "gâteau", gloss: "cake · noun" },
      { text: "derrière" },
      { text: "la" },
      { text: "porte.", gloss: "door · noun" },
    ],
    translation: "Billy Pea hides the cake behind the door.",
    storyQuestion: "Where is Billy Pea hiding the cake?",
    storyOptions: [
      { text: "Behind the door", isCorrect: true },
      { text: "Under the car", isCorrect: false },
      { text: "In the park", isCorrect: false },
    ],
  },
  {
    id: "page-20",
    num: "03",
    character: "Page 20",
    levelBadge: "A0 Posh Comedy",
    series: "Page 20",
    title: "Trois Filles, Un Café",
    pageLabel: "Page 2 of 8",
    avatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1796329485/Screenshot_from_2026-12-03_15-23-01.png",
    sceneCaption: "Zoe, Ja'Lisa, and Annalia debate what to order at the café.",
    sfxEmoji: "☕",
    sfxLabel: "Clink!",
    words: [
      { text: "Zoe" },
      { text: "veut" },
      { text: "un" },
      { text: "croissant,", gloss: "croissant · noun" },
      { text: "mais" },
      { text: "Ja'Lisa" },
      { text: "dit" },
      { text: "non !", gloss: "no! · interjection" },
    ],
    translation: "Zoe wants a croissant, but Ja'Lisa says no!",
    storyQuestion: "Do Zoe and Ja'Lisa agree on the order?",
    storyOptions: [
      { text: "No, they disagree", isCorrect: true },
      { text: "Yes, both want tea", isCorrect: false },
      { text: "They leave the café", isCorrect: false },
    ],
  },
  {
    id: "momentum-man",
    num: "04",
    character: "Momentum Man",
    levelBadge: "B1 Intermediate",
    series: "Momentum Universe",
    title: "Le Train Sans Freins",
    pageLabel: "Page 7 of 8",
    avatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1796233107/momentum-man.jpg",
    sceneCaption: "Momentum Man freezes a runaway skateboard mid-air.",
    sfxEmoji: "⚡",
    sfxLabel: "Whoosh!",
    words: [
      { text: "Il" },
      { text: "touche" },
      { text: "la" },
      { text: "planche", gloss: "board · noun" },
      { text: "et" },
      { text: "arrête", gloss: "stops · verb" },
      { text: "la" },
      { text: "chute", gloss: "fall · noun" },
      { text: "à" },
      { text: "temps.", gloss: "in time · phrase" },
    ],
    translation: "He touches the board and stops the fall in time.",
    storyQuestion: "How does Momentum Man save the day?",
    storyOptions: [
      { text: "He freezes the board's motion", isCorrect: true },
      { text: "He calls a taxi", isCorrect: false },
      { text: "He runs away", isCorrect: false },
    ],
  },
];

export function BookSection({
  ctaHref = "/signup",
}: {
  ctaHref?: string;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [karaokeIdx, setKaraokeIdx] = useState(0);
  const [selectedWord, setSelectedWord] = useState<{
    text: string;
    gloss: string;
  } | null>(null);
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  const book = BOOK_SAMPLES[activeIdx];

  // Subtle live karaoke word-highlight simulation
  useEffect(() => {
    if (!isPlaying || reduceMotion) return;
    const t = window.setInterval(() => {
      setKaraokeIdx((prev) => (prev + 1) % book.words.length);
    }, 650);
    return () => window.clearInterval(t);
  }, [isPlaying, reduceMotion, book.words.length]);

  const handleSelectBook = (idx: number) => {
    setActiveIdx(idx);
    setKaraokeIdx(0);
    setPickedOption(null);
    setSelectedWord(null);
  };

  return (
    <section
      id="books"
      aria-labelledby="books-heading"
      className="relative isolate overflow-clip py-16 sm:py-24 lg:py-28 transition-colors duration-700"
      style={{ backgroundColor: "#ecdcfd" }}
    >
      {/* Floating Ambient Vectors (Matches FeaturesSection) */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 overflow-visible"
        aria-hidden="true"
      >
        <motion.div
          className="absolute left-[10%] top-[18%] h-72 w-72 rounded-full bg-tertiary/20 mix-blend-multiply blur-[80px]"
          animate={
            reduceMotion
              ? undefined
              : { scale: [1, 1.12, 1], opacity: [0.35, 0.5, 0.35] }
          }
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute right-[8%] bottom-[12%] h-32 w-40 rounded-[2rem] border border-tertiary/30 bg-tertiary/15 backdrop-blur-xl"
          animate={
            reduceMotion
              ? undefined
              : { y: [0, -16, 0], rotate: [-2, 6, -2] }
          }
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="mx-auto w-full max-w-[72rem] px-4 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.22fr)_minmax(18rem,0.78fr)] lg:gap-[clamp(2.5rem,5.5vw,5rem)]">
          {/* LEFT: ACTUAL OPEN 2-PAGE ILLUSTRATED STORYBOOK SPREAD */}
          <Reveal y={18} className="order-2 lg:order-1">
            {/* Series / Cast Tab Bar (Matches FeaturesSection Tablist) */}
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-[1.15rem] border border-border/75 bg-background/70 p-1 shadow-[0_12px_32px_hsl(var(--foreground)/0.04)] backdrop-blur-xl sm:grid-cols-4">
              {BOOK_SAMPLES.map((item, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectBook(idx)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left transition-all ${
                      isActive
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                    }`}
                  >
                    <span className="text-[0.65rem] font-[750] tracking-[0.08em] text-tertiary">
                      {item.num}
                    </span>
                    <span className="truncate text-xs font-[680]">
                      {item.character}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Open Book Frame (Left Illustrated Page + Center Spine + Right Story Page) */}
            <div className="overflow-hidden rounded-[1.6rem] border border-border/80 bg-card shadow-[0_22px_50px_hsl(var(--foreground)/0.09)]">
              {/* Book Reader Top Chrome */}
              <div className="flex items-center justify-between border-b border-border/70 bg-background/60 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-tertiary/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-tertiary uppercase">
                    {book.levelBadge}
                  </span>
                  <span className="font-semibold text-foreground">
                    {book.title}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {book.pageLabel}
                </span>
              </div>

              {/* 2-Page Spread */}
              <div className="grid grid-cols-1 md:grid-cols-2">
                {/* LEFT PAGE: Full-Bleed Character Artwork & SFX */}
                <div className="relative min-h-[240px] overflow-hidden bg-slate-900 md:border-r md:border-border/60">
                  <img
                    key={book.avatarUrl}
                    src={book.avatarUrl}
                    alt={book.character}
                    className="h-full w-full object-cover object-top transition-transform duration-700 hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />

                  {/* Floating SFX Pill on Artwork */}
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/60 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                    <span>{book.sfxEmoji}</span>
                    <span>{book.sfxLabel}</span>
                  </div>

                  {/* Scene Caption */}
                  <div className="absolute inset-x-3 bottom-3 text-white">
                    <span className="block text-[10px] font-bold tracking-wider text-white/75 uppercase">
                      {book.series}
                    </span>
                    <p className="mt-0.5 text-xs font-medium leading-snug text-white/95">
                      {book.sceneCaption}
                    </p>
                  </div>
                </div>

                {/* RIGHT PAGE: Story Text + Karaoke Highlight + Story Check */}
                <div className="flex flex-col justify-between gap-4 bg-card p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setIsPlaying((p) => !p)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-[11px] font-semibold text-foreground transition hover:bg-muted"
                      >
                        {isPlaying ? (
                          <Pause className="h-3 w-3 text-tertiary" />
                        ) : (
                          <Play className="h-3 w-3 text-tertiary" />
                        )}
                        <span>{isPlaying ? "Audio Sync On" : "Paused"}</span>
                      </button>

                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <Volume2 className="h-3.5 w-3.5 text-tertiary" />
                        <span>Tap word</span>
                      </span>
                    </div>

                    {/* Story Sentence with Live Karaoke Word Highlighting */}
                    <div className="mt-4 flex flex-wrap items-center gap-1 text-lg font-bold leading-relaxed text-foreground sm:text-xl">
                      {book.words.map((w, idx) => {
                        const isKaraoke = isPlaying && idx === karaokeIdx;
                        const isSelected = selectedWord?.text === w.text;
                        return (
                          <button
                            key={`${w.text}-${idx}`}
                            type="button"
                            onClick={() => {
                              if (w.gloss) {
                                setSelectedWord({
                                  text: w.text,
                                  gloss: w.gloss,
                                });
                              }
                            }}
                            className={`rounded-lg px-1.5 py-0.5 transition-colors ${
                              isSelected
                                ? "bg-tertiary text-white"
                                : isKaraoke
                                  ? "bg-tertiary/20 text-tertiary"
                                  : w.gloss
                                    ? "underline decoration-tertiary/40 decoration-dotted underline-offset-4 hover:bg-muted"
                                    : ""
                            }`}
                          >
                            {w.text}
                          </button>
                        );
                      })}
                    </div>

                    <p className="mt-1.5 text-xs italic text-muted-foreground">
                      &ldquo;{book.translation}&rdquo;
                    </p>

                    {selectedWord && (
                      <div className="mt-2.5 inline-flex items-center gap-2 rounded-xl border border-tertiary/25 bg-tertiary/10 px-3 py-1 text-xs font-semibold text-foreground">
                        <span className="font-serif italic text-tertiary">
                          {selectedWord.text}
                        </span>
                        <span className="text-muted-foreground">→</span>
                        <span>{selectedWord.gloss}</span>
                      </div>
                    )}
                  </div>

                  {/* Quick Story Checkpoint */}
                  <div className="border-t border-border/70 pt-3.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-tertiary uppercase">
                      <Sparkles className="h-3 w-3" />
                      <span>Story Checkpoint</span>
                    </span>
                    <p className="mt-1 text-xs font-semibold text-foreground">
                      {book.storyQuestion}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {book.storyOptions.map((opt) => {
                        const isPicked = pickedOption === opt.text;
                        return (
                          <button
                            key={opt.text}
                            type="button"
                            onClick={() => setPickedOption(opt.text)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                              isPicked
                                ? opt.isCorrect
                                  ? "border-secondary bg-secondary text-white"
                                  : "border-destructive/40 bg-destructive/10 text-destructive"
                                : "border-border bg-background text-foreground hover:border-tertiary/50"
                            }`}
                          >
                            {opt.text}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* RIGHT: EDITORIAL COPY (Matches FeaturesSection Right Column 1-to-1) */}
          <Reveal
            delay={0.1}
            y={18}
            className="relative isolate order-1 flex items-center lg:order-2"
          >
            <BookOpen
              className="pointer-events-none absolute right-0 top-0 -z-10 size-40 -rotate-[7deg] text-tertiary opacity-[0.06] md:top-1/2 md:-right-6 md:size-[18rem] md:-translate-y-1/2"
              strokeWidth={1.15}
              aria-hidden="true"
            />

            <div className="relative z-10 w-full max-w-[28rem]">
              <span className="inline-flex items-center gap-[0.6rem] text-[0.75rem] font-[750] uppercase tracking-[0.1em] text-tertiary before:h-px before:w-7 before:bg-current before:content-['']">
                Spoon Books
              </span>

              <h2
                id="books-heading"
                className="mt-3 text-balance text-[clamp(1.75rem,3.3vw,3.15rem)] font-[750] leading-[1.05] tracking-[-0.04em] text-foreground"
              >
                Illustrated stories that{" "}
                <span className="text-foreground/55">read back to you.</span>
              </h2>

              <p className="mt-4 text-[0.98rem] leading-[1.65] text-muted-foreground sm:text-[1.05rem]">
                Every Spoon Book turns what you just learned into a lively
                6-to-8 page illustrated story—with word-by-word native audio
                highlighting, live sound effects, tap-to-translate definitions,
                and interactive page checkpoints.
              </p>

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-foreground/80">
                <span className="inline-flex items-center gap-1.5">
                  <Headphones className="h-3.5 w-3.5 text-tertiary" />
                  Karaoke Word Sync
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5 text-tertiary" />
                  Sound Effects &amp; Voices
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-tertiary" />
                  A0 Zero to Intermediate
                </span>
              </div>

              <Link href={ctaHref} className="mt-6 inline-block">
                <Button className="h-[2.85rem] gap-2 rounded-full border border-border bg-foreground px-6 font-[650] text-background shadow-none transition-all hover:-translate-y-px hover:bg-foreground hover:opacity-90">
                  <span>Explore Spoon Books</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}