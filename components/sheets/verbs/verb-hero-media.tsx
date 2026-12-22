// components/sheets/verbs/verb-hero-media.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, RotateCcw, Volume2, X } from "lucide-react";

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
  syncedRowId?: string | null;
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
  syncedRowId,
  onSpeakText,
}: VerbHeroMediaProps) {
  const [showInlineIntro, setShowInlineIntro] = useState(true);
  const [introRunId, setIntroRunId] = useState(0);
  const [beatPhase, setBeatPhase] = useState<BeatPhase>("all");
  const [cycleTick, setCycleTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<ModalStep>({ kind: "title" });
  const [modalBeat, setModalBeat] = useState<BeatPhase>("all");

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);

  const previewSlide = slides[activeSlideIdx] || slides[0];
  const modalSlide =
    modalStep.kind === "slide"
      ? slides[modalStep.idx] || slides[0]
      : slides[activeSlideIdx] || slides[0];

  const defaultMatchIdx = useMemo(
    () =>
      previewSlide
        ? findMatchingRowIdx(previewSlide.rows, previewSlide.exampleTarget)
        : 0,
    [previewSlide],
  );

  const modalMatchIdx = useMemo(
    () =>
      modalSlide
        ? findMatchingRowIdx(modalSlide.rows, modalSlide.exampleTarget)
        : 0,
    [modalSlide],
  );

  const previewRows = previewSlide?.rows.slice(0, 3) ?? [];
  const activeSpotlightIdx = useMemo(() => {
    if (syncedRowId) {
      const idx = previewRows.findIndex((r) => r.id === syncedRowId);
      if (idx >= 0) return idx;
    }
    return defaultMatchIdx;
  }, [syncedRowId, previewRows, defaultMatchIdx]);

  // 1. Auto-play the 1.8s text intro right over the video on mount / slide switch / replay
  useEffect(() => {
    if (!previewSlide) return;
    setShowInlineIntro(true);
    const t = setTimeout(() => {
      setShowInlineIntro(false);
      setCycleTick((c) => c + 1);
    }, 1800);
    return () => clearTimeout(t);
  }, [previewSlide?.id, introRunId]);

  // 2. Choreographed moving lower-third loop: all -> focus -> hold -> repeat
  useEffect(() => {
    if (!previewSlide || showInlineIntro) return;

    setBeatPhase("all");
    const t1 = setTimeout(() => setBeatPhase("focus"), 1400);
    const t2 = setTimeout(() => setBeatPhase("hold"), 2700);
    const t3 = setTimeout(() => setCycleTick((c) => c + 1), 5400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [previewSlide?.id, showInlineIntro, cycleTick, syncedRowId]);

  // Restart preview video cleanly on slide change
  useEffect(() => {
    const vid = previewVideoRef.current;
    if (!vid || !previewSlide?.videoUrl) return;
    vid.currentTime = 0;
    vid.play().catch(() => {});
  }, [previewSlide?.videoUrl]);

  // Close modal on Escape
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  // Cinema modal runner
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

      setModalBeat("all");
      if (s.exampleTarget) onSpeakText(s.exampleTarget);

      const b1 = setTimeout(() => setModalBeat("focus"), 1100);
      const b2 = setTimeout(() => setModalBeat("hold"), 2200);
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

  useEffect(() => {
    const vid = modalVideoRef.current;
    if (!modalOpen || !vid || !modalSlide?.videoUrl) return;
    vid.currentTime = 0;
    vid.play().catch(() => {});
  }, [modalOpen, modalSlide?.videoUrl, modalStep]);

  if (!previewSlide) return null;

  const replayInlineWithAudio = () => {
    setIntroRunId((n) => n + 1);
    onSpeakText(previewSlide.verbBase);
  };

  const openTheater = () => {
    setModalStep({ kind: "title" });
    setModalOpen(true);
  };

  return (
    <>
      {/* LOCKED-HEIGHT VIDEO STAGE WITH AUTO TEXT INTRO + MOVING LOWER-THIRD OVERLAY */}
      <div
        className={`group/media relative h-56 w-full overflow-hidden bg-slate-900 sm:h-full ${
          previewSlide.isLoadingImage &&
          !previewSlide.imageUrl &&
          !previewSlide.videoUrl
            ? "animate-pulse"
            : ""
        }`}
      >
        <style>{`
          @keyframes hero-progress {
            from { transform: scaleX(0); }
            to { transform: scaleX(1); }
          }
          @keyframes hero-intro-fade {
            0% { opacity: 0; transform: translateY(8px) scale(0.97); }
            18% { opacity: 1; transform: translateY(0) scale(1); }
            82% { opacity: 1; transform: translateY(0) scale(1); }
            100% { opacity: 0; transform: translateY(-4px) scale(1.02); }
          }
          @keyframes hero-phrase-in {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>

        {/* Base video / fallback image pinned with absolute inset-0 so it never clips */}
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
            className="absolute inset-0 h-full w-full object-cover object-[50%_52%]"
          />
        ) : previewSlide.imageUrl ? (
          <img
            key={previewSlide.imageUrl}
            src={previewSlide.imageUrl}
            alt={previewSlide.exampleTarget}
            className="absolute inset-0 h-full w-full object-cover object-[50%_52%]"
          />
        ) : null}

        {/* Top & bottom cinema scrims */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-slate-950/55 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />

        {/* AUTO-PLAYING TEXT INTRO OVERLAY (0.0s – 1.8s on load & Replay) */}
        {showInlineIntro && (
          <div
            key={`intro-${previewSlide.id}-${introRunId}`}
            style={{ animation: "hero-intro-fade 1.8s ease-out forwards" }}
            className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/75 px-6 text-center backdrop-blur-[2px]"
          >
            <span className="text-[10px] font-black tracking-[0.22em] text-white/60 uppercase">
              {previewSlide.tense} • {previewSlide.label}
            </span>
            <h3 className="mt-1.5 font-serif text-4xl font-black italic tracking-tight text-white drop-shadow-md sm:text-5xl">
              {previewSlide.verbBase}
            </h3>
            <div
              className={`my-2.5 h-0.5 w-12 rounded-full ${previewSlide.accentClass}`}
            />
            {previewSlide.meaning && (
              <p className="text-sm font-semibold italic text-white/80">
                {previewSlide.meaning}
              </p>
            )}
          </div>
        )}

        {/* TOP BAR: Group badge + Replay Intro + Fullscreen Expand */}
        <div className="absolute inset-x-3 top-2.5 z-30 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/55 px-2.5 py-0.5 text-[10px] font-black tracking-[0.14em] text-white uppercase backdrop-blur-md">
            <span
              className={`h-1.5 w-1.5 rounded-full ${previewSlide.accentClass}`}
            />
            <span>{previewSlide.label}</span>
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={replayInlineWithAudio}
              title="Replay text intro with audio"
              className="inline-flex items-center gap-1 rounded-full bg-slate-950/55 px-2.5 py-1 text-[10px] font-black text-white backdrop-blur-md transition hover:bg-slate-950/80"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={openTheater}
              title="Open theater view"
              aria-label="Open theater view"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-xs backdrop-blur-md transition hover:scale-105 hover:bg-white"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* MOVING CHOREOGRAPHED OVERLAY TEXT (all -> focus spotlight -> French sentence glides in) */}
        {!showInlineIntro && previewRows.length > 0 && (
          <div className="pointer-events-none absolute inset-x-4 bottom-3.5 z-10 flex flex-col items-end text-right">
            <div className="flex flex-wrap items-baseline justify-end gap-x-3.5 gap-y-1">
              {previewRows.map((row, idx) => {
                const isMatch = idx === activeSpotlightIdx;
                const label = joinPhrase(row.subject, row.conjugation);
                const fadedOut = !isMatch && beatPhase !== "all";
                const spotlighted = isMatch && beatPhase !== "all";

                return (
                  <span
                    key={row.id}
                    className={`inline-block font-serif italic drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] transition-all duration-700 ease-out ${
                      fadedOut
                        ? "max-w-0 -translate-y-1 scale-90 overflow-hidden opacity-0"
                        : spotlighted
                          ? "max-w-[220px] translate-y-0 scale-110 text-2xl font-black text-white opacity-100 sm:text-[26px]"
                          : "max-w-[160px] translate-y-0 scale-100 text-sm font-bold text-white/85 opacity-100 sm:text-base"
                    }`}
                  >
                    <span
                      className={
                        spotlighted
                          ? "border-b-2 border-white/90 pb-0.5"
                          : ""
                      }
                    >
                      {label}
                    </span>
                  </span>
                );
              })}
            </div>

            {beatPhase === "hold" && previewSlide.exampleTarget && (
              <p
                key={`phrase-${previewSlide.id}-${cycleTick}`}
                style={{ animation: "hero-phrase-in 0.45s ease-out forwards" }}
                className="mt-1 max-w-full truncate font-serif text-xs font-bold text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] sm:text-[13px]"
              >
                “{previewSlide.exampleTarget}”
              </p>
            )}
          </div>
        )}

        {/* Hairline bottom progress bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[3px] bg-white/20">
          <div
            key={`${previewSlide.id}-${showInlineIntro ? `intro-${introRunId}` : `loop-${cycleTick}`}`}
            style={{
              animation: `hero-progress ${showInlineIntro ? "1.8s" : "5.4s"} linear forwards`,
            }}
            className={`h-full origin-left ${previewSlide.accentClass}`}
          />
        </div>
      </div>

      {/* FULL-SIZE 16:9 CINEMA MODAL */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewSlide.verbBase} video intro`}
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-slate-950 text-white shadow-2xl"
          >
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
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
              ) : modalSlide.imageUrl ? (
                <img
                  src={modalSlide.imageUrl}
                  alt={modalSlide.exampleTarget}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
              ) : null}

              {modalStep.kind !== "done" && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/15">
                  <div
                    key={
                      modalStep.kind === "slide"
                        ? `slide-${modalStep.idx}`
                        : "title"
                    }
                    style={{
                      animation: `hero-progress ${
                        modalStep.kind === "title" ? "1.5s" : "4.6s"
                      } linear forwards`,
                    }}
                    className={`h-full origin-left ${modalSlide.accentClass}`}
                  />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 bg-slate-950 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1.5">
                {modalSlide.rows.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {modalSlide.rows.slice(0, 3).map((row, idx) => {
                      const isMatch = idx === modalMatchIdx;
                      const spotlighted =
                        modalStep.kind === "done"
                          ? isMatch
                          : isMatch && modalBeat !== "all";
                      return (
                        <span
                          key={row.id}
                          className={`rounded-lg px-2.5 py-0.5 font-serif text-sm italic transition-all duration-300 ${
                            spotlighted
                              ? "scale-105 bg-white font-black text-slate-950"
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