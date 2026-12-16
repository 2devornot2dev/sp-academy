// components/ui/sheets-section.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Camera,
  Check,
  Ear,
  Mic,
  PenTool,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";

type DemoVerbId = "avoir" | "etre";

interface DemoSheetVerb {
  id: DemoVerbId;
  verb: string;
  meaning: string;
  earTrickMain: string;
  earTrickNote: string;
  accentText: string;
  underlineColor: string;
  iconBgClass: string;
  scorePillClass: string;
  rows: Array<{ sub: string; form: string; en: string }>;
  drillNum: number;
  drillBefore: string;
  drillAnswer: string;
  drillAfter: string;
  drillTranslation: string;
  audioPhrase: string;
  audioScore: string;
  aiTip: string;
}

const DEMO_SHEETS: Record<DemoVerbId, DemoSheetVerb> = {
  avoir: {
    id: "avoir",
    verb: "avoir",
    meaning: "to have · Présent",
    earTrickMain: "tu as = il a",
    earTrickNote: "· silent -s",
    accentText: "text-primary",
    underlineColor: "border-primary",
    iconBgClass: "bg-primary",
    scorePillClass: "bg-primary/15 text-primary ring-primary/25",
    rows: [
      { sub: "J'", form: "ai", en: "I have" },
      { sub: "Tu", form: "as", en: "you have" },
      { sub: "Il / Elle", form: "a", en: "he / she has" },
      { sub: "Nous", form: "avons", en: "we have" },
    ],
    drillNum: 1,
    drillBefore: "J'",
    drillAnswer: "ai",
    drillAfter: "vingt ans et j'ai faim.",
    drillTranslation: "I am twenty years old and I am hungry.",
    audioPhrase: "Nous avons",
    audioScore: "96%",
    aiTip: "With Nous, always end in -ons!",
  },
  etre: {
    id: "etre",
    verb: "être",
    meaning: "to be · Présent",
    earTrickMain: "tu es = il est",
    earTrickNote: '· sounds like "eh"',
    accentText: "text-tertiary",
    underlineColor: "border-tertiary",
    iconBgClass: "bg-tertiary",
    scorePillClass: "bg-tertiary/15 text-tertiary ring-tertiary/25",
    rows: [
      { sub: "Je", form: "suis", en: "I am" },
      { sub: "Tu", form: "es", en: "you are" },
      { sub: "Il / Elle", form: "est", en: "he / she is" },
      { sub: "Vous", form: "êtes", en: "you are" },
    ],
    drillNum: 2,
    drillBefore: "Vous",
    drillAnswer: "êtes",
    drillAfter: "prêts pour le voyage ?",
    drillTranslation: "Are you ready for the trip?",
    audioPhrase: "Je suis",
    audioScore: "98%",
    aiTip: "Keep the final 's' in Je suis silent!",
  },
};

const VERB_ORDER: DemoVerbId[] = ["avoir", "etre"];
const AUTO_SWITCH_MS = 5500;

