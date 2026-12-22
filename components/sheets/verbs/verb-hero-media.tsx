// components/sheets/verbs/verb-hero-media.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Play, RotateCcw, Volume2, X } from "lucide-react";

export interface HeroMediaSlide {
  id: string;
  label: string;
  tense: string;
  verbBase: string;
  meaning: string;
  exampleTarget: string;
  exampleNative: string;
  imageUrl?: string;
  videoUrl?: string;
  isLoadingImage?: boolean;
  rows: Array<{ id: string; subject: string; conjugation: string }>;
  accentClass: string;
  accentTextClass: string;
}

interface VerbHeroMediaProps {
  slides: HeroMediaSlide[];
  activeSlideIdx: number;
  maskClassName?: string;
  edgeFadeClassName?: string;
  onSpeakText: (text: string) => void;
}

type BeatPhase = "all" | "focus" | "hold";
type ModalStep =
  | { kind: "title" }
  | { kind: "slide"; idx: number }
  | { kind: "done" };

const joinPhrase = (subject = "", conjugation = "") => {
  const primary = subject.split("/")[0].trim();
  if (!primary) return conjugation.trim();
  return `${primary}${/['’]$/.test(primary) ? "" : " "}${conjugation.trim()}`;
};

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMatchingRowIdx(
  rows: HeroMediaSlide["rows"],
  exampleTarget: string,
): number {
  const normExample = (exampleTarget || "").toLowerCase().replace(/’/g, "'");
  if (!normExample || rows.length === 0) return 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const conj = (r.conjugation || "").trim().toLowerCase();
    const subj = (r.subject || "")
      .split("/")[0]
      .trim()
      .toLowerCase()
      .replace(/’/g, "'");
    if (!conj) continue;
    const joined = subj.endsWith("'") ? `${subj}${conj}` : `${subj} ${conj}`;
    const rx = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(joined)}(?![\\p{L}\\p{N}])`,
      "iu",
    );
    if (rx.test(normExample)) return i;
  }

  for (let i = 0; i < rows.length; i++) {
    const conj = (rows[i].conjugation || "").trim().toLowerCase();
    if (!conj) continue;
    const rx = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(conj)}(?![\\p{L}\\p{N}])`,
      "iu",
    );
    if (rx.test(normExample)) return i;
  }

  return 0;
}

