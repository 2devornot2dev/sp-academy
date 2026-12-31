"use client";

import Link from "next/link";
import { ArrowRight, Crown, Lock, Mic, Quote, Swords } from "lucide-react";
import {
  HERO_BUTTON,
  HERO_BUTTON_THEME,
  type HeroLesson,
} from "./hero-card-shared";

const BOSS_THEME = {
  cardBg:
    "border-purple-950/40 bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700 shadow-[0_12px_30px_rgba(147,51,234,0.32),inset_0_2px_0_rgba(255,255,255,0.3)]",
  scrim: "from-purple-950/90 via-purple-950/70 to-fuchsia-900/30",
  glow: "radial-gradient(circle at 85% 20%, rgba(232, 121, 249, 0.35), transparent 60%)",
  badge: "border-white/30 bg-white/15 text-white",
  icon: "text-amber-300",
  accentText: "text-fuchsia-200",
  avatarBorder: "border-white/80 border-b-4 shadow-purple-900/40",
} as const;

type BossHeroCardProps = {
  bossDue: HeroLesson;
  isHardView: boolean;
  getBossHref?: (bossId: string, lessonId: string) => string;
};

export function BossHeroCard({
  bossDue,
  isHardView,
  getBossHref,
}: BossHeroCardProps) {
  const bossStage = bossDue.bossStage;
  if (!bossStage) return null;

  const isFreestyleUnlocked = (bossStage as any).freestyleUnlocked ?? true;
  const scenario = bossStage.scenarioData;
  const boss = scenario?.boss;

  const coverUrl =
    bossStage.coverUrl || boss?.coverUrl || bossDue.imageUrl || null;
  const avatarUrl = bossStage.avatarUrl || boss?.avatar?.default || null;

  const bossName =
    boss?.name ||
    scenario?.title ||
    `${isHardView ? "Hard Mode " : ""}Milestone Boss: AI Conversation Checkpoint`;

  const bossPersona =
    boss?.persona ||
    scenario?.description ||
    `Put ${isHardView ? "Hard Spoons IV–VI" : "Spoons I–III"} to the test to unlock the next milestone.`;

  const bossHref = getBossHref
    ? getBossHref(bossStage.id, bossDue.id)
    : `/foundation/boss/${bossStage.id}`;

  const totalEx = scenario?.rules?.totalExercises ?? 10;

  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border-b-[6px] text-white transition-colors duration-700 ${BOSS_THEME.cardBg}`}
    >
      {coverUrl && (
        <img
          src={coverUrl}
          alt={bossName}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
            isFreestyleUnlocked ? "opacity-45" : "opacity-25 grayscale-[40%]"
          }`}
        />
      )}

      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-r transition-all duration-700 ${BOSS_THEME.scrim}`}
      />
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{ background: BOSS_THEME.glow }}
      />

      {!isFreestyleUnlocked && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 right-4 z-20 -rotate-12 select-none sm:top-10 sm:right-8"
        >
          <div className="flex items-center gap-2 rounded-2xl border-4 border-rose-400 bg-slate-950/75 px-4 py-1.5 shadow-[0_0_25px_rgba(244,63,94,0.35)] backdrop-blur-xs sm:px-6 sm:py-2">
            <Lock
              className="h-4 w-4 sm:h-6 sm:w-6 text-rose-400"
              strokeWidth={3}
            />
            <span className="text-base sm:text-2xl font-black tracking-[0.22em] text-rose-400 uppercase">
              LOCKED
            </span>
          </div>
        </div>
      )}

      <div className="relative z-10 p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] sm:text-xs font-black tracking-wide uppercase backdrop-blur-md ${BOSS_THEME.badge}`}
          >
            <Crown className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
            {isHardView ? "🔥 Hard " : ""}Milestone Boss Stage
          </span>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-extrabold text-white backdrop-blur-md">
            <span>🎯 {isHardView ? "Spoons IV–VI" : "Spoons I–III"}</span>
            {scenario?.rules?.passingScore && (
              <>
                <span className="text-white/40">•</span>
                <span className={BOSS_THEME.accentText}>
                  Pass: {scenario.rules.passingScore}/{totalEx}
                </span>
              </>
            )}
          </span>
        </div>

        <div className="mt-5 sm:mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
          {avatarUrl && (
            <div className="relative w-fit shrink-0">
              <div
                className={`relative h-20 w-20 sm:h-28 sm:w-28 overflow-hidden rounded-2xl border-2 bg-slate-900 shadow-lg ${BOSS_THEME.avatarBorder}`}
              >
                <img
                  src={avatarUrl}
                  alt={bossName}
                  className={`h-full w-full object-cover ${
                    !isFreestyleUnlocked ? "opacity-45 grayscale" : ""
                  }`}
                />
                {!isFreestyleUnlocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45">
                    <Lock className="h-7 w-7 sm:h-8 sm:w-8 text-rose-400 drop-shadow" />
                  </div>
                )}
              </div>
              <span
                className={`absolute -right-1.5 -bottom-1.5 rounded-full border-b-2 px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase shadow ${
                  isFreestyleUnlocked
                    ? "border-emerald-700 bg-emerald-400 text-slate-950"
                    : "border-rose-900 bg-rose-500 text-white"
                }`}
              >
                {isFreestyleUnlocked ? "Boss" : "Locked"}
              </span>
            </div>
          )}

          <div className="space-y-1">
            <span
              className={`text-[11px] sm:text-xs font-black tracking-wider uppercase ${BOSS_THEME.accentText}`}
            >
              {isHardView ? "Hard Mode Challenger" : "Milestone Challenger"}
            </span>
            <h2 className="text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-3xl">
              {bossName}
            </h2>
            <p className="line-clamp-2 max-w-2xl text-xs sm:text-sm font-medium leading-relaxed text-white/90">
              {bossPersona}
            </p>
          </div>
        </div>

        {boss?.introMessage && (
          <div className="mt-4 sm:mt-5 rounded-2xl border border-white/20 bg-white/10 p-3.5 sm:p-4 backdrop-blur-md">
            <div className="flex items-start gap-2.5 sm:gap-3">
              <Quote
                className={`mt-0.5 h-4 w-4 shrink-0 rotate-180 ${BOSS_THEME.icon}`}
              />
              <p className="text-xs font-medium leading-relaxed text-white italic sm:text-sm">
                &ldquo;{boss.introMessage}&rdquo;
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-between gap-3.5 sm:gap-4 border-t border-white/20 pt-4 sm:pt-5">
          {isFreestyleUnlocked ? (
            <>
              <div className="flex items-center gap-2 text-xs font-bold text-white/90">
                <Swords className={`h-4 w-4 ${BOSS_THEME.icon}`} />
                <span>Live AI Checkpoint • {totalEx} Challenges</span>
              </div>

              <Link
                href={bossHref}
                className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.boss}`}
              >
                <span>Challenge {bossName.split(",")[0]}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                <Lock className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  Complete 1 Live 3-Min AI Conversation to Unlock Boss
                </span>
              </div>

              <Link
                href="/conversation"
                className={`${HERO_BUTTON} ${HERO_BUTTON_THEME.boss}`}
              >
                <Mic className="h-4 w-4 shrink-0" />
                <span>Unlock Boss: Start 3-Min AI Chat</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}