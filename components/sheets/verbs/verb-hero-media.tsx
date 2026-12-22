// components/sheets/verbs/verb-hero-media.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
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
  syncedRowId?: string | null;
  onSpeakText: (text: string) => void;
}

type StagePhase = "intro" | "playing" | "ended";
type CaptionBeat = "all" | "focus" | "sentence";

const FILM_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const INTRO_DURATION_MS = 2000;
const IMAGE_PLAY_DURATION_MS = 5200;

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

function beatFromProgress(progress: number): CaptionBeat {
  if (progress < 0.28) return "all";
  if (progress < 0.56) return "focus";
  return "sentence";
}

interface IntroOverlayProps {
  slide: HeroMediaSlide;
  compact?: boolean;
}

function EditorialIntroOverlay({ slide, compact = false }: IntroOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.45, ease: FILM_EASE }}
      className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-[#09090b] px-6 text-center"
    >
      {/* Subtle blurred poster whisper behind the title card */}
      {slide.imageUrl && (
        <motion.img
          src={slide.imageUrl}
          alt=""
          aria-hidden="true"
          initial={{ scale: 1.08, opacity: 0 }}
          animate={{ scale: 1.02, opacity: 0.22 }}
          transition={{ duration: 1.6, ease: FILM_EASE }}
          className="absolute inset-0 h-full w-full object-cover blur-2xl"
        />
      )}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(9,9,11,0.75)_72%,rgba(9,9,11,0.96)_100%)]" />

      <div className="relative z-10 flex flex-col items-center">
        {/* Eyebrow */}
        <div className="overflow-hidden">
          <motion.p
            initial={{ y: "110%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.08, ease: FILM_EASE }}
            className={`${
              compact ? "text-[9px] tracking-[0.26em]" : "text-[11px] tracking-[0.3em]"
            } font-medium text-white/55 uppercase`}
          >
            {slide.tense}
            <span className="mx-2 text-white/25">•</span>
            {slide.label}
          </motion.p>
        </div>

        {/* Masked verb headline */}
        <div className="mt-2 overflow-hidden pb-1">
          <motion.h3
            initial={{ y: "105%", opacity: 0, filter: "blur(6px)" }}
            animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.8, delay: 0.16, ease: FILM_EASE }}
            className={`font-serif italic font-semibold tracking-[-0.02em] text-white ${
              compact ? "text-4xl sm:text-5xl" : "text-5xl sm:text-7xl"
            }`}
          >
            {slide.verbBase}
          </motion.h3>
        </div>

        {/* Drawn hairline rule */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.34, ease: FILM_EASE }}
          className={`my-2.5 h-px origin-center ${
            compact ? "w-10" : "my-4 w-14"
          } ${slide.accentClass}`}
        />

        {/* Meaning */}
        {slide.meaning && (
          <div className="overflow-hidden">
            <motion.p
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.42, ease: FILM_EASE }}
              className={`font-serif italic text-white/70 ${
                compact ? "text-xs sm:text-sm" : "text-base sm:text-lg"
              }`}
            >
              {slide.meaning}
            </motion.p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

interface CaptionSequenceProps {
  slide: HeroMediaSlide;
  rows: HeroMediaSlide["rows"];
  spotlightIdx: number;
  beat: CaptionBeat;
  compact?: boolean;
}