export function SheetsSection({
  ctaHref = "/signup",
}: {
  ctaHref?: string;
}) {
  const [activeVerb, setActiveVerb] = useState<DemoVerbId>("avoir");
  const [isHovered, setIsHovered] = useState(false);
  const [pulseStep, setPulseStep] = useState(0);
  const reduceMotion = useReducedMotion();

  const current = DEMO_SHEETS[activeVerb];

  useEffect(() => {
    if (isHovered || reduceMotion) return;
    const timer = window.setInterval(() => {
      setActiveVerb((prev) => (prev === "avoir" ? "etre" : "avoir"));
    }, AUTO_SWITCH_MS);
    return () => window.clearInterval(timer);
  }, [isHovered, reduceMotion, activeVerb]);

  useEffect(() => {
    if (reduceMotion) return;
    const t = window.setInterval(() => {
      setPulseStep((prev) => (prev + 1) % 3);
    }, 3200);
    return () => window.clearInterval(t);
  }, [reduceMotion]);

  return (
    <section
      id="sheets"
      aria-labelledby="sheets-heading"
      className="relative isolate overflow-clip bg-background py-20 sm:py-28 lg:flex lg:min-h-[95svh] lg:items-center lg:py-20"
    >
      {/* Brand-Token Soft Ambient Gradient Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(circle_at_12%_25%,hsl(var(--secondary)/0.14),transparent_36rem),radial-gradient(circle_at_85%_20%,hsl(var(--primary)/0.12),transparent_34rem),radial-gradient(circle_at_75%_85%,hsl(var(--accent)/0.14),transparent_32rem)]"
      />

      {/* Minimal Vector Art using Brand Tokens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <svg
          className="absolute right-[4%] top-[8%] h-32 w-32 text-secondary/20 sm:h-40 sm:w-40"
          viewBox="0 0 160 160"
          fill="none"
        >
          <circle
            cx="80"
            cy="80"
            r="68"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6 8"
          />
          <circle
            cx="80"
            cy="80"
            r="44"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>

        <svg
          className="absolute left-[5%] bottom-[10%] h-24 w-44 text-primary/20 sm:h-28 sm:w-52"
          viewBox="0 0 220 90"
          fill="none"
        >
          <path
            d="M8 68 C 52 18, 108 18, 152 58 S 196 74, 212 34"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="5 7"
          />
        </svg>
      </div>

      <div className="mx-auto w-full max-w-[72rem] px-4 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-10 sm:gap-14 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
          {/* LEFT: CLEAN MAIN TEXT + LIL SUB TEXT + CTA */}
          <Reveal y={20} className="max-w-[29rem]">
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-secondary uppercase before:h-px before:w-7 before:bg-current before:content-['']">
              Spoon Sheets
            </span>

            <h2
              id="sheets-heading"
              className="mt-4 text-balance text-[clamp(2.1rem,4.2vw,3.75rem)] font-[800] leading-[1.04] tracking-[-0.045em] text-[#0B192C]"
            >
              Tapping fades.{" "}
              <span className="relative isolate inline-block text-secondary">
                Writing sticks.
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-2.5 left-0 -z-10 w-full text-accent"
                  viewBox="0 0 260 16"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  <motion.path
                    d="M4 11 C 70 3, 185 3, 256 10"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                    initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7, delay: 0.25, ease: "easeOut" }}
                  />
                </svg>
              </span>
            </h2>

            <p className="mt-5 text-[15px] leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg">
              Printable paper verb sheets paired with native audio, 1-on-1 AI
              voice coaching, and instant handwritten photo checks.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4 sm:mt-8">
              <Link
                href={ctaHref}
                className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#0B192C] px-7 text-sm font-bold text-white shadow-[0_12px_28px_rgba(11,25,44,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:opacity-95"
              >
                <span>Try Spoon Sheets</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <PenTool className="h-3.5 w-3.5 text-secondary" />
                Print or write in any notebook
              </span>
            </div>
          </Reveal>

          {/* RIGHT: VISUAL SHOWCASE DIV (Stacks cleanly on mobile, floats cleanly on sm+) */}
          <Reveal delay={0.12} y={24}>
            <div
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              className="relative mx-auto w-full max-w-[34rem] sm:px-4 sm:pt-10 sm:pb-6"
            >
              {/* PREMIUM FROSTED SPRING VERB SWITCH: Static centered on mobile, floating top-left on sm+ */}
              <div className="mb-3.5 flex justify-center sm:mb-0 sm:block">
                <div className="inline-flex items-center gap-1 rounded-full border border-white/90 bg-white/85 p-1 shadow-[0_10px_28px_-8px_rgba(11,25,44,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-foreground/[0.06] backdrop-blur-xl sm:absolute sm:-top-1 sm:left-6 sm:z-30">
                  {VERB_ORDER.map((id) => {
                    const item = DEMO_SHEETS[id];
                    const isActive = activeVerb === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveVerb(id)}
                        className={`relative flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-colors focus:outline-none ${
                          isActive
                            ? "text-white"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="sheets-verb-switch-pill"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                            className={`absolute inset-0 rounded-full shadow-sm ${
                              id === "avoir" ? "bg-primary" : "bg-tertiary"
                            }`}
                          />
                        )}
                        <span className="relative z-10 font-serif text-sm font-black italic tracking-tight">
                          {item.verb}
                        </span>
                        <span
                          className={`relative z-10 text-[10px] font-semibold ${
                            isActive ? "text-white/85" : "text-muted-foreground"
                          }`}
                        >
                          {id === "avoir" ? "to have" : "to be"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Under-Sheet Depth (Desktop/sm+ only so mobile stays crisp & flush) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-7 top-13 bottom-3 hidden -rotate-[2.5deg] rounded-[1.75rem] bg-white/65 shadow-lg backdrop-blur-sm sm:block"
              />

              {/* MAIN PHYSICAL LINED PAPER SHEET */}
              <div
                className="relative overflow-hidden rounded-[1.5rem] border border-white/95 bg-white px-5 py-5 shadow-[0_22px_55px_rgba(11,25,44,0.10)] sm:rounded-[1.75rem] sm:px-9 sm:py-8 sm:shadow-[0_28px_70px_rgba(11,25,44,0.12)]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(to bottom, transparent 0px, transparent 35px, rgba(148,163,184,0.12) 35px, rgba(148,163,184,0.12) 36px)",
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3.5 w-px bg-accent/40 sm:left-6"
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 8, filter: "blur(3px)" }
                    }
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -8, filter: "blur(3px)" }
                    }
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Header: stacks cleanly on narrow mobile, side-by-side on sm+ */}
                    <div className="relative flex flex-col items-start gap-2 pl-2.5 sm:flex-row sm:items-center sm:justify-between sm:pl-3">
                      <div className="flex items-baseline gap-2">
                        <span className="font-serif text-2xl font-black italic tracking-tight text-[#0B192C] sm:text-3xl">
                          {current.verb}
                        </span>
                        <span className="text-xs font-medium italic text-muted-foreground">
                          {current.meaning}
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-2.5 py-1 text-[11px] font-semibold tracking-tight text-foreground shadow-2xs transition-all duration-300 sm:px-3 ${
                          pulseStep === 0 ? "border-accent/70 shadow-sm" : ""
                        }`}
                      >
                        <Ear className="h-3 w-3 shrink-0 text-accent" />
                        <span>
                          {current.earTrickMain}{" "}
                          <span className="font-normal text-muted-foreground">
                            {current.earTrickNote}
                          </span>
                        </span>
                      </span>
                    </div>

                    {/* Verb Rows */}
                    <div className="relative mt-4 space-y-2 pl-2.5 sm:mt-6 sm:space-y-2.5 sm:pl-3">
                      {current.rows.map((row, idx) => {
                        const activeRow = pulseStep === 0 && idx === 3;
                        return (
                          <div
                            key={row.sub}
                            className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 transition-all duration-300 sm:px-3 ${
                              activeRow ? "bg-secondary/10" : ""
                            }`}
                          >
                            <div className="flex items-baseline gap-2.5 sm:gap-3">
                              <span className="w-14 text-xs font-semibold text-muted-foreground sm:w-16">
                                {row.sub}
                              </span>
                              <span className="text-base font-extrabold text-[#0B192C] sm:text-lg">
                                {row.form}
                              </span>
                            </div>
                            <span className="text-xs italic text-muted-foreground">
                              {row.en}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="my-4 ml-2.5 border-t border-dashed border-border sm:my-5 sm:ml-3" />

                    {/* Handwritten Fill-in-the-Blank Exercise Line */}
                    <div
                      className={`relative ml-2.5 rounded-2xl px-3 py-2.5 transition-all duration-300 sm:ml-3 sm:px-3.5 sm:py-3 ${
                        pulseStep === 1
                          ? "bg-primary/[0.06] ring-1 ring-primary/30"
                          : "bg-muted/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-bold leading-snug text-[#0B192C] sm:text-lg">
                          <span className="mr-1.5 text-xs font-semibold text-muted-foreground">
                            {current.drillNum}.
                          </span>
                          {current.drillBefore}
                          <span
                            className={`mx-1.5 inline-block border-b-2 px-2.5 font-serif text-lg font-black italic sm:px-3 sm:text-xl ${current.underlineColor} ${current.accentText}`}
                          >
                            {current.drillAnswer}
                          </span>
                          {current.drillAfter}
                        </div>

                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-white shadow-xs">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      </div>
                      <p className="mt-1 pl-4 text-[11px] italic text-muted-foreground sm:text-xs">
                        &ldquo;{current.drillTranslation}&rdquo;
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* FLOATING OVERLAYS: Neat vertical stack below sheet on mobile (< sm), floating overlays on sm+ */}
              <div className="mt-3 flex flex-col gap-2.5 sm:mt-0 sm:block">
                {/* BADGE 1: Synced Audio & Score Card */}
                <motion.div
                  animate={
                    reduceMotion
                      ? undefined
                      : {
                          y: pulseStep === 0 ? -3 : 0,
                          scale: pulseStep === 0 ? 1.015 : 1,
                        }
                  }
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/90 px-3.5 py-2.5 shadow-[0_14px_34px_-10px_rgba(11,25,44,0.14)] ring-1 ring-foreground/[0.06] backdrop-blur-xl sm:absolute sm:top-1 sm:-right-4 sm:z-20 sm:w-auto sm:justify-start"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-xs transition-colors duration-300 ${current.iconBgClass}`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </span>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={current.audioPhrase}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2 }}
                        className="leading-tight"
                      >
                        <span className="block text-xs font-extrabold tracking-tight text-[#0B192C]">
                          &ldquo;{current.audioPhrase}&rdquo;
                        </span>
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                          <Mic className="h-2.5 w-2.5 text-secondary" />
                          Native flow
                        </span>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <span
                    className={`rounded-lg px-2 py-1 text-[11px] font-extrabold tabular-nums ring-1 ring-inset ${current.scorePillClass}`}
                  >
                    {current.audioScore}
                  </span>
                </motion.div>

                {/* BADGE 2: Synced Dark-Glass AI Coach + Photo Snap Card */}
                <motion.div
                  animate={
                    reduceMotion
                      ? undefined
                      : {
                          y: pulseStep === 2 ? -3 : 0,
                          scale: pulseStep === 2 ? 1.015 : 1,
                        }
                  }
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="relative z-20 flex w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0B192C]/95 px-4 py-3 text-white shadow-[0_20px_45px_-12px_rgba(11,25,44,0.4)] ring-1 ring-black/20 backdrop-blur-xl sm:-mt-5 sm:-ml-5 sm:w-fit sm:max-w-full sm:gap-4 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-white shadow-sm sm:h-9 sm:w-9">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={current.aiTip}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2 }}
                        className="min-w-0 leading-snug"
                      >
                        <span className="block text-[10px] font-bold tracking-[0.12em] text-primary uppercase">
                          AI Coach · Live Tip
                        </span>
                        <p className="truncate text-xs font-semibold text-white/95 sm:text-[0.82rem]">
                          &ldquo;{current.aiTip}&rdquo;
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-secondary/35 bg-secondary/20 px-2.5 py-1.5 text-[10px] font-bold text-white sm:gap-1.5 sm:px-3 sm:text-[11px]">
                    <Camera className="h-3 w-3 text-secondary sm:h-3.5 sm:w-3.5" />
                    <span className="hidden min-[400px]:inline">
                      Photo Verified
                    </span>
                    <span className="min-[400px]:hidden">Snapped ✓</span>
                  </span>
                </motion.div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}