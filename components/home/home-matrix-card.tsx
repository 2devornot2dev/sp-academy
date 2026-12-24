// components/home/home-matrix-card.tsx
"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type {
  HomeDashboardData,
  WordSuperlativeItem,
} from "@/app/actions/get-home-dashboard";
import { getBadges, getSignatures } from "./utils";

type HomeMatrixCardProps = {
  languageCard: HomeDashboardData["languageCard"];
  wordSuperlatives: HomeDashboardData["wordSuperlatives"];
};

type SuperlativeWithTop3 = WordSuperlativeItem & {
  top3?: WordSuperlativeItem[];
};

function CardWordMarquee({ words }: { words: string[] }) {
  const baseWords = words.length > 0 ? words : ["word"];
  const repeated = Array.from(
    { length: 8 },
    (_, i) => baseWords[i % baseWords.length],
  );

  const rows = [
    {
      duration: "22s",
      reverse: false,
      textClass: "text-2xl sm:text-3xl font-black text-white/[0.14]",
    },
    {
      duration: "28s",
      reverse: true,
      textClass: "text-xl sm:text-2xl font-black italic text-white/[0.11]",
    },
    {
      duration: "25s",
      reverse: false,
      textClass: "text-2xl sm:text-3xl font-black text-white/[0.13]",
    },
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-4 z-0 flex select-none flex-col justify-center gap-1.5 overflow-hidden -rotate-6 opacity-95 transition-opacity duration-300 group-hover:opacity-100"
    >
      {rows.map((row, rowIdx) => (
        <div
          key={rowIdx}
          className="matrix-marquee-track flex w-max items-center"
          style={{
            animation: `${
              row.reverse ? "matrixScrollRight" : "matrixScrollLeft"
            } ${row.duration} linear infinite`,
          }}
        >
          {[0, 1].map((copyIdx) => (
            <div
              key={copyIdx}
              className={`flex shrink-0 items-center gap-4 pr-4 tracking-tight leading-snug ${row.textClass}`}
            >
              {repeated.map((w, wordIdx) => (
                <span
                  key={`${copyIdx}-${wordIdx}`}
                  className="whitespace-nowrap"
                >
                  {w}
                </span>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function HomeMatrixCard({
  languageCard,
  wordSuperlatives,
}: HomeMatrixCardProps) {
  const signatures = getSignatures(wordSuperlatives);
  const badges = getBadges(languageCard);

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-2.5 rounded-2xl sm:rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white p-3.5 sm:p-4 shadow-sm lg:overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900 dark:[&::-webkit-scrollbar-thumb]:bg-zinc-700">
      <style>{`
        @keyframes matrixScrollLeft {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes matrixScrollRight {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .matrix-marquee-track {
            animation: none !important;
          }
        }
      `}</style>

      <div className="flex flex-col">
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100">
              Word Matrix Signatures
            </h3>
            <p className="truncate text-[11px] font-semibold text-slate-400 dark:text-zinc-500">
              {languageCard.totalWordsBanked} active words tracked across your
              lessons
            </p>
          </div>
          <Link
            href="/learning-hub"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-b-[3px] border-slate-200 bg-slate-50 px-2.5 py-1 sm:px-3 text-[11px] sm:text-xs font-black text-blue-600 transition-all hover:-translate-y-0.5 hover:border-sky-300 hover:bg-sky-50 active:translate-y-0.5 active:border-b-0 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-rose-400 dark:hover:border-rose-500/50 dark:hover:bg-zinc-700"
          >
            <span>Learning Hub</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
          {signatures.map(({ id, label, Icon, item, fallback, cardClass }) => {
            const typedItem = item as SuperlativeWithTop3 | null | undefined;
            const top3 = typedItem?.top3?.length
              ? typedItem.top3
              : typedItem
                ? [typedItem]
                : [];

            const first = top3[0];
            const runnersUp = top3.slice(1, 3);
            const bgWords =
              top3.length > 0 ? top3.map((entry) => entry.word) : [fallback];

            return (
              <Link
                key={id}
                href="/matrix"
                className={`group relative flex min-h-[112px] sm:min-h-[118px] flex-col justify-between gap-1.5 overflow-hidden rounded-2xl border-b-[5px] border-black/20 p-2.5 sm:p-3 text-white shadow-[0_6px_16px_rgba(15,23,42,0.12),inset_0_2px_0_rgba(255,255,255,0.3)] transition-all duration-150 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 dark:border-black/40 ${cardClass}`}
              >
                <CardWordMarquee words={bgWords} />

                <Icon className="pointer-events-none absolute -right-3 -bottom-3 z-[1] h-20 w-20 sm:-bottom-4 sm:h-24 sm:w-24 text-white/10 transition-transform duration-300 group-hover:scale-110" />

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-block max-w-full truncate rounded-full border border-white/25 bg-white/20 px-2 py-0.5 sm:px-2.5 text-[9px] sm:text-[10px] font-black tracking-wider uppercase shadow-2xs">
                        {label}
                      </span>
                      {first && (
                        <span className="inline-flex items-center rounded-full bg-amber-300 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-amber-950 shadow-2xs">
                          1st
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex items-baseline gap-2 min-w-0">
                      <span className="truncate pb-0.5 pl-0.5 -ml-0.5 text-lg sm:text-2xl font-black tracking-tight leading-[1.18] drop-shadow-2xs">
                        {first?.word || fallback}
                      </span>
                    </div>

                    <div className="-mt-0.5 truncate text-[11px] sm:text-xs font-bold leading-snug text-white/90">
                      {first ? `“${first.translation}”` : "Practice to unlock"}
                    </div>
                  </div>

                  <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-b-[3px] border-white/30 bg-white/20 shadow-inner transition-transform duration-300 group-hover:rotate-6 lg:h-11 lg:w-11">
                    <Icon className="h-5 w-5 drop-shadow" />
                  </div>
                </div>

                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {runnersUp.length > 0 ? (
                    runnersUp.map((entry, idx) => {
                      const rank = idx === 0 ? "2nd" : "3rd";
                      const badgeStyle =
                        idx === 0
                          ? "bg-slate-100 text-slate-800"
                          : "bg-amber-200 text-amber-950";

                      return (
                        <div
                          key={`${entry.word}-${rank}`}
                          className="flex min-w-0 items-center gap-1.5 rounded-xl border border-white/15 bg-black/15 px-2 py-1 backdrop-blur-[2px]"
                        >
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-black leading-none ${badgeStyle}`}
                          >
                            {rank}
                          </span>
                          <span className="shrink-0 text-[11px] sm:text-xs font-black leading-snug text-white">
                            {entry.word}
                          </span>
                          <span className="hidden sm:inline truncate text-[10px] font-semibold leading-snug text-white/75">
                            · {entry.translation}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="col-span-full rounded-xl border border-white/15 bg-black/10 px-2.5 py-1 text-[10px] font-bold text-white/75">
                      Keep practicing to rank 2nd &amp; 3rd
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Badges Strip */}
      <div className="shrink-0 border-t border-slate-100 pt-2 dark:border-zinc-800">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-black tracking-wider text-slate-400 uppercase dark:text-zinc-500">
            Recent Badges ({badges.filter((b) => b.unlocked).length}/
            {badges.length})
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`flex flex-col items-center rounded-2xl p-0.5 text-center transition-transform hover:-translate-y-0.5 ${
                b.unlocked ? "" : "opacity-40 grayscale"
              }`}
            >
              <svg
                width={40}
                height={40}
                viewBox="0 0 100 100"
                className="sm:h-[42px] sm:w-[42px] drop-shadow-xs"
              >
                <defs>
                  <linearGradient
                    id={`hex-${b.id}`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={b.grad[0]} />
                    <stop offset="100%" stopColor={b.grad[1]} />
                  </linearGradient>
                </defs>
                <polygon
                  points="50,5 92,27 92,73 50,95 8,73 8,27"
                  fill={`url(#hex-${b.id})`}
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <polygon
                  points="50,13 84,31 50,48 16,31"
                  fill="#FFFFFF"
                  fillOpacity="0.22"
                />
                <text
                  x="50"
                  y="62"
                  textAnchor="middle"
                  fontSize="34"
                  className="select-none"
                >
                  {b.emoji}
                </text>
              </svg>
              <span className="mt-0.5 w-full truncate text-[10px] sm:text-[11px] font-black leading-tight text-slate-800 dark:text-zinc-200">
                {b.title}
              </span>
              <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500">
                {b.sub}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}