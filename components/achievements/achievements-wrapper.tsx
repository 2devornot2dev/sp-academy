// components/achievements/achievements-wrapper.tsx
"use client";

import { useState, useMemo } from "react";
import {
  Trophy,
  Flame,
  Lock,
  CheckCircle2,
  Globe2,
  Sparkles,
} from "lucide-react";

// ============================================================================
// 1. MOCK ACHIEVEMENTS ARRAY (Covers Spoons, Bosses, Word Matrix, & Books)
// ============================================================================
export interface AchievementItem {
  id: string;
  category: "milestones" | "speaking" | "vocabulary" | "books";
  name: string;
  description: string;
  emoji: string;
  accentColor: "amber" | "blue" | "emerald" | "purple" | "rose";
  isUnlocked: boolean;
  unlockedAt?: string | null;
  progress?: {
    current: number;
    target: number;
    unit: string;
  };
  rewardBadge: string;
}

export const FAKE_ACHIEVEMENTS: AchievementItem[] = [
  {
    id: "first-spoon",
    category: "milestones",
    name: "First Words",
    description: "Complete your very first Spoon audio lesson.",
    emoji: "🥄",
    accentColor: "blue",
    isUnlocked: true,
    unlockedAt: "3 weeks ago",
    progress: { current: 1, target: 1, unit: "Spoons" },
    rewardBadge: "Day-One Explorer",
  },
  {
    id: "first-crown",
    category: "milestones",
    name: "Crown Bearer",
    description: "Defeat Boss Stage 1 with at least 1 heart remaining.",
    emoji: "👑",
    accentColor: "amber",
    isUnlocked: true,
    unlockedAt: "2 weeks ago",
    progress: { current: 1, target: 1, unit: "Bosses" },
    rewardBadge: "+1 ⚡ Energy",
  },
  {
    id: "double-digit",
    category: "milestones",
    name: "Momentum",
    description: "Master 10 custom-baked Spoons.",
    emoji: "🔥",
    accentColor: "amber",
    isUnlocked: true,
    unlockedAt: "1 week ago",
    progress: { current: 10, target: 10, unit: "Spoons" },
    rewardBadge: "Streak Multiplier",
  },
  {
    id: "speech-resonance",
    category: "speaking",
    name: "Native Resonance",
    description: "Achieve an 80%+ pronunciation score on any Spoon.",
    emoji: "🎯",
    accentColor: "emerald",
    isUnlocked: true,
    unlockedAt: "4 days ago",
    progress: { current: 85, target: 80, unit: "% Score" },
    rewardBadge: "Golden Mic",
  },
  {
    id: "word-centurion",
    category: "vocabulary",
    name: "Lexicon Centurion",
    description: "Bank 100+ active words in your Word Matrix.",
    emoji: "🧠",
    accentColor: "purple",
    isUnlocked: true,
    unlockedAt: "2 days ago",
    progress: { current: 159, target: 100, unit: "Words" },
    rewardBadge: "Matrix Master",
  },
  {
    id: "repair-arcade",
    category: "speaking",
    name: "Arcade Champion",
    description: "Complete a 3-Round Mistake Repair Workout with Vox.",
    emoji: "⚡",
    accentColor: "emerald",
    isUnlocked: true,
    unlockedAt: "Yesterday",
    progress: { current: 3, target: 3, unit: "Rounds" },
    rewardBadge: "+1 ⚡ Energy",
  },
  {
    id: "first-book",
    category: "books",
    name: "First Storyteller",
    description: "Read all 5 pages and solve every checkpoint in a SpoonBook.",
    emoji: "📕",
    accentColor: "rose",
    isUnlocked: false,
    unlockedAt: null,
    progress: { current: 2, target: 5, unit: "Pages" },
    rewardBadge: "Bookshelf Seal",
  },
  {
    id: "boss-slayer",
    category: "milestones",
    name: "Boss Slayer",
    description: "Conquer 6 distinct Milestone Boss Stages.",
    emoji: "⚔️",
    accentColor: "amber",
    isUnlocked: true,
    unlockedAt: "Today",
    progress: { current: 6, target: 6, unit: "Bosses" },
    rewardBadge: "Prestige Frame",
  },
  {
    id: "half-century",
    category: "milestones",
    name: "Halfway to Paris",
    description: "Master 50 Spoon audio lessons.",
    emoji: "🇫🇷",
    accentColor: "blue",
    isUnlocked: false,
    unlockedAt: null,
    progress: { current: 18, target: 50, unit: "Spoons" },
    rewardBadge: "Café Regular",
  },
  {
    id: "voice-burst-master",
    category: "speaking",
    name: "Voice Overcharge",
    description: "Shatter the shield in Round 3 of a Repair Arcade 5 times.",
    emoji: "💥",
    accentColor: "emerald",
    isUnlocked: false,
    unlockedAt: null,
    progress: { current: 1, target: 5, unit: "Shatters" },
    rewardBadge: "Vocal Power",
  },
  {
    id: "lexicon-500",
    category: "vocabulary",
    name: "Walking Dictionary",
    description: "Bank 300+ words in your personal Word Matrix.",
    emoji: "📚",
    accentColor: "purple",
    isUnlocked: false,
    unlockedAt: null,
    progress: { current: 159, target: 300, unit: "Words" },
    rewardBadge: "Fluent Ear",
  },
  {
    id: "library-conqueror",
    category: "books",
    name: "Bibliophile",
    description: "Complete all 3 starter SpoonBooks in your library.",
    emoji: "🏆",
    accentColor: "rose",
    isUnlocked: false,
    unlockedAt: null,
    progress: { current: 0, target: 3, unit: "Books" },
    rewardBadge: "Gold Ribbon",
  },
];

