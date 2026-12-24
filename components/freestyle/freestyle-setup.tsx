// components/freestyle/freestyle-setup.tsx
"use client";

import { Fragment, useState } from "react";
import {
  Settings2,
  Play,
  Sparkles,
  BarChart3,
  Check,
  ArrowLeft,
  ArrowRight,
  MessageSquarePlus,
  Loader2,
  Timer,
  MessagesSquare,
  ShieldCheck,
  Compass,
  History,
  BookOpen,
} from "lucide-react";
import { getTutorAvatarByMood } from "@/lib/freestyle/tutors";
import Link from "next/link";
import type { LastReadBookInfo } from "./freestyle-wrapper";

const MODES = [
  {
    id: "FOCUSED",
    label: "Spoon Focus",
    tagline: "Practice phrases from your current Spoons",
    preview:
      "Roleplay built directly around the core phrases and themes from your active Milestone Spoons!",
    icon: "🥄",
    active3D:
      "border-blue-700 bg-gradient-to-b from-sky-50/90 to-white ring-2 ring-sky-400/40 dark:border-sky-500 dark:from-sky-950/50 dark:to-zinc-900 dark:ring-sky-500/30",
    icon3D:
      "border-b-[3px] border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white",
  },
  {
    id: "BOOK",
    label: "Book Talk",
    tagline: "Chat about the last story you read",
    preview:
      "Your AI tutor knows every page of your last read book and will ask fun questions about the characters and story!",
    icon: "📖",
    active3D:
      "border-purple-700 bg-gradient-to-b from-purple-50/90 to-white ring-2 ring-purple-400/40 dark:border-purple-500 dark:from-purple-950/50 dark:to-zinc-900 dark:ring-purple-500/30",
    icon3D:
      "border-b-[3px] border-purple-900 bg-gradient-to-b from-violet-500 to-purple-700 text-white",
  },
  {
    id: "SPECIFIC",
    label: "Custom Topic",
    tagline: "Surprise Me or any custom scenario",
    preview:
      "Pick 'Surprise Me' for a spontaneous scenario, or type any real-world topic below.",
    icon: "🎯",
    active3D:
      "border-orange-700 bg-gradient-to-b from-amber-50/90 to-white ring-2 ring-amber-400/40 dark:border-amber-500 dark:from-amber-950/50 dark:to-zinc-900 dark:ring-amber-500/30",
    icon3D:
      "border-b-[3px] border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950",
  },
  {
    id: "ARGUMENTATIVE",
    label: "Friendly Debate",
    tagline: "Defend your opinion & practice persuading",
    preview:
      "Take a stance on a fun everyday topic and persuade your AI partner.",
    icon: "⚖️",
    active3D:
      "border-emerald-700 bg-gradient-to-b from-emerald-50/90 to-white ring-2 ring-emerald-400/40 dark:border-emerald-500 dark:from-emerald-950/50 dark:to-zinc-900 dark:ring-emerald-500/30",
    icon3D:
      "border-b-[3px] border-emerald-700 bg-gradient-to-b from-teal-400 to-emerald-600 text-white",
  },
];

const LEVELS = [
  {
    id: "ZERO",
    label: "Zero",
    badge: "A0 Starter",
    desc: "Ultra-short phrases & patient hints",
    preview:
      "Ultra-short 2–4 word survival phrases, slower pacing, and gentle guidance for Day-1 starters.",
    activeClass:
      "border-blue-700 bg-gradient-to-b from-sky-50 to-white text-sky-950 ring-2 ring-sky-400/40 dark:border-sky-500 dark:from-sky-950/50 dark:to-zinc-900 dark:text-sky-100 dark:ring-sky-500/30",
    badgeClass:
      "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white",
  },
  {
    id: "EASY",
    label: "Easy",
    badge: "A1–A2",
    desc: "Simple vocabulary, slow & clear pace",
    preview:
      "Short, clear everyday sentences with familiar vocabulary and helpful reply lifelines.",
    activeClass:
      "border-emerald-700 bg-gradient-to-b from-emerald-50 to-white text-emerald-950 ring-2 ring-emerald-400/40 dark:border-emerald-500 dark:from-emerald-950/50 dark:to-zinc-900 dark:text-emerald-100 dark:ring-emerald-500/30",
    badgeClass:
      "border-b-2 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white",
  },
  {
    id: "MEDIUM",
    label: "Medium",
    badge: "B1–B2",
    desc: "Natural cadence & everyday idioms",
    preview:
      "Natural conversational speed mixing past/future tenses, idioms, and follow-up questions.",
    activeClass:
      "border-orange-700 bg-gradient-to-b from-amber-50 to-white text-amber-950 ring-2 ring-amber-400/40 dark:border-amber-500 dark:from-amber-950/50 dark:to-zinc-900 dark:text-amber-100 dark:ring-amber-500/30",
    badgeClass:
      "border-b-2 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950",
  },
  {
    id: "FLUENT",
    label: "Fluent",
    badge: "C1+",
    desc: "Native speed & complex topics",
    preview:
      "Full native speed, rich expressions, and spontaneous back-and-forth depth.",
    activeClass:
      "border-purple-800 bg-gradient-to-b from-purple-50 to-white text-purple-950 ring-2 ring-purple-400/40 dark:border-purple-500 dark:from-purple-950/50 dark:to-zinc-900 dark:text-purple-100 dark:ring-purple-500/30",
    badgeClass:
      "border-b-2 border-purple-950 bg-gradient-to-b from-violet-500 to-purple-700 text-white",
  },
] as const;

