// components/sheets/sheet-card.tsx
"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Flame,
  Loader2,
  Lock,
  Scroll,
} from "lucide-react";
import type { UserSheets } from "@/app/actions/spoon-sheet-actions";
import { Reveal } from "@/components/ui/misc/reveal";

export type EnrichedSheetItem = UserSheets[number] & {
  coverImages?: string[];
};

const CARD_IMAGE_MASK =
  "[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_30%,black_75%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_30%,black_75%)]";

export function SheetCard({
  sheet,
  idx,
  userResult,
  isCompleted,
  isLockedByPrev,
  delay = 0,
}: {
  sheet: EnrichedSheetItem;
  idx: number;
  userResult: any;
  isCompleted: boolean;
  isLockedByPrev: boolean;
  delay?: number;
}) {
  const isReady = sheet.status === "READY";
  const isPending = sheet.status === "PENDING";
  const pageCount = sheet.pageKeys?.length || 2;
  const coverUrl = sheet.coverImages?.[0] || null;

  const resultObj = (userResult?.result ?? {}) as {
    photoScore?: number;
    photoTotal?: number;
    digitalScore?: number;
    digitalTotal?: number;
    score?: number;
    total?: number;
  };
  const dispScore =
    resultObj.photoScore ?? resultObj.digitalScore ?? resultObj.score;
  const dispTotal =
    resultObj.photoTotal ?? resultObj.digitalTotal ?? resultObj.total;

  const href =
    isReady && !isLockedByPrev ? `/sheets/${sheet.id}` : "#";

  return (
    <Reveal y={18} delay={delay}>
      <Link
        href={href}
        onClick={(e) => {
          if (!isReady || isLockedByPrev) e.preventDefault();
        }}
        className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-b-[5px] p-4 text-white transition-all duration-200 ${
          isLockedByPrev
            ? "cursor-not-allowed border-slate-700 border-b-slate-900 bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900 opacity-80"
            : "border-blue-400/50 border-b-indigo-950/70 bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-800 shadow-[0_8px_20px_rgba(37,99,235,0.22),inset_0_1px_0_rgba(255,255,255,0.28)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5"
        }`}
      >
        {/* Right-Side Masked Artwork (Matches Milestone Card look) */}
        {coverUrl && (
          <div
            className={`pointer-events-none absolute inset-y-0 right-0 w-[58%] overflow-hidden ${CARD_IMAGE_MASK}`}
          >
            <img
              src={coverUrl}
              alt={sheet.title}
              className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                isLockedByPrev ? "opacity-25 grayscale" : "opacity-65"
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-700/85 via-indigo-800/45 to-slate-950/35" />
          </div>
        )}

        {/* Top Row: Left 3D Icon + Title/Meta + Right Status Pill */}
        <div className="relative z-10 flex items-center gap-3.5">
          {/* Left 3D Icon Tile */}
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-b-4 shadow-sm ${
              isCompleted
                ? "border-emerald-700 bg-gradient-to-b from-emerald-300 to-emerald-500 text-slate-950"
                : isLockedByPrev
                  ? "border-slate-900 bg-slate-800 text-slate-400"
                  : "border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
            }`}
          >
            {isCompleted ? (
              <Check className="h-6 w-6 stroke-[3]" />
            ) : isLockedByPrev ? (
              <Lock className="h-5 w-5" />
            ) : isPending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Scroll className="h-5 w-5 stroke-[2.5]" />
            )}
          </div>

          {/* Center Title & Subtitle */}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-black tracking-tight text-white drop-shadow-2xs">
              {sheet.title}
            </h3>
            <p className="mt-0.5 truncate text-xs font-bold text-sky-100/90">
              Sheet #{idx + 1} • {pageCount} Pages
              {typeof dispScore === "number" && typeof dispTotal === "number"
                ? ` • ${dispScore}/${dispTotal}`
                : ""}
            </p>
          </div>

          {/* Right Status Pill (Like "DONE ✓" on your Milestone Cards) */}
          <div className="shrink-0">
            {isCompleted ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/50 bg-emerald-500 px-3 py-1 text-[11px] font-black tracking-wider text-slate-950 uppercase shadow-sm">
                <span>DONE</span>
                <Check className="h-3 w-3 stroke-[3]" />
              </span>
            ) : isPending ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/20 px-3 py-1 text-[11px] font-black text-amber-200 uppercase backdrop-blur-xs">
                <span>BAKING</span>
              </span>
            ) : isLockedByPrev ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-900/70 px-3 py-1 text-[11px] font-black text-slate-400 uppercase">
                <span>LOCKED</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-gradient-to-b from-amber-300 to-orange-500 px-3 py-1 text-[11px] font-black tracking-wider text-slate-950 uppercase shadow-sm">
                <span>START</span>
                <ArrowRight className="h-3 w-3 stroke-[3]" />
              </span>
            )}
          </div>
        </div>

        {/* Bottom Row: Target Verb Badges + Action Link */}
        <div className="relative z-10 mt-3.5 flex items-center justify-between gap-2 border-t border-white/15 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {sheet.targets?.map((target) => (
              <span
                key={target}
                className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-slate-950/35 px-2.5 py-0.5 text-[11px] font-black text-amber-200 backdrop-blur-xs"
              >
                <Flame className="h-3 w-3 fill-amber-300 text-amber-300" />
                {target}
              </span>
            ))}
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-white/90 transition group-hover:translate-x-0.5 group-hover:text-amber-200">
            <span>{isCompleted ? "Review Sheet" : "Open Sheet"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </Link>
    </Reveal>
  );
}