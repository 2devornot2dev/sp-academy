// components/learning-hub/daily-convo-tiles.tsx
import { ArrowRight, Check, Mic, Sparkles } from "lucide-react";
import Link from "next/link";

const SLOT_VIBES = [
  { emoji: "☕", tag: "Warm-Up" },
  { emoji: "🎙️", tag: "Flow" },
  { emoji: "⚡", tag: "Boost" },
  { emoji: "🔥", tag: "Streak" },
  { emoji: "👑", tag: "Daily Pro" },
] as const;

export function DailyConvoTiles({
  completedToday = 0,
  dailyMax = 5,
  isHardView = false,
}: {
  completedToday?: number;
  dailyMax?: number;
  isHardView?: boolean;
}) {
  const slots = Array.from({ length: dailyMax }, (_, i) => i + 1);
  const allDone = completedToday >= dailyMax;

  return (
    <div
      className={`rounded-2xl p-3.5 ring-1 transition-colors sm:px-4 ${
        isHardView
          ? "bg-gradient-to-br from-slate-900 via-rose-950/25 to-slate-900 ring-rose-500/20"
          : "bg-gradient-to-br from-teal-50/70 via-white to-sky-50/70 ring-teal-200/70"
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-b-2 text-white shadow-2xs ${
              isHardView
                ? "border-rose-900 bg-gradient-to-b from-rose-500 to-amber-500"
                : "border-teal-800 bg-gradient-to-b from-teal-400 to-emerald-500"
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
          </span>

          <span
            className={`text-[11px] font-black tracking-wider uppercase ${
              isHardView ? "text-rose-200" : "text-slate-700"
            }`}
          >
            Daily 3-Min AI Convos
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black ${
              allDone
                ? "bg-emerald-100 text-emerald-700"
                : isHardView
                  ? "bg-rose-500/20 text-rose-300"
                  : "bg-teal-100/80 text-teal-800"
            }`}
          >
            {allDone && <Sparkles className="h-2.5 w-2.5" />}
            <span>
              {completedToday}/{dailyMax} Today
            </span>
          </span>
        </div>

        <Link
          href="/conversation"
          className={`hidden items-center gap-1 text-[11px] font-black transition sm:inline-flex ${
            isHardView
              ? "text-amber-300 hover:text-amber-200"
              : "text-teal-700 hover:text-teal-900"
          }`}
        >
          <span>{allDone ? "Bonus Chat" : "Jump In"}</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* 5 Cute Tactile 3D Convo Tiles */}
      <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
        {slots.map((slotNum, idx) => {
          const isDone = idx < completedToday;
          const isNext = idx === completedToday;
          const vibe = SLOT_VIBES[idx % SLOT_VIBES.length];

          return (
            <Link
              key={slotNum}
              href="/conversation"
              className={`group relative flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-b-[4px] px-1.5 py-2.5 text-center transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 sm:px-2 sm:py-3 ${
                isHardView
                  ? isDone
                    ? "border-emerald-400/50 border-b-emerald-900 bg-gradient-to-b from-emerald-500 to-teal-700 text-white shadow-sm"
                    : isNext
                      ? "border-amber-300/80 border-b-rose-900 bg-gradient-to-b from-rose-500 via-red-600 to-amber-500 text-white shadow-md shadow-rose-500/25"
                      : "border-slate-700/80 border-b-slate-950 bg-slate-800/80 text-slate-300 hover:border-rose-500/40 hover:bg-slate-800"
                  : isDone
                    ? "border-emerald-300 border-b-emerald-600 bg-gradient-to-b from-emerald-400 to-teal-500 text-white shadow-sm"
                    : isNext
                      ? "border-teal-300 border-b-teal-700 bg-gradient-to-b from-teal-400 to-emerald-500 text-white shadow-md shadow-teal-500/25 hover:brightness-105"
                      : "border-sky-200/80 border-b-sky-300 bg-gradient-to-b from-white to-sky-50/80 text-slate-600 shadow-2xs hover:border-teal-300 hover:border-b-teal-400 hover:from-teal-50/50 hover:to-white"
              }`}
            >
              {/* Status Dot / Checkmark Corner Badge (matches path nodes above) */}
              {isDone ? (
                <span className="absolute -top-1.5 -right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white text-emerald-600 shadow-xs ring-2 ring-emerald-500">
                  <Check className="h-2.5 w-2.5 stroke-[3.5]" />
                </span>
              ) : isNext ? (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-80" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-300 ring-2 ring-white" />
                </span>
              ) : null}

              <span className="text-base leading-none transition-transform duration-200 group-hover:scale-110 sm:text-lg">
                {vibe.emoji}
              </span>

              <div className="flex items-center gap-0.5 leading-none">
                <span className="text-[10px] font-black tracking-tight sm:text-[11px]">
                  <span className="hidden sm:inline">{vibe.tag}</span>
                  <span className="sm:hidden">#{slotNum}</span>
                </span>
              </div>

              <span
                className={`rounded-full px-1.5 py-0.5 text-[8px] font-black tracking-wider uppercase sm:text-[9px] ${
                  isDone || isNext
                    ? "bg-white/20 text-white"
                    : isHardView
                      ? "bg-slate-900/70 text-slate-400"
                      : "bg-sky-100/80 text-sky-700"
                }`}
              >
                {isDone ? "Done ✓" : isNext ? "3 Min • Go" : "3 Min"}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}