const PERSONAS = [
  {
    id: "FRIENDLY",
    label: "Friendly",
    icon: "😊",
    desc: "Warm, patient and encouraging",
  },
  {
    id: "COACH",
    label: "Coach",
    icon: "💪",
    desc: "Pushes you and corrects often",
  },
  {
    id: "LOCAL",
    label: "Local",
    icon: "🧢",
    desc: "Casual slang and everyday phrasing",
  },
  {
    id: "PRO",
    label: "Pro",
    icon: "💼",
    desc: "Polished, formal and business-ready",
  },
] as const;

const SUPPORTED_CODES = ["en-US", "fr-FR", "es-ES", "de-DE", "it-IT"];

const QUICK_TOPICS = [
  "Surprise Me",
  "First introductions & small talk",
  "Ordering coffee at a Parisian café",
  "Asking directions to the metro",
  "Meeting a new neighbor",
  "Checking into a boutique hotel",
];

const STEPS = [
  { id: 1, label: "Conversation Type", icon: Settings2 },
  { id: 2, label: "Difficulty Tier", icon: BarChart3 },
] as const;

function normalizeLangCode(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const upper = raw.toUpperCase();
  if (upper === "ENGLISH" || upper === "EN" || upper === "EN-US")
    return "en-US";
  if (upper === "FRENCH" || upper === "FR" || upper === "FR-FR") return "fr-FR";
  if (upper === "SPANISH" || upper === "ES" || upper === "ES-ES")
    return "es-ES";
  if (upper === "GERMAN" || upper === "DE" || upper === "DE-DE") return "de-DE";
  if (upper === "ITALIAN" || upper === "IT" || upper === "IT-IT")
    return "it-IT";
  return SUPPORTED_CODES.includes(raw) ? raw : fallback;
}

