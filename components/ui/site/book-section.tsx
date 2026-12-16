// components/ui/book-section.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  Mic,
  Sparkles,
  Volume2,
  Zap,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";

type BookPreviewKey = "zero" | "story" | "edu";

const BOOK_PREVIEWS: Record<
  BookPreviewKey,
  {
    tabLabel: string;
    badge: string;
    series: string;
    title: string;
    levelLabel: string;
    accentBg: string;
    sentenceParts: Array<{ word: string; gloss?: string; isVerb?: boolean }>;
    translation: string;
    sfxEmoji: string;
    sfxLabel: string;
    checkpointType: "choice" | "speak";
    question: string;
    options?: Array<{ text: string; correct: boolean }>;
    speakPhrase?: string;
    phonetic?: string;
  }
> = {
  zero: {
    tabLabel: "Level Zero · Silly Dada",
    badge: "A0 ZERO • SLAPSTICK",
    series: "Silly Dada's World",
    title: "Le Chat Chapeau",
    levelLabel: "1 short sentence per page",
    accentBg: "from-emerald-500 via-teal-600 to-cyan-700",
    sentenceParts: [
      { word: "Le" },
      { word: "chat", gloss: "the cat (NOUN)" },
      { word: "est", gloss: "is (VERB)", isVerb: true },
      { word: "sur", gloss: "on" },
      { word: "ma" },
      { word: "tête", gloss: "head (NOUN)" },
      { word: "!" },
    ],
    translation: "The cat is on my head!",
    sfxEmoji: "🐱",
    sfxLabel: "Miaou !",
    checkpointType: "choice",
    question: "Where did Silly Dada put the cat?",
    options: [
      { text: "sur ma tête", correct: true },
      { text: "dans le sac", correct: false },
      { text: "sous la table", correct: false },
    ],
  },
  story: {
    tabLabel: "Comedy · Page 20",
    badge: "POSH COMEDY • AUDIO SYNC",
    series: "Page 20",
    title: "Trois Filles, Trois Cafés",
    levelLabel: "Karaoke word-by-word sync",
    accentBg: "from-violet-600 via-purple-600 to-fuchsia-700",
    sentenceParts: [
      { word: "Zoe" },
      { word: "veut", gloss: "wants (VERB)", isVerb: true },
      { word: "un" },
      { word: "croissant", gloss: "croissant (NOUN)" },
      { word: "mais" },
      { word: "Annalia" },
      { word: "prend", gloss: "takes (VERB)", isVerb: true },
      { word: "du" },
      { word: "thé.", gloss: "tea (NOUN)" },
    ],
    translation: "Zoe wants a croissant, but Annalia is having tea.",
    sfxEmoji: "☕",
    sfxLabel: "Clink!",
    checkpointType: "speak",
    question: "Say this phrase out loud to turn the page:",
    speakPhrase: "un croissant",
    phonetic: "uhn krwah-sahn",
  },
  edu: {
    tabLabel: "EDU Reader · Miles & Monica",
    badge: "EDU • VERB SHEET COMPANION",
    series: "Miles & Monica",
    title: "Un Matin à Paris (avoir)",
    levelLabel: "All 6 pronouns in 6 pages",
    accentBg: "from-sky-500 via-blue-600 to-indigo-700",
    sentenceParts: [
      { word: "Nous" },
      { word: "avons", gloss: "we have (VERB)", isVerb: true },
      { word: "nos" },
      { word: "billets", gloss: "tickets (NOUN)" },
      { word: "pour" },
      { word: "le" },
      { word: "train.", gloss: "train (NOUN)" },
    ],
    translation: "We have our tickets for the train.",
    sfxEmoji: "🚆",
    sfxLabel: "Tchou-tchou !",
    checkpointType: "choice",
    question: "Which form matches 'Nous' (we)?",
    options: [
      { text: "avons", correct: true },
      { text: "avez", correct: false },
      { text: "ont", correct: false },
    ],
  },
};

