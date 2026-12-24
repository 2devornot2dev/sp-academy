// components/home/new-dashboard-page.tsx
"use client";

import { useState } from "react";
import { Flame, Map as MapIcon } from "lucide-react";
import ActivityFeed from "@/components/home/activity-feed";
import type { HomeDashboardData } from "@/app/actions/get-home-dashboard";
import type { CurriculumRoadmapData } from "@/lib/curriculum/get-curriculum-roadmap";
import { SpriteHeader } from "./sprite-header";
import { DashboardHeroCard } from "./dashboard-hero-card";
import { HomeMatrixCard } from "./home-matrix-card";
import { CurriculumRoadmapCard } from "../dashboard/curriculum-roadmap-card";

export function NewDashboardPage({
  data,
  roadmap = null,
}: {
  data: HomeDashboardData;
  roadmap?: CurriculumRoadmapData | null;
}) {
  const { user, languageCard, wordSuperlatives, sprite, upcoming } = data;
  const profile = user?.profile;
  const [rightTab, setRightTab] = useState<"milestones" | "feed">("milestones");

  const totalMilestones =
    roadmap?.totalMilestones ?? languageCard.totalMilestones ?? 22;
  const activeMilestoneNum = roadmap
    ? Math.min(
        totalMilestones,
        roadmap.activeStandardIndex ??
          Math.max(1, roadmap.standardCompletedCount + 1),
      )
    : languageCard.currentMilestone;

  return (
    <div className="flex min-h-full flex-col bg-slate-100/80 font-sans text-slate-900 transition-colors duration-300 selection:bg-indigo-100 lg:h-dvh lg:overflow-hidden dark:bg-zinc-950 dark:text-zinc-100 dark:selection:bg-rose-900/50">
      {/* 1. HEADER BANNER */}
      <SpriteHeader
        data={{ user, languageCard, wordSuperlatives, sprite, upcoming }}
      />

      {/* 2. MAIN DASHBOARD GRID */}
      <main className="relative z-20 mx-auto -mt-7 sm:-mt-10 flex min-h-0 w-full max-w-7xl flex-1 px-3.5 pb-8 sm:px-6 lg:px-8 lg:pb-5">
        <div className="grid h-full min-h-0 w-full grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
          {/* LEFT COLUMN */}
          <div className="flex min-h-0 flex-col gap-4 sm:gap-5 lg:col-span-8">
            <DashboardHeroCard
              languageCard={languageCard}
              upcoming={upcoming}
            />

            <HomeMatrixCard
              languageCard={languageCard}
              wordSuperlatives={wordSuperlatives}
            />
          </div>

          {/* RIGHT COLUMN: 2-TAB PANEL */}
          <div className="flex min-h-0 flex-col lg:col-span-4">
            <div className="flex h-[520px] sm:h-[560px] lg:h-full lg:min-h-0 flex-col overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white p-4 sm:p-5 shadow-sm dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
              {/* Top 2-Tab Switcher */}
              <div className="mb-3 grid shrink-0 grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-zinc-950">
                <button
                  type="button"
                  onClick={() => setRightTab("milestones")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition ${
                    rightTab === "milestones"
                      ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs dark:border-rose-950 dark:from-rose-500 dark:to-red-700"
                      : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  <span>Milestones</span>
                  {roadmap && (
                    <span
                      className={`rounded-md px-1.5 py-0.2 text-[10px] font-black ${
                        rightTab === "milestones"
                          ? "bg-white/20 text-white"
                          : "bg-slate-200 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {activeMilestoneNum}/{totalMilestones}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setRightTab("feed")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition ${
                    rightTab === "feed"
                      ? "border-b-2 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-2xs"
                      : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>Spoon Feed</span>
                </button>
              </div>

              {rightTab === "milestones" ? (
                <CurriculumRoadmapCard roadmap={roadmap} variant="sidebar" />
              ) : (
                <ActivityFeed profile={profile} />
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}