export default function FreestyleSetup({
  onStart,
  defaultNative = "en-US",
  defaultTarget = "fr-FR",
  reviewsCount = 0,
  dailyUsed = 0,
  dailyMax = 5,
  lastReadBook = null,
}: {
  onStart: (config: any) => Promise<void> | void;
  defaultNative?: string;
  defaultTarget?: string;
  reviewsCount?: number;
  dailyUsed?: number;
  dailyMax?: number;
  lastReadBook?: LastReadBookInfo | null;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [mode, setMode] = useState<string | null>(null);
  const [level, setLevel] = useState<
    "ZERO" | "EASY" | "MEDIUM" | "FLUENT" | null
  >(null);
  const [topic, setTopic] = useState("Surprise Me");
  const [voiceGender, setVoiceGender] = useState<"male" | "female">("female");
  const [persona, setPersona] = useState<
    "FRIENDLY" | "COACH" | "LOCAL" | "PRO"
  >("FRIENDLY");
  const [isStarting, setIsStarting] = useState(false);

  const nativeLang = normalizeLangCode(defaultNative, "en-US");
  const targetLang = normalizeLangCode(defaultTarget, "fr-FR");

  const selectedModeObj = mode
    ? (MODES.find((m) => m.id === mode) ?? null)
    : null;
  const selectedLevelObj = level
    ? (LEVELS.find((l) => l.id === level) ?? null)
    : null;
  const selectedPersonaObj =
    PERSONAS.find((p) => p.id === persona) ?? PERSONAS[0];

  const handleSelectMode = (nextMode: string) => {
    setMode(nextMode);
    if (nextMode === "BOOK" && lastReadBook?.level) {
      setLevel(lastReadBook.level);
    } else if (nextMode === "SPECIFIC" && !topic.trim()) {
      setTopic("Surprise Me");
    }
  };

  const step1Valid =
    Boolean(mode) &&
    !(mode === "SPECIFIC" && !topic.trim()) &&
    !(mode === "BOOK" && !lastReadBook);
  const canStart = step1Valid && Boolean(level);

  const isDailyCapReached = dailyUsed >= dailyMax;
  const remainingToday = Math.max(0, dailyMax - dailyUsed);

  const previewAvatarUrl = getTutorAvatarByMood(voiceGender, "default");
  const IMAGE_PANEL_MASK =
    "md:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_22%,black_55%)]";

  const handleStart = async () => {
    if (isDailyCapReached || !canStart || !mode || !level) return;

    const silentAudio = new Audio("data:audio/mp3;base64,//MkxAA...");
    silentAudio.play().catch(() => {});

    setIsStarting(true);
    try {
      await onStart({
        mode,
        level,
        persona,
        topic:
          mode === "SPECIFIC"
            ? topic
            : mode === "BOOK" && lastReadBook
              ? `Book Talk: ${lastReadBook.title}`
              : undefined,
        bookSlug: mode === "BOOK" ? lastReadBook?.slug : undefined,
        nativeLanguage: nativeLang,
        targetLanguage: targetLang,
        voiceGender,
      });
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="flex min-h-full flex-col bg-slate-100/80 font-sans text-slate-900 transition-colors duration-300 selection:bg-indigo-100 lg:h-dvh lg:overflow-hidden dark:bg-zinc-950 dark:text-zinc-100 dark:selection:bg-rose-900/50">
      {/* 1. HEADER BANNER */}
      <header className="relative shrink-0 overflow-hidden animate-bg pt-3.5 pb-10 sm:pt-6 sm:pb-16 text-white shadow-lg">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/25 via-slate-950/15 to-slate-950/35 backdrop-blur-[2px]" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[850px] -translate-x-1/2 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/35 px-3 py-1 text-[11px] sm:text-xs font-extrabold text-amber-300 shadow-sm backdrop-blur-md">
              <Timer className="h-3.5 w-3.5 text-amber-400" />
              <span>3-Min Unscripted Arena</span>
            </div>

            <Link
              href="/conversation/review"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 py-1 text-[11px] sm:text-xs font-black text-white shadow-sm backdrop-blur-md transition hover:bg-white/25"
            >
              <History className="h-3.5 w-3.5 text-sky-300" />
              <span>Past Reviews ({reviewsCount})</span>
            </Link>
          </div>

          <div className="max-w-3xl">
            <h1 className="flex items-center gap-2.5 sm:gap-3 text-xl font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(15,23,42,0.22)] sm:text-3xl md:text-4xl">
              <span>Freestyle Conversation Arena</span>
              <MessagesSquare className="h-6 w-6 sm:h-9 sm:w-9 shrink-0 text-white/90" />
            </h1>
            <p className="mt-1 text-xs font-medium text-white/90 drop-shadow-[0_1px_4px_rgba(15,23,42,0.18)] sm:text-base">
              No scripts. No safety nets. Customize your AI partner below and
              jump into a live 3-minute speaking session.
            </p>
          </div>
        </div>
      </header>

      {/* 2. MAIN STAGE GRID */}
      <main className="relative z-20 mx-auto -mt-7 sm:-mt-10 flex min-h-0 w-full max-w-7xl flex-1 px-3.5 pb-24 sm:px-6 lg:px-8 lg:pb-5">
        <div className="grid h-full min-h-0 w-full grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN (8 Cols) */}
          <div className="flex min-h-0 flex-col gap-4 sm:gap-5 lg:col-span-8">
            {/* CARD 1: HERO ARENA CARD */}
            <div className="group relative shrink-0 overflow-hidden rounded-2xl sm:rounded-3xl border-b-[6px] border-indigo-950/40 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white shadow-[0_12px_30px_rgba(37,99,235,0.28),inset_0_2px_0_rgba(255,255,255,0.3)]">
              <div className="pointer-events-none absolute -top-16 -left-10 h-52 w-52 rounded-full bg-cyan-400/30 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 right-4 h-56 w-56 rounded-full bg-fuchsia-400/25 blur-3xl" />

              <div
                className={`pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden md:w-[62%] ${IMAGE_PANEL_MASK}`}
              >
                <img
                  src="/freestyle-cover.png"
                  alt="Freestyle Arena"
                  className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-blue-700/70 via-indigo-700/45 to-indigo-700/10 md:from-blue-700/25 md:via-indigo-700/10 md:to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/45 via-transparent to-transparent" />
              </div>

              <div className="relative z-10 p-4 sm:p-6 sm:px-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[10px] sm:text-[11px] font-black tracking-wide text-white uppercase backdrop-blur-md">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    Freestyle Speaking Mode
                  </span>

                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-extrabold text-white backdrop-blur-md">
                    <span>
                      {selectedModeObj
                        ? `${selectedModeObj.icon} ${selectedModeObj.label}`
                        : "Pick a Mode"}
                    </span>
                    <span className="text-white/40">•</span>
                    <span
                      className={
                        selectedLevelObj ? "text-emerald-200" : "text-white/75"
                      }
                    >
                      {selectedLevelObj
                        ? `${selectedLevelObj.label} (${selectedLevelObj.badge})`
                        : "Pick Level"}
                    </span>
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-3.5 sm:gap-4">
                  <div className="relative w-fit shrink-0">
                    <div className="h-14 w-14 sm:h-20 sm:w-20 overflow-hidden rounded-2xl border-2 border-b-4 border-white/80 border-b-sky-300 bg-slate-900 shadow-lg">
                      <img
                        src={previewAvatarUrl}
                        alt="AI Tutor Avatar"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="absolute -right-1.5 -bottom-1.5 rounded-full border-b-2 border-emerald-700 bg-emerald-400 px-2 py-0.5 text-[9px] font-black tracking-wider text-slate-950 uppercase shadow">
                      Ready
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
                    <span className="text-[10px] sm:text-[11px] font-black tracking-wider text-sky-200 uppercase">
                      Your AI Conversation Partner
                    </span>
                    <h2 className="truncate text-lg font-black tracking-tight text-white drop-shadow-xs sm:text-3xl">
                      {voiceGender === "female" ? "Sophie" : "Antoine"} —{" "}
                      {selectedPersonaObj.icon} {selectedPersonaObj.label} Tutor
                    </h2>
                    <p className="line-clamp-1 max-w-xl text-xs sm:text-sm font-medium text-sky-100">
                      {!selectedModeObj || !selectedLevelObj
                        ? "Choose a conversation type and difficulty below to unlock start."
                        : mode === "BOOK" && lastReadBook
                          ? `Book Talk: "${lastReadBook.title}" (${lastReadBook.characterName})`
                          : mode === "SPECIFIC" && topic
                            ? topic === "Surprise Me"
                              ? "Surprise Scenario: Spontaneous real-world roleplay!"
                              : `Custom Scenario: "${topic}"`
                            : `${selectedModeObj.tagline}. Adapts dynamically to your ${selectedLevelObj.label.toLowerCase()} level.`}
                    </p>
                  </div>
                </div>

                <div className="mt-4 sm:mt-5 hidden sm:flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-white/20 pt-3.5 sm:pt-4">
                  <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-white/90">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
                    <span>
                      Includes full grammar, vocab &amp; pronunciation report
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleStart}
                    disabled={isStarting || !canStart || isDailyCapReached}
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-300 via-emerald-400 to-teal-500 px-7 py-3.5 text-xs sm:text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/30 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:pointer-events-none disabled:border-white/25 disabled:bg-white/20 disabled:bg-none disabled:text-white/80 disabled:shadow-none"
                  >
                    {isDailyCapReached ? (
                      <span>
                        Daily Limit Reached ({dailyUsed}/{dailyMax})
                      </span>
                    ) : isStarting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Preparing Arena...</span>
                      </>
                    ) : !canStart ? (
                      <span>Select Mode &amp; Difficulty Below</span>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        <span>
                          Start 3-Min Session ({remainingToday}/{dailyMax} left)
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* CARD 2: 3D STEPPER CARD */}
            <div className="flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-sm dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
              {/* Top 3D Stepper Header */}
              <div className="flex shrink-0 items-center gap-2.5 sm:gap-3 border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-3.5 dark:border-zinc-800">
                {STEPS.map((s, i) => {
                  const done = step > s.id;
                  const active = step === s.id;
                  const canGo = s.id === 1 || step1Valid;
                  const Icon = s.icon;
                  return (
                    <Fragment key={s.id}>
                      <button
                        type="button"
                        disabled={!canGo || isStarting}
                        onClick={() => setStep(s.id)}
                        className="flex items-center gap-2 text-left disabled:cursor-not-allowed"
                      >
                        <span
                          className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border-b-[3px] text-xs font-black transition-all ${
                            done
                              ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                              : active
                                ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-xs dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
                                : "border-slate-300 bg-slate-100 text-slate-400 dark:border-zinc-950 dark:bg-zinc-800 dark:text-zinc-500"
                          }`}
                        >
                          {done ? (
                            <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                          ) : (
                            s.id
                          )}
                        </span>
                        <span className="leading-tight">
                          <span
                            className={`flex items-center gap-1 text-[11px] sm:text-xs font-black tracking-wider uppercase ${
                              active || done
                                ? "text-slate-800 dark:text-zinc-100"
                                : "text-slate-400 dark:text-zinc-500"
                            }`}
                          >
                            <Icon
                              className={`hidden sm:inline h-3.5 w-3.5 ${
                                s.id === 1
                                  ? "text-blue-600 dark:text-rose-400"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}
                            />
                            {s.label}
                          </span>
                        </span>
                      </button>
                      {i < STEPS.length - 1 && (
                        <div
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            step > 1
                              ? "bg-gradient-to-r from-emerald-400 to-sky-500 dark:to-rose-500"
                              : "bg-slate-100 dark:bg-zinc-800"
                          }`}
                        />
                      )}
                    </Fragment>
                  );
                })}
              </div>

              {/* Step Body */}
              <div className="flex min-h-0 flex-1 flex-col justify-between px-4 py-3.5 sm:px-6 sm:py-4">
                {step === 1 ? (
                  <div className="flex h-full flex-col justify-between gap-3">
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-4">
                      {MODES.map((m) => {
                        const isSelected = mode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleSelectMode(m.id)}
                            className={`group relative flex flex-col items-start justify-between rounded-2xl border-2 border-b-[5px] p-3 sm:p-3.5 text-left transition-all duration-150 ${
                              isSelected
                                ? `${m.active3D} -translate-y-0.5 shadow-sm`
                                : "border-slate-200/90 border-b-slate-300 bg-white hover:-translate-y-0.5 hover:border-sky-300 active:translate-y-0.5 active:border-b-2 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-950/70 dark:hover:border-rose-500/50"
                            }`}
                          >
                            <div className="flex w-full items-center justify-between">
                              <span
                                className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-lg sm:text-xl shadow-2xs transition-all ${
                                  isSelected
                                    ? m.icon3D
                                    : "border-b-2 border-slate-200 bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800"
                                }`}
                              >
                                {m.icon}
                              </span>

                              {isSelected && (
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-2xs">
                                  <Check className="h-3 w-3 stroke-[3.5]" />
                                </span>
                              )}
                            </div>

                            <div className="mt-2 sm:mt-2.5">
                              <span className="block text-xs sm:text-sm font-black text-slate-900 dark:text-zinc-100">
                                {m.label}
                              </span>
                              <p className="hidden sm:line-clamp-2 mt-0.5 text-[11px] font-medium leading-snug text-slate-500 dark:text-zinc-400">
                                {m.id === "BOOK" && lastReadBook
                                  ? `Last read: ${lastReadBook.title}`
                                  : m.tagline}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Fixed-Height Scenario Briefing Dock */}
                    <div className="flex min-h-[72px] sm:h-[84px] shrink-0 flex-col justify-center rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 sm:px-4 dark:border-zinc-800 dark:bg-zinc-950/70">
                      {mode === "SPECIFIC" ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <MessageSquarePlus className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <input
                              type="text"
                              placeholder="Pick 'Surprise Me' below or type any custom scenario..."
                              value={topic}
                              onChange={(e) => setTopic(e.target.value)}
                              className="h-8 flex-1 rounded-xl border border-amber-300 bg-white px-3 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-amber-500/40 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                            />
                          </div>

                          <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                            <span className="shrink-0 text-[10px] font-black tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                              Ideas:
                            </span>
                            {QUICK_TOPICS.map((suggestion) => {
                              const isSurprise = suggestion === "Surprise Me";
                              const isPicked = topic === suggestion;
                              return (
                                <button
                                  key={suggestion}
                                  type="button"
                                  onClick={() => setTopic(suggestion)}
                                  className={`shrink-0 rounded-lg border-b-2 px-2.5 py-0.5 text-[11px] font-extrabold whitespace-nowrap transition ${
                                    isPicked
                                      ? isSurprise
                                        ? "border-purple-800 bg-gradient-to-b from-violet-500 to-purple-700 text-white"
                                        : "border-orange-700 bg-amber-400 text-slate-950"
                                      : isSurprise
                                        ? "border-purple-200 bg-purple-50 text-purple-800 hover:border-purple-400 dark:border-purple-500/40 dark:bg-purple-500/15 dark:text-purple-200 dark:hover:border-purple-400"
                                        : "border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-amber-500/50 dark:hover:bg-amber-500/10"
                                  }`}
                                >
                                  {isSurprise ? "🎲 Surprise Me" : suggestion}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : mode === "BOOK" ? (
                        lastReadBook ? (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              {lastReadBook.characterAvatarUrl ? (
                                <img
                                  src={lastReadBook.characterAvatarUrl}
                                  alt={lastReadBook.characterName}
                                  className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-xl border-2 border-purple-300 object-cover shadow-2xs dark:border-purple-500/60"
                                />
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-b-2 border-purple-800 bg-gradient-to-b from-violet-500 to-purple-700 text-white">
                                  <BookOpen className="h-5 w-5" />
                                </div>
                              )}

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[10px] font-black tracking-wider text-purple-700 uppercase dark:text-purple-300">
                                    Last Read Story
                                  </span>
                                  <span className="rounded bg-purple-100 px-1.5 py-0.2 text-[9px] font-black text-purple-800 uppercase dark:bg-purple-500/20 dark:text-purple-200">
                                    {lastReadBook.characterName}
                                    {lastReadBook.episodeNumber
                                      ? ` • Ep. ${lastReadBook.episodeNumber}`
                                      : ""}
                                  </span>
                                  <span className="rounded bg-emerald-100 px-1.5 py-0.2 text-[9px] font-black text-emerald-800 uppercase dark:bg-emerald-500/20 dark:text-emerald-300">
                                    Book Level: {lastReadBook.level}
                                  </span>
                                </div>
                                <p className="truncate text-xs sm:text-sm font-black text-slate-900 dark:text-zinc-100">
                                  {lastReadBook.title}
                                </p>
                              </div>
                            </div>

                            <span className="hidden sm:inline-flex shrink-0 items-center rounded-xl bg-purple-50 px-2.5 py-1 text-[10px] font-black text-purple-700 ring-1 ring-purple-200 dark:bg-purple-500/15 dark:text-purple-200 dark:ring-purple-500/30">
                              {lastReadBook.isCompleted
                                ? "Completed ✓"
                                : `Page ${Math.max(1, lastReadBook.currentPage)}/${lastReadBook.totalPages}`}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border-b-2 border-purple-800 bg-gradient-to-b from-violet-500 to-purple-700 text-white shadow-2xs">
                                <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
                              </div>
                              <div>
                                <p className="text-[10px] font-black tracking-wider text-purple-700 uppercase dark:text-purple-300">
                                  No Book Read Yet
                                </p>
                                <p className="text-xs font-bold text-slate-600 dark:text-zinc-400">
                                  Read or open any story in Interactive Books
                                  first to unlock Book Talk!
                                </p>
                              </div>
                            </div>

                            <Link
                              href="/books"
                              className="shrink-0 rounded-xl border-b-2 border-purple-800 bg-gradient-to-b from-violet-500 to-purple-700 px-3 py-1.5 text-xs font-black text-white shadow-2xs hover:brightness-105"
                            >
                              Open Books →
                            </Link>
                          </div>
                        )
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs dark:border-rose-950 dark:from-rose-500 dark:to-red-700">
                            <Compass className="h-4 w-4 sm:h-5 sm:w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-black tracking-wider text-blue-600 uppercase dark:text-rose-400">
                              {selectedModeObj
                                ? `${selectedModeObj.label} Scenario Briefing`
                                : "Select a Conversation Type"}
                            </p>
                            <p className="line-clamp-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-300">
                              {selectedModeObj
                                ? selectedModeObj.preview
                                : "Tap one of the 4 cards above to preview how your session works."}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full flex-col justify-between gap-3">
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 sm:grid-cols-4">
                      {LEVELS.map((l) => {
                        const isSelected = level === l.id;
                        const isBookRecommended =
                          mode === "BOOK" && lastReadBook?.level === l.id;
                        return (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => setLevel(l.id)}
                            className={`flex flex-col justify-between rounded-2xl border-2 border-b-[5px] p-3 sm:p-4 text-left transition-all duration-150 ${
                              isSelected
                                ? `${l.activeClass} -translate-y-0.5 shadow-sm`
                                : "border-slate-200/90 border-b-slate-300 bg-white text-slate-800 hover:-translate-y-0.5 hover:border-sky-300 active:translate-y-0.5 active:border-b-2 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-950/70 dark:text-zinc-100 dark:hover:border-rose-500/50"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${l.badgeClass}`}
                                >
                                  {l.badge}
                                </span>
                                {isSelected ? (
                                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                                    <Check className="h-3 w-3 stroke-[3.5]" />
                                  </span>
                                ) : isBookRecommended ? (
                                  <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[9px] font-black text-purple-800 uppercase dark:bg-purple-500/20 dark:text-purple-200">
                                    Book
                                  </span>
                                ) : null}
                              </div>
                              <h3 className="mt-2 sm:mt-3 text-sm sm:text-base font-black">
                                {l.label}
                              </h3>
                            </div>
                            <p className="hidden sm:block mt-1.5 text-xs font-medium leading-snug text-slate-500 dark:text-zinc-400">
                              {l.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex min-h-[72px] sm:h-[84px] shrink-0 items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 sm:px-4 dark:border-zinc-800 dark:bg-zinc-950/70">
                      <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border-b-2 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-2xs">
                        <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-black tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                          {selectedLevelObj
                            ? `${selectedLevelObj.label} (${selectedLevelObj.badge}) Difficulty Briefing`
                            : "Select a Difficulty Tier"}
                        </p>
                        <p className="line-clamp-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-300">
                          {selectedLevelObj
                            ? mode === "BOOK" && lastReadBook
                              ? `Questions about "${lastReadBook.title}" will be calibrated to ${selectedLevelObj.label} (${selectedLevelObj.badge}).`
                              : selectedLevelObj.preview
                            : "Tap a difficulty tier above to set your AI tutor's speed and vocabulary level."}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Step Footer */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 sm:px-6 dark:border-zinc-800 dark:bg-zinc-950/60">
                {step === 1 ? (
                  <span className="text-[11px] sm:text-xs font-extrabold text-slate-400 dark:text-zinc-500">
                    Step 1 of 2 • Choose Conversation Type
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={isStarting}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-3 py-1.5 sm:px-3.5 text-xs font-black text-slate-700 transition hover:bg-slate-50 active:translate-y-0.5 active:border-b-0 disabled:opacity-50 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Modes</span>
                  </button>
                )}

                {step === 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    disabled={!step1Valid}
                    className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2 text-xs font-black text-white shadow-sm transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:pointer-events-none disabled:border-b-0 disabled:bg-slate-200 disabled:from-transparent disabled:to-transparent disabled:text-slate-400 dark:border-rose-950 dark:from-rose-500 dark:to-red-700 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
                  >
                    <span>Next: Difficulty</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] sm:text-xs font-black ring-1 ${
                      canStart
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30"
                        : "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                    <span>
                      {isDailyCapReached
                        ? "Daily limit reached"
                        : canStart
                          ? "Ready — Start Session!"
                          : "Pick a Difficulty Tier"}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (4 Cols): SESSION PREFERENCES CARD */}
          <div className="flex min-h-0 flex-col lg:col-span-4">
            <div className="flex flex-1 flex-col justify-between overflow-y-auto rounded-2xl sm:rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white p-4 sm:p-6 shadow-sm dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
              <div className="space-y-4 sm:space-y-5">
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-zinc-100">
                    Session Preferences
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
                    Customize your AI tutor&apos;s voice and persona.
                  </p>
                </div>

                {/* 1. Voice Gender Toggle */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                    AI Tutor Voice
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(["female", "male"] as const).map((gender) => {
                      const active = voiceGender === gender;
                      return (
                        <button
                          key={gender}
                          type="button"
                          onClick={() => setVoiceGender(gender)}
                          className={`flex items-center justify-center gap-2 rounded-2xl border-2 border-b-4 py-2.5 sm:py-3 text-xs font-black capitalize transition-all duration-150 ${
                            active
                              ? "border-blue-700 bg-gradient-to-b from-sky-50 to-white text-blue-700 shadow-2xs dark:border-rose-500 dark:border-b-rose-700 dark:from-rose-950/50 dark:to-zinc-900 dark:text-rose-200"
                              : "border-slate-200 border-b-slate-300 bg-slate-50/60 text-slate-600 hover:bg-white dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-950/70 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                          }`}
                        >
                          <span className="text-base">
                            {gender === "female" ? "👩" : "👨"}
                          </span>
                          <span>{gender} Voice</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Tutor Persona Selector */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10px] font-black tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                      Tutor Persona
                    </label>
                    <span className="truncate text-[10px] font-bold text-blue-600 dark:text-rose-400">
                      {selectedPersonaObj.desc}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {PERSONAS.map((p) => {
                      const active = persona === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPersona(p.id)}
                          title={p.desc}
                          className={`flex flex-col items-center gap-1 rounded-2xl border-2 border-b-4 py-2.5 text-[11px] font-black transition-all duration-150 ${
                            active
                              ? "border-blue-700 bg-gradient-to-b from-sky-50 to-white text-blue-700 shadow-2xs dark:border-rose-500 dark:border-b-rose-700 dark:from-rose-950/50 dark:to-zinc-900 dark:text-rose-200"
                              : "border-slate-200 border-b-slate-300 bg-slate-50/60 text-slate-600 hover:bg-white dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-950/70 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                          }`}
                        >
                          <span className="text-base leading-none">
                            {p.icon}
                          </span>
                          <span>{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Live Configuration Summary Card */}
              <div className="mt-4 sm:mt-5 space-y-2 rounded-2xl border-2 border-slate-200/80 bg-slate-50/80 p-3.5 sm:p-4 text-xs dark:border-zinc-800 dark:bg-zinc-950/70">
                <div className="mb-1 flex items-center justify-between border-b border-slate-200/70 pb-2 dark:border-zinc-800">
                  <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                    Active Arena Config
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-600 uppercase dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-500" />
                    3 Min Live
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-400 dark:text-zinc-500">
                    Mode
                  </span>
                  <span className="font-black text-slate-800 dark:text-zinc-100">
                    {selectedModeObj
                      ? `${selectedModeObj.icon} ${selectedModeObj.label}`
                      : "Not selected"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-400 dark:text-zinc-500">
                    Level
                  </span>
                  <span className="font-black text-slate-800 dark:text-zinc-100">
                    {selectedLevelObj
                      ? `${selectedLevelObj.label} (${selectedLevelObj.badge})`
                      : "Not selected"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-400 dark:text-zinc-500">
                    Tutor
                  </span>
                  <span className="font-black text-slate-800 dark:text-zinc-100">
                    {voiceGender === "female" ? "Sophie" : "Antoine"} (
                    {selectedPersonaObj.icon} {selectedPersonaObj.label})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-400 dark:text-zinc-500">
                    Today
                  </span>
                  <span className="font-black text-slate-800 dark:text-zinc-100">
                    {dailyUsed}/{dailyMax} sessions used
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* 3. STICKY MOBILE LAUNCH BAR */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 px-3.5 py-2.5 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-md sm:hidden dark:border-zinc-800 dark:bg-zinc-950/95">
        <button
          type="button"
          onClick={handleStart}
          disabled={isStarting || !canStart || isDailyCapReached}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-3 text-xs font-black text-white shadow-md shadow-emerald-500/25 transition-all active:translate-y-0.5 active:border-b-0 disabled:pointer-events-none disabled:border-slate-300 disabled:bg-slate-200 disabled:from-transparent disabled:to-transparent disabled:text-slate-400 disabled:shadow-none dark:disabled:border-zinc-700 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
        >
          {isDailyCapReached ? (
            <span>
              Daily Limit Reached ({dailyUsed}/{dailyMax})
            </span>
          ) : isStarting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Preparing Arena...</span>
            </>
          ) : !canStart ? (
            <span>
              {step === 1
                ? "Select Mode & Continue"
                : "Select Difficulty to Start"}
            </span>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              <span>
                Start 3-Min Session ({remainingToday}/{dailyMax} left)
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}