export function BookSection({
  ctaHref = "/#pricing",
}: {
  ctaHref?: string;
}) {
  const [activeKey, setActiveKey] = useState<BookPreviewKey>("edu");
  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    gloss: string;
  } | null>({ word: "avons", gloss: "we have (VERB)" });
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);

  const preview = BOOK_PREVIEWS[activeKey];

  const handleTabSwitch = (key: BookPreviewKey) => {
    setActiveKey(key);
    setPickedOpt(null);
    const firstGloss = BOOK_PREVIEWS[key].sentenceParts.find((p) => p.gloss);
    setSelectedWord(
      firstGloss?.gloss
        ? { word: firstGloss.word, gloss: firstGloss.gloss }
        : null,
    );
  };

  return (
    <section
      id="spoon-books"
      className="relative overflow-hidden bg-slate-50 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* LEFT 6 COLS: Interactive Micro-Book Reader Preview */}
          <Reveal y={24} className="order-2 lg:order-1 lg:col-span-6">
            <div className="overflow-hidden rounded-[2rem] border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white p-4 shadow-xl shadow-slate-200/60 sm:p-6">
              {/* Cast / Edition Switcher */}
              <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1">
                {(["zero", "story", "edu"] as const).map((key) => {
                  const isActive = activeKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleTabSwitch(key)}
                      className={`flex-1 rounded-xl px-3 py-2 text-xs font-black whitespace-nowrap transition ${
                        isActive
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {BOOK_PREVIEWS[key].tabLabel}
                    </button>
                  );
                })}
              </div>

              {/* Simulated Illustrated Book Page Stage */}
              <div
                className={`relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br p-5 text-white shadow-md sm:p-6 ${preview.accentBg}`}
              >
                <div className="pointer-events-none absolute -top-12 -right-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/30 px-3 py-1 text-[10px] font-black tracking-wider uppercase backdrop-blur-md">
                    <BookOpen className="h-3 w-3 text-amber-300" />
                    <span>{preview.badge}</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold backdrop-blur-md">
                    <span>{preview.sfxEmoji}</span>
                    <span>SFX: {preview.sfxLabel}</span>
                  </span>
                </div>

                <div className="relative z-10 mt-4">
                  <span className="text-[11px] font-bold tracking-wider text-white/75 uppercase">
                    {preview.series} • {preview.levelLabel}
                  </span>
                  <h3 className="mt-0.5 font-serif text-2xl font-black italic tracking-tight text-white">
                    {preview.title}
                  </h3>
                </div>

                {/* Interactive Karaoke Word-Tap Sentence */}
                <div className="relative z-10 mt-4 rounded-2xl border border-white/20 bg-slate-950/25 p-4 backdrop-blur-md">
                  <div className="mb-2 flex items-center justify-between text-[10px] font-bold tracking-wider text-white/70 uppercase">
                    <span>Tap any highlighted word for instant gloss</span>
                    <Volume2 className="h-3.5 w-3.5 text-sky-200" />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-lg font-black leading-snug sm:text-xl">
                    {preview.sentenceParts.map((part, idx) =>
                      part.gloss ? (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setSelectedWord({
                              word: part.word,
                              gloss: part.gloss!,
                            })
                          }
                          className={`rounded-lg px-2 py-0.5 transition ${
                            selectedWord?.word === part.word
                              ? "bg-amber-300 text-slate-950 shadow-xs"
                              : part.isVerb
                                ? "bg-white/20 text-amber-200 hover:bg-white/30"
                                : "bg-white/10 text-white hover:bg-white/20"
                          }`}
                        >
                          {part.word}
                        </button>
                      ) : (
                        <span key={idx}>{part.word}</span>
                      ),
                    )}
                  </div>

                  <p className="mt-2 text-xs font-medium italic text-white/80">
                    &ldquo;{preview.translation}&rdquo;
                  </p>

                  {selectedWord && (
                    <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-300/40 bg-slate-950/45 px-3 py-1.5 text-xs font-bold text-amber-200">
                      <span className="font-serif italic text-white">
                        {selectedWord.word}
                      </span>
                      <span className="text-white/40">→</span>
                      <span>{selectedWord.gloss}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive Checkpoint Preview Below Book Page */}
              <div className="mt-4 rounded-2xl border-2 border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider text-purple-700 uppercase">
                    <Sparkles className="h-3 w-3" />
                    {preview.checkpointType === "choice"
                      ? "Odd Page Checkpoint • Comprehension"
                      : "Even Page Checkpoint • Pronunciation"}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    Try clicking
                  </span>
                </div>

                <p className="mt-1.5 text-xs font-black text-slate-800 sm:text-sm">
                  {preview.question}
                </p>

                {preview.checkpointType === "choice" && preview.options ? (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {preview.options.map((opt) => {
                      const isPicked = pickedOpt === opt.text;
                      return (
                        <button
                          key={opt.text}
                          type="button"
                          onClick={() => setPickedOpt(opt.text)}
                          className={`rounded-xl border-2 border-b-4 px-2.5 py-2 text-xs font-black transition ${
                            isPicked
                              ? opt.correct
                                ? "border-emerald-700 bg-emerald-500 text-white"
                                : "border-rose-400 bg-rose-50 text-rose-700"
                              : "border-slate-200 bg-white text-slate-700 hover:border-purple-300"
                          }`}
                        >
                          {opt.text}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-purple-200 bg-white px-4 py-2.5">
                    <div>
                      <span className="font-serif text-base font-black italic text-purple-700">
                        &ldquo;{preview.speakPhrase}&rdquo;
                      </span>
                      <span className="ml-2 text-xs font-medium text-slate-400">
                        ({preview.phonetic})
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-xl border-b-2 border-purple-900 bg-gradient-to-b from-purple-500 to-indigo-600 px-3 py-1.5 text-xs font-black text-white">
                      <Mic className="h-3.5 w-3.5" />
                      <span>Speak</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </Reveal>

          {/* RIGHT 6 COLS: Marketing & Pedagogical Copy */}
          <Reveal y={20} delay={0.1} className="order-1 space-y-6 lg:order-2 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-4 py-1.5 text-xs font-black tracking-wider text-purple-700 uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Spoon Books • Read &amp; Listen Along</span>
            </span>

            <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
              Illustrated Micro-Books That{" "}
              <span className="bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
                Move, Sound, and Talk Back
              </span>
            </h2>

            <p className="text-base font-medium leading-relaxed text-slate-600 sm:text-lg">
              Forget boring walls of textbook text. Spoon Books put your new
              words and verbs inside vivid 6-to-8 page illustrated stories—with
              native word-by-word karaoke highlighting, live sound effects, and
              your Sprite buddy cheering you on at every page turn.
            </p>

            <div className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                  <Headphones className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  Word-by-Word Audio Sync
                </h3>
                <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500">
                  Every word lights up as native voices read aloud, paired with
                  live SFX cues and instant tap-to-translate definitions.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-blue-600">
                  <Zap className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  EDU Verb Companion Books
                </h3>
                <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500">
                  Dedicated 6-page EDU editions starring Miles &amp; Monica walk
                  through every pronoun form inside one connected mini-story.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                  <Mic className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  Built-In Page Checkpoints
                </h3>
                <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500">
                  Alternate between quick story comprehension puzzles and
                  pronunciation checks—syncing straight to your Word Matrix.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  Zero to Intermediate Cast
                </h3>
                <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500">
                  Start with A0 slapstick gags with Silly Dada and Page 20, then
                  graduate to neighborhood mysteries and hero stories.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-2.5 rounded-2xl border-b-4 border-purple-900 bg-gradient-to-b from-violet-500 to-purple-700 px-7 py-3.5 text-sm font-black text-white shadow-lg shadow-purple-500/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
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