function EditorialCaptionSequence({
  slide,
  rows,
  spotlightIdx,
  beat,
  compact = false,
}: CaptionSequenceProps) {
  const activeRow = rows[spotlightIdx] || rows[0];
  const activePhrase = activeRow
    ? joinPhrase(activeRow.subject, activeRow.conjugation)
    : "";

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end ${
        compact ? "px-4 pb-3.5" : "px-7 pb-6"
      }`}
    >
      <AnimatePresence mode="wait">
        {beat === "all" && rows.length > 0 && (
          <motion.div
            key="beat-all"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: FILM_EASE }}
            className="flex flex-wrap items-baseline gap-x-3 gap-y-1"
          >
            {rows.map((row, idx) => (
              <React.Fragment key={row.id}>
                <motion.span
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.08,
                    ease: FILM_EASE,
                  }}
                  className={`font-serif italic tracking-[-0.01em] text-white/85 ${
                    compact ? "text-sm sm:text-[15px]" : "text-lg sm:text-xl"
                  }`}
                >
                  {joinPhrase(row.subject, row.conjugation)}
                </motion.span>
                {idx < rows.length - 1 && (
                  <span className="text-[10px] text-white/30">·</span>
                )}
              </React.Fragment>
            ))}
          </motion.div>
        )}

        {beat !== "all" && activeRow && (
          <motion.div
            key={`beat-spotlight-${activeRow.id}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.5, ease: FILM_EASE }}
            className="flex flex-col items-start"
          >
            <div className="inline-flex flex-col items-start">
              <span
                className={`font-serif italic font-semibold tracking-[-0.02em] text-white transition-all duration-500 ${
                  beat === "sentence"
                    ? compact
                      ? "text-sm text-white/80"
                      : "text-base text-white/80"
                    : compact
                      ? "text-2xl sm:text-[26px]"
                      : "text-3xl sm:text-4xl"
                }`}
              >
                {activePhrase}
              </span>
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.55, delay: 0.08, ease: FILM_EASE }}
                className={`mt-1 h-[1.5px] w-full origin-left ${slide.accentClass}`}
              />
            </div>

            <AnimatePresence>
              {beat === "sentence" && slide.exampleTarget && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.5, ease: FILM_EASE }}
                  className="mt-1.5 max-w-[92%] overflow-hidden"
                >
                  <p
                    className={`font-serif font-medium leading-snug text-white ${
                      compact
                        ? "truncate text-[14px] sm:text-[15px]"
                        : "text-xl sm:text-2xl"
                    }`}
                  >
                    “{slide.exampleTarget}”
                  </p>
                  {!compact && slide.exampleNative && (
                    <p className="mt-0.5 text-sm font-normal text-white/65">
                      {slide.exampleNative}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface PosterPlayButtonProps {
  onClick: () => void;
  label: string;
  size?: "sm" | "lg";
}

function PosterPlayButton({
  onClick,
  label,
  size = "sm",
}: PosterPlayButtonProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.35, ease: FILM_EASE }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
      className={`group/play relative z-20 flex items-center justify-center rounded-full bg-white/15 text-white shadow-2xl ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-white/25 hover:ring-white/50 ${
        size === "lg" ? "h-20 w-20" : "h-14 w-14"
      }`}
    >
      <Play
        className={`translate-x-[1.5px] fill-white text-white ${
          size === "lg" ? "h-7 w-7" : "h-5 w-5"
        }`}
      />
    </motion.button>
  );
}