const ACCENT_STYLES: Record<
  AchievementItem["accentColor"],
  {
    tile: string;
    pill: string;
    bar: string;
    cardHover: string;
  }
> = {
  amber: {
    tile: "border-amber-300 border-b-amber-500 bg-gradient-to-b from-amber-100 to-amber-200/80 dark:border-amber-500/40 dark:border-b-amber-700 dark:from-amber-500/20 dark:to-amber-950/60",
    pill: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
    bar: "bg-gradient-to-r from-amber-400 to-orange-500",
    cardHover: "hover:border-amber-300 dark:hover:border-amber-500/50",
  },
  blue: {
    tile: "border-sky-300 border-b-blue-500 bg-gradient-to-b from-sky-100 to-blue-200/80 dark:border-sky-500/40 dark:border-b-sky-700 dark:from-sky-500/20 dark:to-sky-950/60",
    pill: "border-sky-200 bg-sky-50 text-blue-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300",
    bar: "bg-gradient-to-r from-sky-400 to-blue-600 dark:from-rose-500 dark:to-amber-500",
    cardHover: "hover:border-sky-300 dark:hover:border-sky-500/50",
  },
  emerald: {
    tile: "border-emerald-300 border-b-emerald-500 bg-gradient-to-b from-emerald-100 to-teal-200/80 dark:border-emerald-500/40 dark:border-b-emerald-700 dark:from-emerald-500/20 dark:to-emerald-950/60",
    pill: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    bar: "bg-gradient-to-r from-emerald-400 to-teal-500",
    cardHover: "hover:border-emerald-300 dark:hover:border-emerald-500/50",
  },
  purple: {
    tile: "border-purple-300 border-b-purple-500 bg-gradient-to-b from-violet-100 to-purple-200/80 dark:border-purple-500/40 dark:border-b-purple-700 dark:from-purple-500/20 dark:to-purple-950/60",
    pill: "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-300",
    bar: "bg-gradient-to-r from-violet-500 to-purple-600",
    cardHover: "hover:border-purple-300 dark:hover:border-purple-500/50",
  },
  rose: {
    tile: "border-rose-300 border-b-rose-500 bg-gradient-to-b from-rose-100 to-rose-200/80 dark:border-rose-500/40 dark:border-b-rose-700 dark:from-rose-500/20 dark:to-rose-950/60",
    pill: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
    bar: "bg-gradient-to-r from-rose-500 to-red-600",
    cardHover: "hover:border-rose-300 dark:hover:border-rose-500/50",
  },
};

