"use client";

import Link from "next/link";
import { Flame, GraduationCap, Shield } from "lucide-react";
import {
  GRADUATION_CTA,
  HERO_BUTTON,
  IMAGE_PANEL_MASK,
} from "./hero-card-shared";

type FinalHardHeroCardProps = {
  finalGraduationId?: string | null;
  imageUrl?: string | null;
  onSwitchTrack?: (track: "STANDARD" | "HARD") => void;
};

export function FinalHardHeroCard({
  finalGraduationId = null,
  imageUrl = null,
  onSwitchTrack,
}: FinalHardHeroCardProps) {
  const graduationHref = finalGraduationId
    ? `/foundation/graduation/${finalGraduationId}`
    : null;

  return (
    <div className="group relative overflow-hidden rounded-3xl border-b-[6px] border-rose-950/45 bg-gradient-to-b from-rose-600 via-red-600 to-amber-600 text-white shadow-[0_12px_32px_rgba(225,29,72,0.34),inset_0_2px_0_rgba(255,255,255,0.3)] md:bg-gradient-to-br md:from-rose-600 md:via-red-600 md:to-amber-600">
      {/* Ambient glows */}
      <div className="pointer-events-none absolute -top-20 -right-12 hidden h-64 w-64 rounded-full bg-amber-300/30 blur-3xl animate-pulse motion-reduce:animate-none md:block" />
      <div
        className="pointer-events-none absolute -bottom-20 left-10 hidden h-56 w-56 rounded-full bg-fuchsia-400/25 blur-3xl animate-pulse motion-reduce:animate-none md:block"
        style={{ animationDelay: "1.2s" }}
      />

      {/* Mobile clean top banner (when imageUrl is set) */}
      {imageUrl && (
        <div className="relative h-44 w-full overflow-hidden md:hidden">
          <img
            src={imageUrl}
            alt="Hard Mode Caught Up"
            className="h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-rose-600 via-rose-600/40 to-transparent" />
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-slate-950/55 px-2.5 py-1 text-[10px] font-black tracking-wide text-white uppercase backdrop-blur-md">
            <Flame className="h-3 w-3 fill-amber-300 text-amber-200" />
            Hard Mode Caught Up
          </span>
        </div>
      )}

      {/* Desktop right-side masked artwork (when imageUrl is set) */}
      {imageUrl && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[60%] overflow-hidden md:block ${IMAGE_PANEL_MASK}`}
        >
          <img
            src={imageUrl}
            alt="Hard Mode Caught Up"
            className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-rose-800/45 via-red-800/15 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />
        </div>
      )}

      <div
        className={`relative z-10 flex flex-col justify-between gap-5 p-5 sm:gap-7 sm:p-9 ${
          imageUrl ? "pt-2 md:pt-9" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-6">
          <div className="max-w-xl">
            <div
              className={`${
                imageUrl ? "hidden md:flex" : "flex"
              } flex-wrap items-center gap-2`}
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] font-black tracking-wide text-white uppercase backdrop-blur-md sm:text-xs">
                <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-200" />
                Hard Mode Caught Up
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/40 bg-amber-400/20 px-3 py-1 text-[11px] font-extrabold text-amber-100 backdrop-blur-md sm:text-xs">
                Parts IV–VI
              </span>
            </div>

            <h2
              className={`${
                imageUrl ? "mt-1 md:mt-4" : "mt-4"
              } text-2xl font-black tracking-tight text-white drop-shadow-xs sm:text-4xl`}
            >
              Every Unlocked Hard Unit Conquered!
            </h2>
            <p className="mt-2 max-w-lg text-xs font-medium leading-relaxed text-white/90 sm:text-base">
              Complete your next milestone on the Standard Track to mirror and
              unlock more Hard Mode Spoons, or stay sharp in a live 3-minute AI
              voice session.
            </p>
          </div>

          {/* Fallback Flame Crest (shown only when imageUrl is not set) */}
          {!imageUrl && (
            <div
              aria-hidden="true"
              className="relative hidden h-36 w-36 shrink-0 items-center justify-center md:flex"
            >
              <span className="pointer-events-none absolute h-24 w-24 rounded-full bg-amber-300/35 animate-pulse-ring motion-reduce:animate-none" />
              <div className="relative flex h-30 w-30 flex-col items-center justify-center rounded-[2rem] border-2 border-b-[5px] border-amber-200/70 border-b-orange-800 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-xl animate-[float_4.5s_ease-in-out_infinite] motion-reduce:animate-none">
                <Flame className="h-12 w-12 fill-rose-600 text-rose-700 drop-shadow-xs" />
                <span className="mt-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-rose-700 uppercase">
                  IV – VI
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-white/25 pt-4 sm:pt-5">
          <div className="flex items-center gap-2 text-xs font-bold text-white/95">
            <Shield className="h-4 w-4 text-amber-200" />
            <span>Switch tracks anytime from your Learning Hub</span>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            {graduationHref && (
              <Link href={graduationHref} className={GRADUATION_CTA}>
                <GraduationCap className="h-4 w-4" />
                <span>View Final Graduation</span>
              </Link>
            )}

            {onSwitchTrack && (
              <button
                type="button"
                onClick={() => onSwitchTrack("STANDARD")}
                className={`${HERO_BUTTON} border-blue-900 text-blue-700 shadow-rose-950/25 hover:bg-sky-50`}
              >
                <Shield className="h-4 w-4" />
                <span>Back to Standard Track</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}