export function VerbHeroMedia({
  slides,
  activeSlideIdx,
  syncedRowId,
  onSpeakText,
}: VerbHeroMediaProps) {
  const previewSlide = slides[activeSlideIdx] || slides[0];

  // Inline card state
  const [phase, setPhase] = useState<StagePhase>("intro");
  const [progress, setProgress] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);
  const [runNonce, setRunNonce] = useState(0);

  // Theater modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSlideIdx, setModalSlideIdx] = useState(activeSlideIdx);
  const [modalPhase, setModalPhase] = useState<StagePhase>("intro");
  const [modalProgress, setModalProgress] = useState(0);
  const [modalVideoFailed, setModalVideoFailed] = useState(false);
  const [modalRunNonce, setModalRunNonce] = useState(0);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);

  const modalSlide = slides[modalSlideIdx] || previewSlide;
  const previewRows = useMemo(
    () => previewSlide?.rows.slice(0, 3) ?? [],
    [previewSlide],
  );
  const modalRows = useMemo(
    () => modalSlide?.rows.slice(0, 3) ?? [],
    [modalSlide],
  );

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

  const activeSpotlightIdx = useMemo(() => {
    if (syncedRowId) {
      const idx = previewRows.findIndex((r) => r.id === syncedRowId);
      if (idx >= 0) return idx;
    }
    return defaultMatchIdx;
  }, [syncedRowId, previewRows, defaultMatchIdx]);

  const inlineBeat = beatFromProgress(progress);
  const modalBeat = beatFromProgress(modalProgress);

  const startInlinePlayback = useCallback(
    (speak = false) => {
      if (!previewSlide) return;
      setVideoFailed(false);
      setProgress(0);
      setPhase("intro");
      setRunNonce((n) => n + 1);
      if (speak && previewSlide.verbBase) {
        onSpeakText(previewSlide.verbBase);
      }
    },
    [previewSlide, onSpeakText],
  );

  const startModalSlide = useCallback(
    (idx: number, speak = true) => {
      const target = slides[idx];
      if (!target) return;
      setModalSlideIdx(idx);
      setModalVideoFailed(false);
      setModalProgress(0);
      setModalPhase("intro");
      setModalRunNonce((n) => n + 1);
      if (speak && target.verbBase) {
        onSpeakText(target.verbBase);
      }
    },
    [slides, onSpeakText],
  );

  // Reset inline sequence when active slide changes
  useEffect(() => {
    if (!previewSlide) return;
    setVideoFailed(false);
    setProgress(0);
    setPhase("intro");
    setRunNonce((n) => n + 1);
  }, [previewSlide?.id]);

  // Pause inline stage whenever modal opens
  useEffect(() => {
    if (!modalOpen) return;
    const vid = previewVideoRef.current;
    if (vid) vid.pause();
    setPhase("ended");
  }, [modalOpen]);

  // Inline intro -> playing transition
  useEffect(() => {
    if (!previewSlide || modalOpen || phase !== "intro") return;
    const timer = window.setTimeout(() => {
      setProgress(0);
      setPhase("playing");
    }, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [previewSlide?.id, modalOpen, phase, runNonce]);

  // Inline playing controller (real video OR timed image fallback)
  useEffect(() => {
    if (!previewSlide || modalOpen || phase !== "playing") return;

    const hasVideo = Boolean(previewSlide.videoUrl) && !videoFailed;
    if (hasVideo) {
      const vid = previewVideoRef.current;
      if (vid) {
        vid.currentTime = 0;
        vid.play().catch(() => {
          // Autoplay blocked -> stop gracefully on still poster + Play button
          setPhase("ended");
        });
      }
      return;
    }

    // Image-only fallback timeline
    const start = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / IMAGE_PLAY_DURATION_MS);
      setProgress(p);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setPhase("ended");
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [previewSlide?.id, previewSlide?.videoUrl, videoFailed, modalOpen, phase, runNonce]);

  // Keep video parked cleanly on end
  useEffect(() => {
    if (phase === "ended" && previewVideoRef.current) {
      previewVideoRef.current.pause();
    }
  }, [phase]);

  // Escape key closes modal
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  // Modal intro -> playing transition
  useEffect(() => {
    if (!modalOpen || !modalSlide || modalPhase !== "intro") return;
    const timer = window.setTimeout(() => {
      setModalProgress(0);
      setModalPhase("playing");
      if (modalSlide.exampleTarget) {
        onSpeakText(modalSlide.exampleTarget);
      }
    }, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, modalSlide?.id, modalPhase, modalRunNonce]);

  // Modal playing controller
  useEffect(() => {
    if (!modalOpen || !modalSlide || modalPhase !== "playing") return;

    const hasVideo = Boolean(modalSlide.videoUrl) && !modalVideoFailed;
    if (hasVideo) {
      const vid = modalVideoRef.current;
      if (vid) {
        vid.currentTime = 0;
        vid.play().catch(() => {
          setModalPhase("ended");
        });
      }
      return;
    }

    const start = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / IMAGE_PLAY_DURATION_MS);
      setModalProgress(p);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setModalPhase("ended");
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [modalOpen, modalSlide?.id, modalSlide?.videoUrl, modalVideoFailed, modalPhase, modalRunNonce]);

  useEffect(() => {
    if (modalPhase === "ended" && modalVideoRef.current) {
      modalVideoRef.current.pause();
    }
  }, [modalPhase]);

  if (!previewSlide) return null;

  const hasInlineVideo = Boolean(previewSlide.videoUrl) && !videoFailed;
  const hasModalVideo = Boolean(modalSlide.videoUrl) && !modalVideoFailed;

  const showInlinePoster =
    phase === "ended" && Boolean(previewSlide.imageUrl)
      ? true
      : !hasInlineVideo && Boolean(previewSlide.imageUrl);

  const showModalPoster =
    modalPhase === "ended" && Boolean(modalSlide.imageUrl)
      ? true
      : !hasModalVideo && Boolean(modalSlide.imageUrl);

  const openTheater = () => {
    setModalOpen(true);
    startModalSlide(activeSlideIdx, true);
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* INLINE EDITORIAL STAGE */}
      <div
        className={`group/media relative h-56 w-full overflow-hidden bg-[#09090b] sm:h-full ${
          previewSlide.isLoadingImage &&
          !previewSlide.imageUrl &&
          !previewSlide.videoUrl
            ? "animate-pulse"
            : ""
        }`}
      >
        {/* Video layer (plays once, never loops) */}
        {hasInlineVideo && (
          <video
            key={previewSlide.videoUrl}
            ref={previewVideoRef}
            src={previewSlide.videoUrl}
            poster={previewSlide.imageUrl}
            muted
            playsInline
            preload="auto"
            onError={() => setVideoFailed(true)}
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              if (!el.duration || !Number.isFinite(el.duration)) return;
              setProgress(Math.min(1, el.currentTime / el.duration));
            }}
            onEnded={() => {
              setProgress(1);
              setPhase("ended");
            }}
            className="absolute inset-0 h-full w-full object-cover object-[50%_52%]"
          />
        )}

        {/* Still poster image (visible during ended state & image-only slides) */}
        <AnimatePresence>
          {showInlinePoster && previewSlide.imageUrl && (
            <motion.img
              key={`poster-${previewSlide.imageUrl}`}
              src={previewSlide.imageUrl}
              alt={previewSlide.exampleTarget}
              initial={{ opacity: phase === "ended" ? 0 : 1, scale: 1 }}
              animate={{
                opacity: 1,
                scale: phase === "playing" && !hasInlineVideo ? 1.06 : 1,
              }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 0.45, ease: FILM_EASE },
                scale: {
                  duration:
                    phase === "playing" && !hasInlineVideo
                      ? IMAGE_PLAY_DURATION_MS / 1000
                      : 0.6,
                  ease: "linear",
                },
              }}
              className="absolute inset-0 h-full w-full object-cover object-[50%_52%]"
            />
          )}
        </AnimatePresence>

        {/* Cinematic edge scrims */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-black/55 to-transparent transition-opacity duration-500 ${
            phase === "ended" ? "opacity-70" : "opacity-50 group-hover/media:opacity-90"
          }`}
        />
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t transition-opacity duration-500 ${
            phase === "playing"
              ? "from-black/85 via-black/40 to-transparent opacity-100"
              : "from-black/45 via-black/15 to-transparent opacity-80"
          }`}
        />

        {/* Subtle centered scrim behind Play button on ended state */}
        <AnimatePresence>
          {phase === "ended" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              onClick={() => startInlinePlayback(true)}
              className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-black/25 transition-colors hover:bg-black/30"
            >
              <PosterPlayButton
                onClick={() => startInlinePlayback(true)}
                label={`Play ${previewSlide.verbBase}`}
                size="sm"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Premium editorial title intro */}
        <AnimatePresence>
          {phase === "intro" && (
            <EditorialIntroOverlay
              key={`intro-${previewSlide.id}-${runNonce}`}
              slide={previewSlide}
              compact
            />
          )}
        </AnimatePresence>

        {/* Choreographed caption sequence during playback */}
        {phase === "playing" && (
          <EditorialCaptionSequence
            slide={previewSlide}
            rows={previewRows}
            spotlightIdx={activeSpotlightIdx}
            beat={inlineBeat}
            compact
          />
        )}

        {/* Minimal top bar */}
        <div className="absolute inset-x-3 top-2.5 z-30 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium tracking-[0.16em] text-white/90 uppercase backdrop-blur-md ring-1 ring-white/15">
            <span className={`h-1.5 w-1.5 rounded-full ${previewSlide.accentClass}`} />
            {previewSlide.label}
          </span>

          <div className="flex items-center gap-1.5">
            {phase === "playing" && (
              <button
                type="button"
                onClick={() => startInlinePlayback(true)}
                title="Replay with audio"
                aria-label="Replay intro with audio"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-black/45 text-white/85 backdrop-blur-md ring-1 ring-white/15 transition hover:bg-black/70 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={openTheater}
              title="Open theater view"
              aria-label="Open theater view"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-black/45 text-white/90 backdrop-blur-md ring-1 ring-white/15 transition hover:bg-black/70 hover:text-white"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Hairline playback progress bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-white/15">
          {phase === "intro" && (
            <motion.div
              key={`intro-bar-${previewSlide.id}-${runNonce}`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: INTRO_DURATION_MS / 1000, ease: "linear" }}
              className={`h-full origin-left opacity-70 ${previewSlide.accentClass}`}
            />
          )}
          {phase === "playing" && (
            <div
              style={{ transform: `scaleX(${progress})` }}
              className={`h-full origin-left transition-transform duration-100 ease-linear ${previewSlide.accentClass}`}
            />
          )}
        </div>
      </div>

      {/* 16:9 THEATER MODAL */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${modalSlide.verbBase} video`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.35, ease: FILM_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl overflow-hidden rounded-3xl bg-[#09090b] text-white shadow-2xl ring-1 ring-white/10"
            >
              {/* Modal header */}
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${modalSlide.accentClass}`} />
                  <span className="font-serif text-lg italic font-semibold tracking-[-0.01em] text-white">
                    {modalSlide.verbBase}
                  </span>
                  {modalSlide.meaning && (
                    <span className="truncate text-xs text-white/50">
                      — {modalSlide.meaning}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  {slides.length > 1 && (
                    <div className="hidden items-center gap-1 rounded-full bg-white/[0.06] p-0.5 ring-1 ring-white/10 sm:flex">
                      {slides.map((s, idx) => {
                        const active = idx === modalSlideIdx;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => startModalSlide(idx, true)}
                            className={`rounded-full px-3 py-1 text-[10px] font-medium tracking-[0.12em] uppercase transition ${
                              active
                                ? "bg-white text-neutral-950"
                                : "text-white/60 hover:text-white"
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
                    aria-label="Close theater view"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08] text-white/75 transition hover:bg-white/15 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 16:9 Stage */}
              <div className="relative aspect-video w-full overflow-hidden bg-[#09090b]">
                {hasModalVideo && (
                  <video
                    key={modalSlide.videoUrl}
                    ref={modalVideoRef}
                    src={modalSlide.videoUrl}
                    poster={modalSlide.imageUrl}
                    muted
                    playsInline
                    preload="auto"
                    onError={() => setModalVideoFailed(true)}
                    onTimeUpdate={(e) => {
                      const el = e.currentTarget;
                      if (!el.duration || !Number.isFinite(el.duration)) return;
                      setModalProgress(Math.min(1, el.currentTime / el.duration));
                    }}
                    onEnded={() => {
                      setModalProgress(1);
                      setModalPhase("ended");
                    }}
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />
                )}

                <AnimatePresence>
                  {showModalPoster && modalSlide.imageUrl && (
                    <motion.img
                      key={`modal-poster-${modalSlide.imageUrl}`}
                      src={modalSlide.imageUrl}
                      alt={modalSlide.exampleTarget}
                      initial={{ opacity: modalPhase === "ended" ? 0 : 1, scale: 1 }}
                      animate={{
                        opacity: 1,
                        scale:
                          modalPhase === "playing" && !hasModalVideo ? 1.05 : 1,
                      }}
                      exit={{ opacity: 0 }}
                      transition={{
                        opacity: { duration: 0.45, ease: FILM_EASE },
                        scale: {
                          duration:
                            modalPhase === "playing" && !hasModalVideo
                              ? IMAGE_PLAY_DURATION_MS / 1000
                              : 0.6,
                          ease: "linear",
                        },
                      }}
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                  )}
                </AnimatePresence>

                <div
                  className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t transition-opacity duration-500 ${
                    modalPhase === "playing"
                      ? "from-black/85 via-black/40 to-transparent opacity-100"
                      : "from-black/40 to-transparent opacity-70"
                  }`}
                />

                <AnimatePresence>
                  {modalPhase === "intro" && (
                    <EditorialIntroOverlay
                      key={`modal-intro-${modalSlide.id}-${modalRunNonce}`}
                      slide={modalSlide}
                    />
                  )}
                </AnimatePresence>

                {modalPhase === "playing" && (
                  <EditorialCaptionSequence
                    slide={modalSlide}
                    rows={modalRows}
                    spotlightIdx={modalMatchIdx}
                    beat={modalBeat}
                  />
                )}

                <AnimatePresence>
                  {modalPhase === "ended" && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35 }}
                      onClick={() => startModalSlide(modalSlideIdx, true)}
                      className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-black/25 transition-colors hover:bg-black/30"
                    >
                      <PosterPlayButton
                        onClick={() => startModalSlide(modalSlideIdx, true)}
                        label={`Play ${modalSlide.verbBase}`}
                        size="lg"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-white/15">
                  {modalPhase === "intro" && (
                    <motion.div
                      key={`modal-intro-bar-${modalSlide.id}-${modalRunNonce}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: INTRO_DURATION_MS / 1000,
                        ease: "linear",
                      }}
                      className={`h-full origin-left opacity-70 ${modalSlide.accentClass}`}
                    />
                  )}
                  {modalPhase === "playing" && (
                    <div
                      style={{ transform: `scaleX(${modalProgress})` }}
                      className={`h-full origin-left transition-transform duration-100 ease-linear ${modalSlide.accentClass}`}
                    />
                  )}
                </div>
              </div>

              {/* Clean editorial footer */}
              <div className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-2">
                  {modalRows.length > 0 && (
                    <div className="flex flex-wrap items-center gap-5">
                      {modalRows.map((row, idx) => {
                        const isMatch = idx === modalMatchIdx;
                        const active =
                          modalPhase === "ended"
                            ? isMatch
                            : isMatch && modalBeat !== "all";
                        return (
                          <div key={row.id} className="relative pb-1">
                            <span
                              className={`font-serif text-sm italic transition-colors duration-300 ${
                                active
                                  ? "font-semibold text-white"
                                  : "text-white/45"
                              }`}
                            >
                              {joinPhrase(row.subject, row.conjugation)}
                            </span>
                            {active && (
                              <motion.div
                                layoutId="modal-active-row-underline"
                                transition={{ duration: 0.35, ease: FILM_EASE }}
                                className={`absolute inset-x-0 bottom-0 h-[1.5px] ${modalSlide.accentClass}`}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div>
                    <p className="font-serif text-lg font-medium text-white">
                      “{modalSlide.exampleTarget}”
                    </p>
                    {modalSlide.exampleNative && (
                      <p className="text-xs text-white/55 sm:text-sm">
                        {modalSlide.exampleNative}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSpeakText(modalSlide.exampleTarget)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white ring-1 ring-white/15 transition hover:bg-white/20"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Listen
                  </button>
                  <button
                    type="button"
                    onClick={() => startModalSlide(modalSlideIdx, true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-neutral-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Replay
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}