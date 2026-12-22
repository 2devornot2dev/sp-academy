// components/sheets/verbs/verb-hero-media.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Play, X } from "lucide-react";

export interface HeroMediaSlide {
  id: string;
  label: string; // e.g. "Singulier" | "Pluriel"
  tense: string;
  verbBase: string;
  meaning: string;
  exampleTarget: string;
  exampleNative: string;
  imageUrl?: string;
  videoUrl?: string;
  isLoadingImage?: boolean;
  rows: Array<{ id: string; subject: string; conjugation: string }>;
  accentClass: string; // e.g. "bg-sky-400" | "bg-purple-400"
  accentTextClass: string; // e.g. "text-sky-200" | "text-purple-200"
}

interface VerbHeroMediaProps {
  slides: HeroMediaSlide[];
  activeSlideIdx: number;
  maskClassName: string;
  edgeFadeClassName: string;
  onSpeakText: (text: string) => void;
}

type BeatPhase = "all" | "focus" | "hold";
type IntroStep =
  | { kind: "idle" }
  | { kind: "title" }
  | { kind: "slide"; idx: number };

const joinPhrase = (subject = "", conjugation = "") => {
  const primary = subject.split("/")[0].trim();
  if (!primary) return conjugation.trim();
  return `${primary}${/['’]$/.test(primary) ? "" : " "}${conjugation.trim()}`;
};

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Finds which conjugation row is actually used in the slide's example sentence. */
function findMatchingRowIdx(
  rows: HeroMediaSlide["rows"],
  exampleTarget: string,
): number {
  const normExample = (exampleTarget || "").toLowerCase().replace(/’/g, "'");
  if (!normExample || rows.length === 0) return 0;

  // 1. Prefer exact subject + conjugation match (handles elisions like "J'ai" cleanly)
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const conj = (r.conjugation || "").trim().toLowerCase();
    const subj = (r.subject || "").split("/")[0].trim().toLowerCase().replace(/’/g, "'");
    if (!conj) continue;
    const joined = subj.endsWith("'") ? `${subj}${conj}` : `${subj} ${conj}`;
    const rx = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(joined)}(?![\\p{L}\\p{N}])`, "iu");
    if (rx.test(normExample)) return i;
  }

  // 2. Fallback: exact conjugation token match (won't confuse "es" with "est")
  for (let i = 0; i < rows.length; i++) {
    const conj = (rows[i].conjugation || "").trim().toLowerCase();
    if (!conj) continue;
    const rx = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(conj)}(?![\\p{L}\\p{N}])`, "iu");
    if (rx.test(normExample)) return i;
  }

  return 0;
}