export function VerbHeroMedia({
  slides,
  activeSlideIdx,
  onSpeakText,
}: VerbHeroMediaProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<ModalStep>({ kind: "title" });
  const [beatPhase, setBeatPhase] = useState<BeatPhase>("all");
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);

  const previewSlide = slides[activeSlideIdx] || slides[0];
  const modalSlide =
    modalStep.kind === "slide"
      ? slides[modalStep.idx] || slides[0]
      : slides[activeSlideIdx] || slides[0];

  const matchIdx = useMemo(
    () =>
      modalSlide
        ? findMatchingRowIdx(modalSlide.rows, modalSlide.exampleTarget)
        : 0,
    [modalSlide],
  );

  // Close modal on Escape
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  // Keep preview video playing cleanly when tab switches
  useEffect(() => {
    const vid = previewVideoRef.current;
    if (!vid || !previewSlide?.videoUrl) return;
    vid.currentTime = 0;
    vid.play().catch(() => {});
  }, [previewSlide?.videoUrl]);

  // Cinema modal storyboard runner: Title (1.5s) -> Slide 0 (4.5s) -> Slide 1 (4.5s) -> Done
  useEffect(() => {
    if (!modalOpen || !slides[0]) return;

    if (modalStep.kind === "title") {
      onSpeakText(slides[0].verbBase);
      const t = setTimeout(() => {
        setModalStep({ kind: "slide", idx: 0 });
      }, 1500);
      return () => clearTimeout(t);
    }

    if (modalStep.kind === "slide") {
      const s = slides[modalStep.idx];
      if (!s) {
        setModalStep({ kind: "done" });
        return;
      }

      setBeatPhase("all");
      if (s.exampleTarget) onSpeakText(s.exampleTarget);

      const b1 = setTimeout(() => setBeatPhase("focus"), 1100);
      const b2 = setTimeout(() => setBeatPhase("hold"), 2200);
      const next = setTimeout(() => {
        if (modalStep.idx + 1 < slides.length) {
          setModalStep({ kind: "slide", idx: modalStep.idx + 1 });
        } else {
          setModalStep({ kind: "done" });
        }
      }, 4600);

      return () => {
        clearTimeout(b1);
        clearTimeout(b2);
        clearTimeout(next);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, modalStep]);

  // Restart modal video on slide change
  useEffect(() => {
    const vid = modalVideoRef.current;
    if (!modalOpen || !vid || !modalSlide?.videoUrl) return;
    vid.currentTime = 0;
    vid.play().catch(() => {});
  }, [modalOpen, modalSlide?.videoUrl, modalStep]);

  if (!previewSlide) return null;

  const openTheater = () => {
    setModalStep({ kind: "title" });
    setModalOpen(true);
  };

  return (
    <>
      {/* CLEAN, UNOBSTRUCTED PREVIEW CARD (NO BLUR MASK, NO DUPLICATE SUBTITLE TEXT) */}
      <button
        type="button"
        onClick={openTheater}
        aria-label={`Watch ${previewSlide.verbBase} video intro`}
        className={`group/media relative block h-48 w-full overflow-hidden bg-slate-900 text-left focus:outline-none sm:h-full sm:min-h-[212px] ${
          previewSlide.isLoadingImage &&
          !previewSlide.imageUrl &&
          !previewSlide.videoUrl
            ? "animate-pulse"
            : ""
        }`}
      >
        {previewSlide.videoUrl ? (
          <video
            key={previewSlide.videoUrl}
            ref={previewVideoRef}
            src={previewSlide.videoUrl}
            poster={previewSlide.imageUrl}
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full object-cover object-center transition-transform duration-700 group-hover/media:scale-[1.03]"
          />
        ) : previewSlide.imageUrl ? (
          <img
            key={previewSlide.imageUrl}
            src={previewSlide.imageUrl}
            alt={previewSlide.exampleTarget}
            className="h-full w-full object-cover object-center transition-transform duration-700 group-hover/media:scale-[1.03]"
          />
        ) : null}

        {/* Minimal corner gradient solely for the Watch Intro pill */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/55 to-transparent" />

        {/* Subtle label pill top-left */}
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/50 px-2.5 py-1 text-[10px] font-black tracking-[0.14em] text-white uppercase backdrop-blur-md">
          <span
            className={`h-1.5 w-1.5 rounded-full ${previewSlide.accentClass}`}
          />
          <span>{previewSlide.label}</span>
        </span>

        {/* Clean Watch Intro CTA bottom-right */}
        <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-black text-slate-900 shadow-md backdrop-blur-md transition group-hover/media:scale-105 group-hover/media:bg-white">
          <Play className="h-3 w-3 fill-current" />
          <span>Watch Intro</span>
          <Maximize2 className="h-3 w-3 text-slate-400" />
        </span>
      </button>

      {/* FULL-SIZE 16:9 CINEMA MODAL */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewSlide.verbBase} video intro`}
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <style>{`
            @keyframes cinema-progress {
              from { transform: scaleX(0); }
              to { transform: scaleX(1); }
            }
          `}</style>

          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-slate-950 text-white shadow-2xl"
          >
            {/* Top Cinema Bar */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-2 w-2 rounded-full ${modalSlide.accentClass}`}
                />
                <span className="font-serif text-lg font-black italic text-white">
                  {modalSlide.verbBase}
                </span>
                {modalSlide.meaning && (
                  <span className="text-xs font-medium text-white/55">
                    — {modalSlide.meaning}
                  </span>
                )}
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-white/80 uppercase">
                  {modalStep.kind === "title"
                    ? modalSlide.tense
                    : modalSlide.label}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {slides.length > 1 && (
                  <div className="hidden items-center gap-1 rounded-full bg-white/10 p-0.5 sm:flex">
                    {slides.map((s, idx) => {
                      const active =
                        modalStep.kind === "slide" && modalStep.idx === idx;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setModalStep({ kind: "slide", idx })}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase transition ${
                            active
                              ? "bg-white text-slate-950"
                              : "text-white/70 hover:text-white"
                          }`}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close video"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 16:9 Stage */}
            <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
              {modalStep.kind === "title" ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-8 text-center">
                  <span className="text-xs font-black tracking-[0.25em] text-white/50 uppercase">
                    Spoon Academy • {modalSlide.tense}
                  </span>
                  <h3 className="mt-3 font-serif text-6xl font-black italic tracking-tight text-white sm:text-7xl">
                    {modalSlide.verbBase}
                  </h3>
                  <div
                    className={`my-4 h-1 w-14 rounded-full ${modalSlide.accentClass}`}
                  />
                  {modalSlide.meaning && (
                    <p className="text-lg font-medium italic text-white/75">
                      {modalSlide.meaning}
                    </p>
                  )}
                </div>
              ) : modalSlide.videoUrl ? (
                <video
                  key={modalSlide.videoUrl}
                  ref={modalVideoRef}
                  src={modalSlide.videoUrl}
                  poster={modalSlide.imageUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover object-center"
                />
              ) : modalSlide.imageUrl ? (
                <img
                  src={modalSlide.imageUrl}
                  alt={modalSlide.exampleTarget}
                  className="h-full w-full object-cover object-center"
                />
              ) : null}

              {/* Progress hairline */}
              {modalStep.kind !== "done" && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/15">
                  <div
                    key={
                      modalStep.kind === "slide"
                        ? `slide-${modalStep.idx}`
                        : "title"
                    }
                    style={{
                      animation: `cinema-progress ${
                        modalStep.kind === "title" ? "1.5s" : "4.6s"
                      } linear forwards`,
                    }}
                    className={`h-full origin-left ${modalSlide.accentClass}`}
                  />
                </div>
              )}
            </div>

            {/* Dedicated Subtitle + Conjugation Dock BELOW the video (never blocks artwork) */}
            <div className="flex flex-col gap-3 bg-slate-950 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1.5">
                {modalSlide.rows.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {modalSlide.rows.slice(0, 3).map((row, idx) => {
                      const isMatch = idx === matchIdx;
                      const spotlighted =
                        modalStep.kind === "done"
                          ? isMatch
                          : isMatch && beatPhase !== "all";
                      return (
                        <span
                          key={row.id}
                          className={`rounded-lg px-2.5 py-0.5 font-serif text-sm italic transition-all duration-300 ${
                            spotlighted
                              ? "bg-white font-black text-slate-950 scale-105"
                              : "bg-white/10 font-semibold text-white/60"
                          }`}
                        >
                          {joinPhrase(row.subject, row.conjugation)}
                        </span>
                      );
                    })}
                  </div>
                )}

                <p className="font-serif text-lg font-bold text-white sm:text-xl">
                  “{modalSlide.exampleTarget}”
                </p>
                {modalSlide.exampleNative && (
                  <p className="text-xs font-medium text-white/60 sm:text-sm">
                    {modalSlide.exampleNative}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSpeakText(modalSlide.exampleTarget)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-black text-white transition hover:bg-white/20"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Hear</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalStep({ kind: "title" })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-black text-slate-950 transition hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}