// ============================================================================
// 2. COMPONENT PROPS
// ============================================================================
interface AchievementsWrapperProps {
  userName?: string;
  targetLang?: string;
  nativeLang?: string;
  completedSpoons?: number;
  streakCount?: number;
  achievements?: AchievementItem[];
}

export function AchievementsWrapper({
  userName = "Paul",
  targetLang = "French",
  nativeLang = "English",
  completedSpoons = 18,
  streakCount = 1,
  achievements = FAKE_ACHIEVEMENTS,
}: AchievementsWrapperProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | "milestones" | "speaking" | "vocabulary" | "books"
  >("all");

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.isUnlocked).length,
    [achievements],
  );
  const totalCount = achievements.length;
  const completionPct =
    totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  const filteredAchievements = useMemo(() => {
    if (selectedCategory === "all") return achievements;
    return achievements.filter((a) => a.category === selectedCategory);
  }, [achievements, selectedCategory]);

  const categories = [
    { id: "all", label: "All Trophies", count: totalCount },
    {
      id: "milestones",
      label: "Milestones & Bosses",
      count: achievements.filter((a) => a.category === "milestones").length,
    },
    {
      id: "speaking",
      label: "Speaking",
      count: achievements.filter((a) => a.category === "speaking").length,
    },
    {
      id: "vocabulary",
      label: "Word Matrix",
      count: achievements.filter((a) => a.category === "vocabulary").length,
    },
    {
      id: "books",
      label: "SpoonBooks",
      count: achievements.filter((a) => a.category === "books").length,
    },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-100/80 pb-20 font-sans text-slate-900 transition-colors duration-300 selection:bg-indigo-100 dark:bg-zinc-950 dark:text-zinc-100 dark:selection:bg-rose-900/50">
      {/* 1. HEADER BANNER */}
      <header className="relative overflow-hidden animate-bg pt-6 pb-20 text-white shadow-lg sm:pt-8 sm:pb-24">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/25 via-slate-950/15 to-slate-950/35 backdrop-blur-[2px]" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[850px] -translate-x-1/2 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/35 px-4 py-1.5 text-xs font-semibold tracking-wide text-white shadow-sm backdrop-blur-md">
              <Globe2 className="h-4 w-4 text-cyan-300" />
              <span>
                Learning{" "}
                <strong className="font-extrabold text-white uppercase">
                  {targetLang}
                </strong>{" "}
                <span className="text-white/75">
                  from{" "}
                  <span className="font-bold text-white capitalize">
                    {nativeLang}
                  </span>
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/35 px-3.5 py-1.5 text-xs font-extrabold text-amber-300 shadow-sm backdrop-blur-md">
                <Flame className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span>Streak: {streakCount}</span>
              </div>

              <div className="flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/35 px-3.5 py-1.5 text-xs font-extrabold text-emerald-300 shadow-sm backdrop-blur-md">
                <Trophy className="h-4 w-4 text-emerald-400" />
                <span>
                  {unlockedCount} / {totalCount} Trophies
                </span>
              </div>
            </div>
          </div>

          <div className="max-w-3xl">
            <h1 className="flex items-center gap-3 text-2xl font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(15,23,42,0.22)] sm:text-3xl md:text-4xl">
              <span>Trophy Hall &amp; Milestones</span>
              <Trophy className="h-7 w-7 text-amber-300 drop-shadow sm:h-10 sm:w-10" />
            </h1>
            <p className="mt-2 text-sm font-medium text-white/90 drop-shadow-[0_1px_4px_rgba(15,23,42,0.18)] sm:text-base">
              Every Boss crown, audio lesson streak, and Word Matrix
              breakthrough you&apos;ve conquered, {userName}.
            </p>
          </div>
        </div>
      </header>

      {/* 2. OVERLAPPING CONTENT */}
      <main className="relative z-20 mx-auto -mt-12 max-w-7xl space-y-5 px-4 sm:px-6 lg:px-8">
        {/* SUMMARY & FILTERS CARD */}
        <div className="rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white p-5 shadow-sm sm:p-6 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 shadow-md">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-amber-600 uppercase dark:text-amber-400">
                  <Sparkles className="h-3 w-3" />
                  Overall Mastery • {completedSpoons} Spoons
                </span>
                <h2 className="text-xl font-black text-slate-900 sm:text-2xl dark:text-zinc-100">
                  {unlockedCount} of {totalCount} Badges Unlocked (
                  {completionPct}%)
                </h2>
              </div>
            </div>

            <div className="w-full space-y-1.5 sm:max-w-xs">
              <div className="h-3 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100 p-0.5 dark:border-zinc-700 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-sky-500 transition-all duration-700 dark:from-rose-500 dark:via-amber-400 dark:to-emerald-400"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-bold text-slate-400 dark:text-zinc-500">
                <span>{unlockedCount} Earned</span>
                <span>{totalCount - unlockedCount} Remaining</span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-zinc-800">
            {categories.map((c) => {
              const active = selectedCategory === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(c.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border-b-[3px] px-3.5 py-2 text-xs font-black transition active:translate-y-0.5 active:border-b-0 ${
                    active
                      ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-sm dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-zinc-950 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  }`}
                >
                  <span>{c.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-black leading-none ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/80 text-slate-500 dark:bg-zinc-900 dark:text-zinc-400"
                    }`}
                  >
                    {c.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. ACHIEVEMENTS GRID */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAchievements.map((item) => {
            const accent = ACCENT_STYLES[item.accentColor] || ACCENT_STYLES.amber;
            const progressPct = item.progress
              ? Math.min(
                  100,
                  Math.round(
                    (item.progress.current / item.progress.target) * 100,
                  ),
                )
              : 100;

            return (
              <div
                key={item.id}
                className={`group flex flex-col justify-between rounded-3xl border-2 border-b-[5px] p-5 transition-all duration-150 ${
                  item.isUnlocked
                    ? `border-slate-200/90 border-b-slate-300 bg-white shadow-sm hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900 ${accent.cardHover}`
                    : "border-dashed border-slate-300/80 border-b-slate-300 bg-slate-50/80 opacity-80 dark:border-zinc-800 dark:border-b-zinc-900 dark:bg-zinc-950/70"
                }`}
              >
                <div>
                  <div className="mb-3.5 flex items-start justify-between gap-2">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 text-2xl shadow-sm ${
                        item.isUnlocked
                          ? accent.tile
                          : "border-slate-200 border-b-slate-300 bg-slate-200/80 grayscale dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-800"
                      }`}
                    >
                      {item.emoji}
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase ${
                        item.isUnlocked
                          ? accent.pill
                          : "border-slate-200 bg-white/80 text-slate-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500"
                      }`}
                    >
                      {item.rewardBadge}
                    </span>
                  </div>

                  <h3 className="text-lg font-black leading-snug tracking-tight text-slate-900 dark:text-zinc-100">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-500 dark:text-zinc-400">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3.5 dark:border-zinc-800">
                  {item.isUnlocked ? (
                    <div className="flex items-center justify-between text-xs font-black text-emerald-700 dark:text-emerald-400">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Unlocked</span>
                      </span>
                      {item.unlockedAt && (
                        <span className="text-[11px] font-bold text-slate-400 dark:text-zinc-500">
                          {item.unlockedAt}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1 text-slate-400 dark:text-zinc-500">
                          <Lock className="h-3 w-3" />
                          <span>Locked</span>
                        </span>
                        <span className="font-extrabold">
                          {item.progress?.current} / {item.progress?.target}{" "}
                          {item.progress?.unit}
                        </span>
                      </div>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${accent.bar}`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}