export function VerbHeroMedia({
  slides,
  activeSlideIdx,
  maskClassName,
  edgeFadeClassName,
  onSpeakText,
}: VerbHeroMediaProps) {
  const [introStep, setIntroStep] = useState<IntroStep>({ kind: "idle" });
  const [beatPhase, setBeatPhase] = useState<BeatPhase>("all");
  const [cycleTick, setCycleTick] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const isPlayingIntro = introStep.kind !== "idle";
  const currentIdx =
    introStep.kind === "slide" ? introStep.idx : activeSlideIdx;
  const slide = slides[currentIdx] || slides[0];

  const hasAnyVideo = slides.some((s) => Boolean(s.videoUrl));
  const matchIdx = useMemo(
    () =>
      slide ? findMatchingRowIdx(slide.rows, slide.exampleTarget) : 0,
    [slide],
  );

  // Stop intro if the user switches tabs
  useEffect(() => {
    setIntroStep({ kind: "idle" });
  }, [activeSlideIdx]);

  // Choreographed conjugation beat cycle: all (0-1.4s) -> focus (1.4-2.8s) -> hold (2.8-5.2s)
  useEffect(() => {
    if (!slide || introStep.kind === "title") return;

    setBeatPhase("all");
    const t1 = setTimeout(() => setBeatPhase("focus"), 1400);
    const t2 = setTimeout(() => setBeatPhase("hold"), 2700);
    const t3 =
      introStep.kind === "idle"
        ? setTimeout(() => setCycleTick((c) => c + 1), 5400)
        : undefined;

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (t3) clearTimeout(t3);
    };
  }, [slide?.id, introStep.kind, cycleTick]);

  // Curated 10s intro sequence runner (Title -> Slide 0 -> Slide 1 -> idle)
  useEffect(() => {
    if (introStep.kind === "idle" || !slides[0]) return;

    if (introStep.kind === "title") {
      onSpeakText(slides[0].verbBase);
      const t = setTimeout(() => {
        setIntroStep({ kind: "slide", idx: 0 });
      }, 1500);
      return () => clearTimeout(t);
    }

    const idx = introStep.idx;
    const s = slides[idx];
    if (!s) {
      setIntroStep({ kind: "idle" });
      return;
    }

    if (s.exampleTarget) {
      onSpeakText(s.exampleTarget);
    }

    const nextIdx = idx + 1;
    const t = setTimeout(() => {
      if (nextIdx < slides.length) {
        setIntroStep({ kind: "slide", idx: nextIdx });
      } else {
        setIntroStep({ kind: "idle" });
      }
    }, 4300);

    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introStep]);

  // Ensure silent video smoothly restarts when switching slides
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !slide?.videoUrl) return;
    vid.currentTime = 0;
    vid.play().catch(() => {});
  }, [slide?.videoUrl, introStep.kind === "slide" ? introStep.idx : -1]);

  if (!slide) return null;

  const displayedRows = slide.rows.slice(0, 3);
  const progressDuration =
    introStep.kind === "title"
      ? "1.5s"
      : introStep.kind === "slide"
        ? "4.3s"
        : "5.4s";

  return (
    <div
      className={`relative h-52 w-full overflow-hidden bg-slate-900 sm:absolute sm:inset-y-0 sm:right-0 sm:h-auto sm:w-[46%] ${maskClassName} ${
        slide.isLoadingImage && !slide.imageUrl && !slide.videoUrl
          ? "animate-pulse"
          : ""
      }`}
    >
      <style>{`
        @keyframes hero-kenburns {
          0% { transform: scale(1.0); }
          100% { transform: scale(1.06); }
        }
        @keyframes hero-progress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      `}</style>

      {/* TITLE FRAME (0.0 - 1.5s inside the exact hero space) */}
      {introStep.kind === "title" ? (
        <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 text-center text-white sm:pl-14">
          <span className="text-[10px] font-black tracking-[0.22em] text-white/50 uppercase">
            Spoon Academy &bull; {slide.tense}
          </span>
          <h3 className="mt-2 font-serif text-4xl font-black italic tracking-tight text-white sm:text-5xl">
            {slide.verbBase}
          </h3>
          <div className={`my-2.5 h-0.5 w-10 rounded-full opacity-80 ${slide.accentClass}`} />
          {slide.meaning && (
            <p className="text-sm font-medium italic text-white/75">
              {slide.meaning}
            </p>
          )}
        </div>
      ) : (
        <>
          {/* BASE MEDIA: Looping silent .mp4 (with PNG poster) or fallback <img> */}
          {slide.videoUrl ? (
            <video
              key={slide.videoUrl}
              ref={videoRef}
              src={slide.videoUrl}
              poster={slide.imageUrl}
              autoPlay
              muted
              loop
              playsInline
              style={{ animation: "hero-kenburns 5.4s ease-out infinite alternate" }}
              className="h-full w-full object-cover object-center"
            />
          ) : slide.imageUrl ? (
            <img
              key={slide.imageUrl}
              src={slide.imageUrl}
              alt={slide.exampleTarget}
              style={{ animation: "hero-kenburns 5.4s ease-out infinite alternate" }}
              className="h-full w-full object-cover object-center"
            />
          ) : null}

          {/* Subtle bottom cinema scrim so floating type is effortless to read */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />
          {/* Subtle top scrim for micro-label legibility */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-slate-950/40 to-transparent" />

          {/* Desktop left-edge feather into hero card */}
          <div
            className={`pointer-events-none hidden sm:absolute sm:inset-y-0 sm:left-0 sm:block sm:w-16 sm:bg-gradient-to-r ${edgeFadeClassName}`}
          />
          {/* Mobile bottom soft edge */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-white/10 to-transparent sm:hidden" />

          {/* CHOREOGRAPHED CONJUGATION OVERLAY (All 3 -> non-matching fade out -> hero stays & scales) */}
          {displayedRows.length > 0 && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3.5 z-10 flex flex-col items-end sm:right-4 sm:bottom-4 sm:left-16">
              <div className="relative flex w-full items-center justify-end">
                {/* 3-form sequence that smoothly spotlights the matching verb */}
                <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                  {displayedRows.map((row, idx) => {
                    const isMatch = idx === matchIdx;
                    const label = joinPhrase(row.subject, row.conjugation);
                    const fadedOut = !isMatch && beatPhase !== "all";
                    const spotlighted = isMatch && beatPhase !== "all";

                    return (
                      <span
                        key={row.id}
                        className={`inline-flex items-baseline gap-1 font-serif italic drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] transition-all duration-700 ease-out ${
                          fadedOut
                            ? "max-w-0 -translate-y-1 scale-90 overflow-hidden opacity-0"
                            : spotlighted
                              ? "max-w-[200px] translate-y-0 scale-110 text-xl font-black text-white opacity-100 sm:text-2xl"
                              : "max-w-[160px] translate-y-0 scale-100 text-sm font-bold text-white/85 opacity-100 sm:text-base"
                        }`}
                      >
                        <span
                          className={
                            spotlighted
                              ? "underline decoration-2 underline-offset-4 decoration-white/80"
                              : ""
                          }
                        >
                          {label}
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Tiny meaning whisper appears cleanly during hold */}
              {beatPhase === "hold" && slide.exampleNative && (
                <p className="mt-1 max-w-full truncate text-[11px] font-semibold tracking-wide text-white/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] transition-opacity duration-500">
                  {slide.exampleNative}
                </p>
              )}
            </div>
          )}
        </>
      )}

      {/* TOP BAR: Subtle label + SPOON mark + Intro / Skip control */}
      <div className="absolute inset-x-3 top-2.5 z-20 flex items-center justify-between gap-2 sm:left-14">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/35 px-2.5 py-0.5 text-[9px] font-black tracking-[0.16em] text-white/90 uppercase backdrop-blur-sm">
          <span className={`h-1.5 w-1.5 rounded-full ${slide.accentClass}`} />
          <span>
            {introStep.kind === "title"
              ? "Intro"
              : `${slide.label}`}
          </span>
        </span>

        {isPlayingIntro ? (
          <button
            type="button"
            onClick={() => setIntroStep({ kind: "idle" })}
            className="inline-flex items-center gap-1 rounded-full bg-slate-950/55 px-2.5 py-1 text-[10px] font-black text-white backdrop-blur-md transition hover:bg-slate-950/75"
          >
            <X className="h-3 w-3" />
            <span>Skip</span>
          </button>
        ) : hasAnyVideo ? (
          <button
            type="button"
            onClick={() => setIntroStep({ kind: "title" })}
            className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-black text-slate-800 shadow-xs backdrop-blur-md transition hover:bg-white"
            title="Play verb intro"
          >
            <Play className="h-2.5 w-2.5 fill-current" />
            <span>Intro</span>
          </button>
        ) : null}
      </div>

      {/* Hairline bottom progress bar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[2.5px] bg-white/20">
        <div
          key={`${slide.id}-${introStep.kind}-${cycleTick}`}
          style={{
            animation: `hero-progress ${progressDuration} linear forwards`,
          }}
          className={`h-full origin-left ${slide.accentClass}`}
        />
      </div>
    </div>
  );
}