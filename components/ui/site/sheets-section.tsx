// components/ui/sheets-section.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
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
import { Button } from "@/components/ui/button";

type SheetTab = "tables" | "drills" | "ai";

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
  ctaHref = "/signup",
}: {
  ctaHref?: string;
}) {
  const [tab, setTab] = useState<SheetTab>("tables");
  const [drillAnswer, setDrillAnswer] = useState("ai");
  const [aiPicked, setAiPicked] = useState<string>("avons");
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="sheets"
      aria-labelledby="sheets-heading"
      className="relative isolate overflow-clip bg-white py-16 sm:py-24 lg:py-28"
    >
      {/* Subtle Ambient Vectors */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 overflow-visible"
        aria-hidden="true"
      >
        <motion.div
          className="absolute right-[12%] top-[18%] h-72 w-72 rounded-full bg-secondary/15 blur-[85px]"
          animate={
            reduceMotion
              ? undefined
              : { scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }
          }
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="mx-auto w-full max-w-[72rem] px-4 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(18rem,0.82fr)_minmax(0,1.18fr)] lg:gap-[clamp(2.5rem,5.5vw,5rem)]">
          {/* LEFT: EDITORIAL COPY (Matches FeaturesSection Typography 1-to-1) */}
          <Reveal y={18} className="relative isolate flex items-center">
            <Scroll
              className="pointer-events-none absolute right-0 top-0 -z-10 size-40 -rotate-[7deg] text-secondary opacity-[0.06] md:top-1/2 md:-right-4 md:size-[18rem] md:-translate-y-1/2"
              strokeWidth={1.15}
              aria-hidden="true"
            />

            <div className="relative z-10 w-full max-w-[28rem]">
              <span className="inline-flex items-center gap-[0.6rem] text-[0.75rem] font-[750] uppercase tracking-[0.1em] text-secondary before:h-px before:w-7 before:bg-current before:content-['']">
                Spoon Sheets
              </span>

              <h2
                id="sheets-heading"
                className="mt-3 text-balance text-[clamp(1.75rem,3.3vw,3.15rem)] font-[750] leading-[1.05] tracking-[-0.04em] text-foreground"
              >
                Paper-first verb sheets{" "}
                <span className="text-foreground/55">
                  paired with live AI coaching.
                </span>
              </h2>

              <p className="mt-4 text-[0.98rem] leading-[1.65] text-muted-foreground sm:text-[1.05rem]">
                Each Spoon Sheet focuses on one core verb at a time—splitting{" "}
                <strong className="font-semibold text-primary">
                  Singulars
                </strong>{" "}
                and{" "}
                <strong className="font-semibold text-tertiary">Plurals</strong>{" "}
                across your milestone, then locking them in with a 1-on-1 AI
                Whiteboard review and handwritten paper photo verification.
              </p>

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-foreground/80">
                <span className="inline-flex items-center gap-1.5">
                  <Ear className="h-3.5 w-3.5 text-secondary" />
                  Sound &amp; Ear Tricks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mic className="h-3.5 w-3.5 text-secondary" />
                  AI Whiteboard Coach
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-secondary" />
                  Printable + Paper Snap
                </span>
              </div>

              <Link href={ctaHref} className="mt-6 inline-block">
                <Button className="h-[2.85rem] gap-2 rounded-full border border-border bg-foreground px-6 font-[650] text-background shadow-none transition-all hover:-translate-y-px hover:bg-foreground hover:opacity-90">
                  <span>Try Spoon Sheets</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Reveal>

          {/* RIGHT: CLEAN INTERACTIVE WORKSHEET STAGE */}
          <Reveal y={18} delay={0.1}>
            {/* Numbered Tablist (Matches FeaturesSection 01 / 02 / 03 Tablist) */}
            <div className="mb-3 grid grid-cols-3 gap-1 rounded-[1.15rem] border border-border/75 bg-muted/60 p-1 backdrop-blur-xl">
              {(
                [
                  { id: "tables", num: "01", label: "Tables & Ear Trick" },
                  { id: "drills", num: "02", label: "2-Line Drills" },
                  { id: "ai", num: "03", label: "AI & Paper Snap" },
                ] as const
              ).map((item) => {
                const isActive = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-left transition-all ${
                      isActive
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                    }`}
                  >
                    <span className="text-[0.65rem] font-[750] tracking-[0.08em] text-secondary">
                      {item.num}
                    </span>
                    <span className="truncate text-xs font-[680]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Clean Framed Worksheet Preview Card */}
            <div className="overflow-hidden rounded-[1.6rem] border border-border/80 bg-card shadow-[0_22px_50px_hsl(var(--foreground)/0.08)]">
              {/* Top Chrome */}
              <div className="flex items-center justify-between border-b border-border/70 bg-muted/35 px-5 py-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                    French · Présent
                  </span>
                  <span className="font-serif text-lg font-black italic text-foreground">
                    avoir
                  </span>
                  <span className="text-xs italic text-muted-foreground">
                    — &ldquo;to have&rdquo;
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-[10px] font-bold text-foreground/75">
                  <Printer className="h-3 w-3 text-secondary" />
                  <span>Print + Digital</span>
                </span>
              </div>

              {/* Body */}
              <div className="p-5">
                {tab === "tables" && (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-3.5">
                      <Ear className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <p className="text-xs font-medium leading-relaxed text-foreground/85">
                        <strong className="font-bold text-primary">
                          Ear Shortcut:
                        </strong>{" "}
                        Out loud, <strong>tu as</strong> and{" "}
                        <strong>il a</strong> sound 100% identical
                        (&ldquo;ah&rdquo;)—the final <strong>-s</strong> is
                        completely silent.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {/* Singulars (Primary Blue) */}
                      <div className="overflow-hidden rounded-2xl border border-border/80 bg-background">
                        <div className="flex items-center justify-between border-b border-border/60 bg-primary/5 px-3.5 py-2">
                          <span className="text-[10px] font-extrabold tracking-wider text-primary uppercase">
                            Part 1 · Singulier
                          </span>
                          <Volume2 className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <div className="divide-y divide-border/50">
                          {SINGULAR_ROWS.map((r) => (
                            <div
                              key={r.subject}
                              className="flex items-center justify-between px-3.5 py-2 text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-12 font-semibold text-muted-foreground">
                                  {r.subject}
                                </span>
                                <span className="font-bold text-primary">
                                  {r.form}
                                </span>
                              </div>
                              <span className="text-[11px] italic text-muted-foreground">
                                {r.gloss}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Plurals (Tertiary Purple) */}
                      <div className="overflow-hidden rounded-2xl border border-border/80 bg-background">
                        <div className="flex items-center justify-between border-b border-border/60 bg-tertiary/5 px-3.5 py-2">
                          <span className="text-[10px] font-extrabold tracking-wider text-tertiary uppercase">
                            Part 2 · Pluriel
                          </span>
                          <Volume2 className="h-3.5 w-3.5 text-tertiary" />
                        </div>
                        <div className="divide-y divide-border/50">
                          {PLURAL_ROWS.map((r) => (
                            <div
                              key={r.subject}
                              className="flex items-center justify-between px-3.5 py-2 text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-14 font-semibold text-muted-foreground">
                                  {r.subject}
                                </span>
                                <span className="font-bold text-tertiary">
                                  {r.form}
                                </span>
                              </div>
                              <span className="text-[11px] italic text-muted-foreground">
                                {r.gloss}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {tab === "drills" && (
                  <div className="space-y-3.5">
                    <div className="rounded-2xl border border-primary/25 bg-primary/5 p-5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold tracking-wider text-primary uppercase">
                          1 of 12 · Singulier
                        </span>
                        <span className="font-medium text-muted-foreground">
                          Subject + Verb isolated on Line 1
                        </span>
                      </div>

                      <div className="mt-3 text-2xl font-bold text-foreground">
                        <div className="flex items-center gap-2">
                          <span>J&apos;</span>
                          <input
                            type="text"
                            value={drillAnswer}
                            onChange={(e) => setDrillAnswer(e.target.value)}
                            className="w-24 rounded-xl border border-primary/40 bg-background px-3 py-1 text-center font-serif text-xl font-black italic text-primary focus:outline-none"
                          />
                        </div>
                        <div className="mt-1 text-foreground/90">
                          vingt ans et j&apos;ai faim.
                        </div>
                      </div>

                      <p className="mt-2 text-xs italic text-muted-foreground">
                        &ldquo;I am twenty years old and I am hungry.&rdquo;
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="flex items-center justify-between rounded-xl border border-secondary/30 bg-secondary/10 px-3.5 py-2.5 font-semibold text-foreground">
                        <span>1. J&apos; [ ai ] un sac à dos.</span>
                        <CheckCircle2 className="h-4 w-4 text-secondary" />
                      </div>
                      <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 font-semibold text-foreground">
                        <span>2. Tu [ as ] un vélo.</span>
                        <CheckCircle2 className="h-4 w-4 text-secondary" />
                      </div>
                    </div>
                  </div>
                )}

                {tab === "ai" && (
                  <div className="space-y-3.5">
                    <div className="rounded-2xl border border-border/80 bg-background p-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-tertiary uppercase">
                          <Sparkles className="h-3 w-3" />
                          <span>AI Whiteboard · Push-to-Talk</span>
                        </span>
                        <span className="rounded-full bg-secondary/15 px-2.5 py-0.5 text-[10px] font-bold text-secondary">
                          Word Matrix +1
                        </span>
                      </div>

                      <div className="mt-3 text-xl font-bold text-foreground">
                        <div>
                          Nous{" "}
                          <span className="inline-block rounded-xl border border-secondary/40 bg-secondary/10 px-3 py-0.5 font-serif italic text-secondary">
                            {aiPicked}
                          </span>
                        </div>
                        <div className="mt-0.5">beaucoup d&apos;amis.</div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                        <div className="flex gap-1.5">
                          {["avons", "avez"].map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setAiPicked(opt)}
                              className={`rounded-xl border px-3.5 py-1 text-xs font-semibold transition ${
                                aiPicked === opt
                                  ? "border-foreground bg-foreground text-background"
                                  : "border-border bg-card text-foreground hover:bg-muted"
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>

                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
                          <Mic className="h-3.5 w-3.5" />
                          <span>Pronunciation: 94%</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl border border-dashed border-secondary/45 bg-secondary/10 px-4 py-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-white">
                        <Camera className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-[10px] font-bold tracking-wider text-secondary uppercase">
                          Final Step · Paper-First
                        </span>
                        <span className="text-xs font-semibold text-foreground">
                          Write on paper &amp; snap a photo for instant AI
                          Vision verification
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}