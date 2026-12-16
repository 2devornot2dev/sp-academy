// components/ui/sheets-section.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Ear,
  Mic,
  Printer,
  Scroll,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";

type SheetPreviewTab = "tables" | "drills" | "ai";

const SINGULAR_ROWS = [
  { subject: "J'", form: "ai", gloss: "I have" },
  { subject: "Tu", form: "as", gloss: "you have" },
  { subject: "Il / Elle", form: "a", gloss: "he / she has" },
];

const PLURAL_ROWS = [
  { subject: "Nous", form: "avons", gloss: "we have" },
  { subject: "Vous", form: "avez", gloss: "you have" },
  { subject: "Ils / Elles", form: "ont", gloss: "they have" },
];

export function SheetsSection({
  ctaHref = "/#pricing",
}: {
  ctaHref?: string;
}) {
  const [tab, setTab] = useState<SheetPreviewTab>("tables");
  const [drillAnswer, setDrillAnswer] = useState("ai");
  const [aiPicked, setAiPicked] = useState<string | null>("avons");

  return (
    <section
      id="spoon-sheets"
      className="relative overflow-hidden bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* LEFT 6 COLS: Marketing & Pedagogical Copy */}
          <Reveal y={20} className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-black tracking-wider text-emerald-700 uppercase">
              <Scroll className="h-3.5 w-3.5" />
              <span>Spoon Sheets • Paper-First + AI Whiteboard</span>
            </span>

            <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
              Master Verbs{" "}
              <span className="bg-gradient-to-r from-emerald-500 to-teal-600 bg-clip-text text-transparent">
                Singulars First, Plurals Second, Paper Last
              </span>
            </h2>

            <p className="text-base font-medium leading-relaxed text-slate-600 sm:text-lg">
              Typing on a screen alone doesn&apos;t build lasting recall. Every
              Spoon Sheet isolates one core verb at a time—splitting{" "}
              <strong className="text-blue-600">Singulars</strong> and{" "}
              <strong className="text-purple-600">Plurals</strong> into calm,
              visual brain-defusers, followed by a 1-on-1 Push-to-Talk AI
              Whiteboard review and handwritten paper photo grading.
            </p>

            {/* 3-Step Loop Strip */}
            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3.5 rounded-2xl border border-sky-100 bg-sky-50/50 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-xs font-black text-white shadow-2xs">
                  01
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Learn the Pattern &amp; Ear Trick (Zero Overwhelm)
                  </h3>
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600">
                    See which endings sound identical out loud, hear native male
                    &amp; female pronunciation, and score your voice row by row.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-purple-100 bg-purple-50/50 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-600 text-xs font-black text-white shadow-2xs">
                  02
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    1-on-1 AI Whiteboard &amp; Push-to-Talk Coach
                  </h3>
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600">
                    Practice key sentences out loud with live subtitles and
                    English translations—automatically updating your personal
                    Word Matrix.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-xs font-black text-white shadow-2xs">
                  03
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Print, Write by Hand &amp; Snap a Photo to Complete
                  </h3>
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600">
                    Print any worksheet, fill it out with a real pen to lock in
                    motor memory, and snap a photo for instant AI Vision
                    verification.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-2.5 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-7 py-3.5 text-sm font-black text-white shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              >
                <span>Unlock Spoon Sheets</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>

          {/* RIGHT 6 COLS: Interactive 3-Tab Sheet Preview Card */}
          <Reveal y={24} delay={0.12} className="lg:col-span-6">
            <div className="overflow-hidden rounded-[2rem] border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-slate-50/90 p-4 shadow-xl shadow-slate-200/60 sm:p-6">
              {/* Top Mock Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    French · Présent
                  </span>
                  <span className="font-serif text-xl font-black italic text-slate-900">
                    avoir
                  </span>
                  <span className="text-xs font-medium italic text-slate-400">
                    — &ldquo;to have&rdquo;
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800">
                  <Printer className="h-3 w-3" />
                  <span>Print + Digital</span>
                </span>
              </div>

              {/* 3-Tab Switcher */}
              <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1">
                {(
                  [
                    { id: "tables", label: "1. Tables & Ear Trick" },
                    { id: "drills", label: "2. Focused Drills" },
                    { id: "ai", label: "3. AI & Paper Snap" },
                  ] as const
                ).map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`rounded-xl px-2.5 py-2 text-[11px] font-black transition sm:text-xs ${
                        active
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: SINGULARS (BLUE) & PLURALS (PURPLE) + EAR TRICK */}
              {tab === "tables" && (
                <div className="mt-4 space-y-3.5">
                  <div className="rounded-2xl border border-sky-200/80 bg-white p-4">
                    <div className="flex items-center gap-1.5 text-[10px] font-black tracking-wider text-blue-600 uppercase">
                      <Ear className="h-3.5 w-3.5" />
                      <span>1-Second Ear Shortcut</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-700">
                      Out loud,{" "}
                      <strong className="text-blue-600">tu as</strong> and{" "}
                      <strong className="text-blue-600">il a</strong> sound 100%
                      identical (&ldquo;ah&rdquo;)—the final{" "}
                      <strong>-s</strong> is silent!
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {/* Blue Singulars */}
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <div className="flex items-center justify-between border-b border-slate-100 bg-sky-50/70 px-3.5 py-2">
                        <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-black text-white uppercase">
                          Singulier
                        </span>
                        <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                      </div>
                      <div className="divide-y divide-slate-100">
                        {SINGULAR_ROWS.map((r) => (
                          <div
                            key={r.subject}
                            className="flex items-center justify-between px-3.5 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-12 font-bold text-slate-500">
                                {r.subject}
                              </span>
                              <span className="font-black text-blue-600">
                                {r.form}
                              </span>
                            </div>
                            <span className="text-[11px] italic text-slate-400">
                              {r.gloss}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Purple Plurals */}
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <div className="flex items-center justify-between border-b border-slate-100 bg-purple-50/70 px-3.5 py-2">
                        <span className="rounded-md bg-purple-600 px-2 py-0.5 text-[10px] font-black text-white uppercase">
                          Pluriel
                        </span>
                        <Volume2 className="h-3.5 w-3.5 text-purple-600" />
                      </div>
                      <div className="divide-y divide-slate-100">
                        {PLURAL_ROWS.map((r) => (
                          <div
                            key={r.subject}
                            className="flex items-center justify-between px-3.5 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-14 font-bold text-slate-500">
                                {r.subject}
                              </span>
                              <span className="font-black text-purple-600">
                                {r.form}
                              </span>
                            </div>
                            <span className="text-[11px] italic text-slate-400">
                              {r.gloss}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: 2-LINE FOCUSED DRILL SPOTLIGHT */}
              {tab === "drills" && (
                <div className="mt-4 space-y-3.5">
                  <div className="rounded-2xl border-2 border-sky-200 bg-white p-5 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-black text-blue-700 uppercase">
                        1 of 12 • Section 1 — Singulier
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">
                        Subject + Verb isolated on Line 1
                      </span>
                    </div>

                    <div className="mt-4 text-2xl font-black text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>J&apos;</span>
                        <input
                          type="text"
                          value={drillAnswer}
                          onChange={(e) => setDrillAnswer(e.target.value)}
                          className="w-24 rounded-xl border-2 border-sky-400 bg-sky-50/40 px-3 py-1 text-center font-serif text-xl font-black italic text-blue-700 focus:outline-none"
                        />
                      </div>
                      <div className="mt-1 text-slate-800">
                        vingt ans et j&apos;ai faim.
                      </div>
                    </div>

                    <p className="mt-2 text-xs font-medium italic text-slate-400">
                      &ldquo;I am twenty years old and I am hungry.&rdquo;
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 font-bold text-emerald-900">
                      <span>1. J&apos; [ ai ] un sac à dos.</span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-700">
                      <span>2. Tu [ as ] un nouveau vélo.</span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: AI WHITEBOARD + HANDWRITTEN PAPER SNAP */}
              {tab === "ai" && (
                <div className="mt-4 space-y-3.5">
                  <div className="rounded-2xl border-2 border-purple-200 bg-white p-4 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-purple-600 uppercase">
                        <Sparkles className="h-3 w-3" />
                        AI Whiteboard + Push-to-Talk Coach
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                        Word Matrix +1
                      </span>
                    </div>

                    <div className="mt-3 text-xl font-black text-slate-900">
                      <div>
                        Nous{" "}
                        <span className="inline-block rounded-xl border-2 border-emerald-400 bg-emerald-50 px-3 py-0.5 font-serif italic text-emerald-700">
                          {aiPicked || "?"}
                        </span>
                      </div>
                      <div className="mt-0.5">beaucoup d&apos;amis.</div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <div className="flex gap-2">
                        {["avons", "avez"].map((opt, i) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAiPicked(opt)}
                            className={`rounded-xl border-b-2 px-4 py-1.5 text-xs font-black text-white ${
                              i === 0
                                ? "border-blue-800 bg-blue-600"
                                : "border-purple-800 bg-purple-600"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>

                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-black text-blue-700">
                        <Mic className="h-3.5 w-3.5" />
                        <span>Push-to-Talk Graded: 94%</span>
                      </span>
                    </div>
                  </div>

                  {/* Paper Upload Handoff Banner */}
                  <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/70 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                        <Camera className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="block text-[10px] font-black tracking-wider text-emerald-800 uppercase">
                          Paper-First Verification
                        </span>
                        <span className="text-xs font-black text-slate-900">
                          Write on paper &amp; snap a photo for instant Vision
                          grading
                        </span>
                      </div>
                    </div>
                    <BookOpen className="h-4 w-4 shrink-0 text-emerald-700" />
                  </div>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}