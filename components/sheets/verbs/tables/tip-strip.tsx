"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Ear, PencilLine } from "lucide-react";
import type { TableTheme } from "./table-utils";

const KEY_BITS =
  /((?<!\p{L})'(?=\S).+?(?<=\S)'(?!\p{L})|(?<!\p{L})-\p{L}+|\([^)]*\))/gu;

export type VerbTip = {
  kind: "spelling" | "sound";
  label: string;
  text: string;
};

export function TipStrip({
  tips,
  theme,
}: {
  tips: VerbTip[];
  theme: TableTheme;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);

  const count = tips.length;
  if (count === 0) return null;

  const current = index % count;
  const go = (i: number) => setIndex((i + count) % count);
  const arrow =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 shadow-2xs transition hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:text-white";

  return (
    <div
      aria-roledescription="carousel"
      aria-label="Verb endings and sound tips"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touchX ?? 0);
        if (touchX !== null && Math.abs(dx) > 40) {
          go(current + (dx < 0 ? 1 : -1));
        }
        setTouchX(null);
      }}
      className={`border-t border-slate-100 px-3.5 py-2.5 sm:px-4 dark:border-zinc-800 ${theme.head}`}
    >
      <style>{`@keyframes tip-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>

      <div className="flex items-center gap-2 sm:gap-3">
        {count > 1 && (
          <button
            type="button"
            onClick={() => go(current - 1)}
            className={arrow}
            aria-label="Previous tip"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        <div className="grid min-w-0 flex-1">
          {tips.map((tip, i) => {
            const Icon = tip.kind === "sound" ? Ear : PencilLine;
            const active = i === current;
            return (
              <div
                key={i}
                aria-hidden={!active}
                className={`col-start-1 row-start-1 flex min-h-[38px] flex-col justify-center gap-0.5 text-center transition duration-300 ${
                  active ? "opacity-100" : "invisible translate-x-3 opacity-0"
                }`}
              >
                <span
                  className={`flex items-center justify-center gap-1 text-[10px] font-black tracking-widest uppercase ${theme.text}`}
                >
                  <Icon className="h-3 w-3" />
                  {tip.label}
                </span>
                <p className="text-balance text-xs font-bold leading-snug text-slate-800 sm:text-[13px] dark:text-zinc-200">
                  {tip.text.split(KEY_BITS).map((part, j) =>
                    j % 2 ? (
                      <span key={j} className={`font-black ${theme.text}`}>
                        {part}
                      </span>
                    ) : (
                      part
                    ),
                  )}
                </p>
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <button
            type="button"
            onClick={() => go(current + 1)}
            className={arrow}
            aria-label="Next tip"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {count > 1 && (
        <div className="mt-1 flex justify-center gap-1.5">
          {tips.map((tip, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              className="py-0.5"
              aria-label={`Show ${tip.label}`}
              aria-current={i === current}
            >
              <span
                className={`block h-1.5 overflow-hidden rounded-full bg-slate-300/60 transition-all dark:bg-zinc-700 ${
                  i === current ? "w-8" : "w-3.5"
                } ${theme.text}`}
              >
                {i === current && (
                  <span
                    onAnimationEnd={() => go(current + 1)}
                    style={{
                      animationPlayState: paused ? "paused" : "running",
                    }}
                    className="block h-full origin-left rounded-full bg-current motion-safe:animate-[tip-fill_7s_linear_forwards]"
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}