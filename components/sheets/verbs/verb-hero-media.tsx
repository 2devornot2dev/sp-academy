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

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const INTRO_DURATION_MS = 1900;
const IMAGE_PLAY_DURATION_MS = 5200;

const primarySubject = (subject = "") => subject.split("/")[0].trim();

const joinPhrase = (subject = "", conjugation = "") => {
  const primary = primarySubject(subject);
  if (!primary) return conjugation.trim();
  return `${primary}${/['’]$/.test(primary) ? "" : " "}${conjugation.trim()}`;
};

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeToken(str: string) {
  return str
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/^[«»“”"'.,!?;:()]+|[«»“”"'.,!?;:()]+$/g, "");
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
    const subj = primarySubject(r.subject).toLowerCase().replace(/’/g, "'");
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

function getHighlightedWordIndices(
  words: string[],
  row?: HeroMediaSlide["rows"][number],
): Set<number> {
  const matched = new Set<number>();
  if (!row || words.length === 0) return matched;

  const conj = normalizeToken(row.conjugation || "");
  const subj = normalizeToken(primarySubject(row.subject));
  const joined = subj
    ? subj.endsWith("'")
      ? `${subj}${conj}`
      : `${subj} ${conj}`
    : conj;

  const normWords = words.map(normalizeToken);

  // 1. Two-word match (e.g., "tu as", "nous avons")
  if (joined.includes(" ")) {
    const parts = joined.split(/\s+/);
    for (let i = 0; i <= normWords.length - parts.length; i++) {
      if (parts.every((p, offset) => normWords[i + offset] === p)) {
        parts.forEach((_, offset) => matched.add(i + offset));
        return matched;
      }
    }
  }

  // 2. Single elided token match (e.g., "j'ai")
  for (let i = 0; i < normWords.length; i++) {
    if (normWords[i] === joined) {
      matched.add(i);
      return matched;
    }
  }

  // 3. Conjugation-only fallback
  for (let i = 0; i < normWords.length; i++) {
    if (conj && normWords[i] === conj) {
      matched.add(i);
      return matched;
    }
  }

  return matched;
}

function beatFromProgress(progress: number): CaptionBeat {
  if (progress < 0.28) return "all";
  if (progress < 0.54) return "focus";
  return "sentence";
}

function SplitVerb({
  subject,
  conjugation,
  accentTextClass,
  subjectClassName = "text-slate-500",
  conjugationClassName = "font-bold italic",
}: {
  subject: string;
  conjugation: string;
  accentTextClass: string;
  subjectClassName?: string;
  conjugationClassName?: string;
}) {
  const primary = primarySubject(subject);
  const elided = /['’]$/.test(primary);

  return (
    <span className="inline-flex items-baseline whitespace-nowrap font-serif">
      {primary && (
        <span className={`${subjectClassName} ${elided ? "" : "mr-1"}`}>
          {primary}
        </span>
      )}
      <span className={`${conjugationClassName} ${accentTextClass}`}>
        {conjugation.trim()}
      </span>
    </span>
  );
}

/** Bright, native intro card matching the left panel of the hero sheet */
function NativeIntroOverlay({
  slide,
  compact = false,
}: {
  slide: HeroMediaSlide;
  compact?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, filter: "blur(6px)" }}
      transition={{ duration: 0.45, ease: SMOOTH_EASE }}
      className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-white px-6 text-center"
    >
      {/* Ultra-soft tinted glow inspired by the bright card palette */}
      {slide.imageUrl && (
        <motion.img
          src={slide.imageUrl}
          alt=""
          aria-hidden="true"
          initial={{ scale: 1.08, opacity: 0 }}
          animate={{ scale: 1.02, opacity: 0.12 }}
          transition={{ duration: 1.4, ease: SMOOTH_EASE }}
          className="absolute inset-0 h-full w-full object-cover blur-2xl saturate-125"
        />
      )}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.78)_0%,rgba(255,255,255,0.94)_70%,#ffffff_100%)]" />

      <div className="relative z-10 flex flex-col items-center">
        {/* Subtle tense eyebrow */}
        <motion.p
          initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.5, delay: 0.06, ease: SMOOTH_EASE }}
          className={`font-bold tracking-[0.2em] text-slate-400 uppercase ${
            compact ? "text-[10px]" : "text-xs"
          }`}
        >
          {slide.tense}
        </motion.p>

        {/* Big italic verb matching the left card */}
        <div className="mt-1 overflow-hidden pb-1">
          <motion.h3
            initial={{ y: "90%", opacity: 0, filter: "blur(6px)" }}
            animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.65, delay: 0.12, ease: SMOOTH_EASE }}
            className={`font-serif font-black italic tracking-[-0.02em] ${
              slide.accentTextClass
            } ${compact ? "text-4xl sm:text-5xl" : "text-6xl sm:text-7xl"}`}
          >
            {slide.verbBase}
          </motion.h3>
        </div>

        {/* Accent rule */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.55, delay: 0.28, ease: SMOOTH_EASE }}
          className={`my-2 h-[2px] origin-center rounded-full ${
            compact ? "w-10" : "my-3.5 w-14"
          } ${slide.accentClass}`}
        />

        {/* Meaning in light slate italic */}
        {slide.meaning && (
          <motion.p
            initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.5, delay: 0.36, ease: SMOOTH_EASE }}
            className={`font-serif italic font-medium text-slate-500 ${
              compact ? "text-sm sm:text-base" : "text-lg sm:text-xl"
            }`}
          >
            {slide.meaning}
          </motion.p>
        )}
      </div>
    </motion.div>
  );
}

/** Floating frosted-white caption dock synced to video playback */
function FloatingCaptionDock({
  slide,
  rows,
  spotlightIdx,
  beat,
  compact = false,
}: {
  slide: HeroMediaSlide;
  rows: HeroMediaSlide["rows"];
  spotlightIdx: number;
  beat: CaptionBeat;
  compact?: boolean;
}) {
  const activeRow = rows[spotlightIdx] || rows[0];
  const sentenceWords = useMemo(
    () => (slide.exampleTarget || "").trim().split(/\s+/).filter(Boolean),
    [slide.exampleTarget],
  );
  const highlightedIndices = useMemo(
    () => getHighlightedWordIndices(sentenceWords, activeRow),
    [sentenceWords, activeRow],
  );

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center ${
        compact ? "px-3 pb-3" : "px-6 pb-5"
      }`}
    >
      <motion.div
        layout
        transition={{ duration: 0.45, ease: SMOOTH_EASE }}
        className={`w-full overflow-hidden rounded-2xl bg-white/90 shadow-[0_8px_30px_rgba(15,23,42,0.18)] ring-1 ring-white/80 backdrop-blur-md ${
          compact ? "max-w-[96%] px-3.5 py-2" : "max-w-[82%] px-5 py-3"
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {beat === "all" && rows.length > 0 && (
            <motion.div
              key="dock-all"
              initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.38, ease: SMOOTH_EASE }}
              className="flex items-center justify-around gap-2"
            >
              {rows.map((row, idx) => {
                const isMatch = idx === spotlightIdx;
                return (
                  <motion.div
                    key={row.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: isMatch ? 1 : 0.65, y: 0 }}
                    transition={{
                      duration: 0.4,
                      delay: idx * 0.08,
                      ease: SMOOTH_EASE,
                    }}
                    className={`rounded-xl px-2.5 py-1 transition-colors ${
                      isMatch ? "bg-slate-100/90 ring-1 ring-slate-200/80" : ""
                    } ${compact ? "text-sm sm:text-[15px]" : "text-lg sm:text-xl"}`}
                  >
                    <SplitVerb
                      subject={row.subject}
                      conjugation={row.conjugation}
                      accentTextClass={slide.accentTextClass}
                    />
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {beat === "focus" && activeRow && (
            <motion.div
              key={`dock-focus-${activeRow.id}`}
              initial={{ opacity: 0, y: 10, filter: "blur(5px)", scale: 0.96 }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)", scale: 0.98 }}
              transition={{ duration: 0.42, ease: SMOOTH_EASE }}
              className="flex items-center justify-center py-0.5"
            >
              <span
                className={
                  compact ? "text-2xl sm:text-[26px]" : "text-3xl sm:text-4xl"
                }
              >
                <SplitVerb
                  subject={activeRow.subject}
                  conjugation={activeRow.conjugation}
                  accentTextClass={slide.accentTextClass}
                  subjectClassName="font-serif font-medium text-slate-500"
                  conjugationClassName="font-black italic"
                />
              </span>
            </motion.div>
          )}

          {beat === "sentence" && sentenceWords.length > 0 && (
            <motion.div
              key={`dock-sentence-${slide.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
              transition={{ duration: 0.35, ease: SMOOTH_EASE }}
              className="flex flex-col items-center text-center"
            >
              <p
                className={`flex flex-wrap items-baseline justify-center gap-x-[0.28em] font-serif leading-snug text-slate-800 ${
                  compact
                    ? "text-[13px] font-semibold sm:text-[14px]"
                    : "text-lg font-semibold sm:text-xl"
                }`}
              >
                {sentenceWords.map((word, idx) => {
                  const isHighlighted = highlightedIndices.has(idx);
                  return (
                    <motion.span
                      key={`${idx}-${word}`}
                      initial={{ opacity: 0, y: 7, filter: "blur(4px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{
                        duration: 0.38,
                        delay: Math.min(idx * 0.055, 0.55),
                        ease: SMOOTH_EASE,
                      }}
                      className={
                        isHighlighted
                          ? `font-black italic ${slide.accentTextClass}`
                          : ""
                      }
                    >
                      {word}
                    </motion.span>
                  );
                })}
              </p>

              {!compact && slide.exampleNative && (
                <motion.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.35, ease: SMOOTH_EASE }}
                  className="mt-1 text-xs font-medium text-slate-500 sm:text-sm"
                >
                  {slide.exampleNative}
                </motion.p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function PosterPlayButton({
  onClick,
  label,
  size = "sm",
}: {
  onClick: () => void;
  label: string;
  size?: "sm" | "lg";
}) {
  return (
    <motion.button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={label}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.3, ease: SMOOTH_EASE }}
      whileHover={{ scale: 1.07 }}
      whileTap={{ scale: 0.95 }}
      className={`relative z-20 flex items-center justify-center rounded-full bg-white/92 text-slate-900 shadow-[0_10px_30px_rgba(15,23,42,0.28)] ring-1 ring-white backdrop-blur-md transition-colors hover:bg-white ${
        size === "lg" ? "h-20 w-20" : "h-14 w-14"
      }`}
    >
      <Play
        className={`translate-x-[1.5px] fill-slate-900 text-slate-900 ${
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

  // Silent playback starter (never triggers unsolicited TTS)
  const startInlinePlayback = useCallback(() => {
    if (!previewSlide) return;
    setVideoFailed(false);
    setProgress(0);
    setPhase("intro");
    setRunNonce((n) => n + 1);
  }, [previewSlide]);

  const startModalSlide = useCallback(
    (idx: number) => {
      if (!slides[idx]) return;
      setModalSlideIdx(idx);
      setModalVideoFailed(false);
      setModalProgress(0);
      setModalPhase("intro");
      setModalRunNonce((n) => n + 1);
    },
    [slides],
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
    if (previewVideoRef.current) previewVideoRef.current.pause();
    setPhase("ended");
  }, [modalOpen]);

  // Inline intro -> playing
  useEffect(() => {
    if (!previewSlide || modalOpen || phase !== "intro") return;
    const timer = window.setTimeout(() => {
      setProgress(0);
      setPhase("playing");
    }, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [previewSlide?.id, modalOpen, phase, runNonce]);

  // Inline playing controller
  useEffect(() => {
    if (!previewSlide || modalOpen || phase !== "playing") return;

    const hasVideo = Boolean(previewSlide.videoUrl) && !videoFailed;
    if (hasVideo) {
      const vid = previewVideoRef.current;
      if (vid) {
        vid.currentTime = 0;
        vid.play().catch(() => {
          setPhase("ended");
        });
      }
      return;
    }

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

  useEffect(() => {
    if (phase === "ended" && previewVideoRef.current) {
      previewVideoRef.current.pause();
    }
  }, [phase]);

  // Escape closes modal
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  // Modal intro -> playing (silent!)
  useEffect(() => {
    if (!modalOpen || !modalSlide || modalPhase !== "intro") return;
    const timer = window.setTimeout(() => {
      setModalProgress(0);
      setModalPhase("playing");
    }, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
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
    startModalSlide(activeSlideIdx);
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* INLINE STAGE */}
      <div
        className={`group/media relative h-56 w-full overflow-hidden bg-slate-100 sm:h-full ${
          previewSlide.isLoadingImage &&
          !previewSlide.imageUrl &&
          !previewSlide.videoUrl
            ? "animate-pulse"
            : ""
        }`}
      >
        {/* Video layer (plays once, muted, no loop) */}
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
            className="absolute inset-0 h-full w-full object-cover object-[50%_45%]"
          />
        )}

        {/* Still poster image (visible on end & for image-only slides) */}
        <AnimatePresence>
          {showInlinePoster && previewSlide.imageUrl && (
            <motion.img
              key={`poster-${previewSlide.imageUrl}`}
              src={previewSlide.imageUrl}
              alt={previewSlide.exampleTarget}
              initial={{ opacity: phase === "ended" ? 0 : 1, scale: 1 }}
              animate={{
                opacity: 1,
                scale: phase === "playing" && !hasInlineVideo ? 1.05 : 1,
              }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 0.4, ease: SMOOTH_EASE },
                scale: {
                  duration:
                    phase === "playing" && !hasInlineVideo
                      ? IMAGE_PLAY_DURATION_MS / 1000
                      : 0.5,
                  ease: "linear",
                },
              }}
              className="absolute inset-0 h-full w-full object-cover object-[50%_45%]"
            />
          )}
        </AnimatePresence>

        {/* Ended state: clean still image + centered frosted Play button */}
        <AnimatePresence>
          {phase === "ended" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={startInlinePlayback}
              className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-slate-900/15 transition-colors hover:bg-slate-900/20"
            >
              <PosterPlayButton
                onClick={startInlinePlayback}
                label={`Play ${previewSlide.verbBase}`}
                size="sm"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Native white intro card matching the left side of the hero */}
        <AnimatePresence>
          {phase === "intro" && (
            <NativeIntroOverlay
              key={`intro-${previewSlide.id}-${runNonce}`}
              slide={previewSlide}
              compact
            />
          )}
        </AnimatePresence>

        {/* Frosted-white floating caption dock synced to playback */}
        {phase === "playing" && (
          <FloatingCaptionDock
            slide={previewSlide}
            rows={previewRows}
            spotlightIdx={activeSpotlightIdx}
            beat={inlineBeat}
            compact
          />
        )}

        {/* Top-right controls only (no redundant badge) */}
        <div className="absolute right-3 top-2.5 z-30 flex items-center gap-1.5">
          {phase === "playing" && (
            <button
              type="button"
              onClick={startInlinePlayback}
              title="Replay"
              aria-label="Replay video"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-slate-700 shadow-sm ring-1 ring-white backdrop-blur-md transition hover:bg-white hover:text-slate-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={openTheater}
            title="Expand theater view"
            aria-label="Expand theater view"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-slate-700 shadow-sm ring-1 ring-white backdrop-blur-md transition hover:bg-white hover:text-slate-950"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Hairline progress indicator flush along bottom edge */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[3px] bg-white/40">
          {phase === "intro" && (
            <motion.div
              key={`intro-bar-${previewSlide.id}-${runNonce}`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: INTRO_DURATION_MS / 1000, ease: "linear" }}
              className={`h-full origin-left opacity-60 ${previewSlide.accentClass}`}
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

      {/* BRIGHT 16:9 THEATER MODAL */}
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.32, ease: SMOOTH_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl ring-1 ring-slate-200/80"
            >
              {/* Modal header */}
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-3.5">
                <div className="flex min-w-0 items-baseline gap-2.5">
                  <span
                    className={`font-serif text-xl font-black italic tracking-[-0.01em] ${modalSlide.accentTextClass}`}
                  >
                    {modalSlide.verbBase}
                  </span>
                  {modalSlide.meaning && (
                    <span className="truncate font-serif text-sm italic text-slate-400">
                      {modalSlide.meaning}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  {slides.length > 1 && (
                    <div className="hidden items-center gap-1 rounded-full bg-slate-100 p-0.5 sm:flex">
                      {slides.map((s, idx) => {
                        const active = idx === modalSlideIdx;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => startModalSlide(idx)}
                            className={`rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.1em] uppercase transition ${
                              active
                                ? "bg-white text-slate-900 shadow-xs"
                                : "text-slate-500 hover:text-slate-800"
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
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 16:9 stage */}
              <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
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
                        opacity: { duration: 0.4, ease: SMOOTH_EASE },
                        scale: {
                          duration:
                            modalPhase === "playing" && !hasModalVideo
                              ? IMAGE_PLAY_DURATION_MS / 1000
                              : 0.5,
                          ease: "linear",
                        },
                      }}
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {modalPhase === "intro" && (
                    <NativeIntroOverlay
                      key={`modal-intro-${modalSlide.id}-${modalRunNonce}`}
                      slide={modalSlide}
                    />
                  )}
                </AnimatePresence>

                {modalPhase === "playing" && (
                  <FloatingCaptionDock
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
                      transition={{ duration: 0.3 }}
                      onClick={() => startModalSlide(modalSlideIdx)}
                      className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-slate-900/15 transition-colors hover:bg-slate-900/20"
                    >
                      <PosterPlayButton
                        onClick={() => startModalSlide(modalSlideIdx)}
                        label={`Play ${modalSlide.verbBase}`}
                        size="lg"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[3px] bg-white/40">
                  {modalPhase === "intro" && (
                    <motion.div
                      key={`modal-intro-bar-${modalSlide.id}-${modalRunNonce}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: INTRO_DURATION_MS / 1000,
                        ease: "linear",
                      }}
                      className={`h-full origin-left opacity-60 ${modalSlide.accentClass}`}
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

              {/* Clean footer with explicit Listen + Replay buttons */}
              <div className="flex flex-col gap-4 border-t border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  {modalRows.length > 0 && (
                    <div className="flex flex-wrap items-center gap-4">
                      {modalRows.map((row, idx) => {
                        const isMatch = idx === modalMatchIdx;
                        const active =
                          modalPhase === "ended"
                            ? isMatch
                            : isMatch && modalBeat !== "all";
                        return (
                          <div key={row.id} className="relative pb-1">
                            <span className="text-sm sm:text-base">
                              <SplitVerb
                                subject={row.subject}
                                conjugation={row.conjugation}
                                accentTextClass={
                                  active
                                    ? modalSlide.accentTextClass
                                    : "text-slate-400"
                                }
                                subjectClassName={
                                  active ? "text-slate-600" : "text-slate-400"
                                }
                              />
                            </span>
                            {active && (
                              <motion.div
                                layoutId="modal-active-row-underline"
                                transition={{ duration: 0.35, ease: SMOOTH_EASE }}
                                className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full ${modalSlide.accentClass}`}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div>
                    <p className="font-serif text-base font-bold text-slate-900 sm:text-lg">
                      “{modalSlide.exampleTarget}”
                    </p>
                    {modalSlide.exampleNative && (
                      <p className="text-xs text-slate-500 sm:text-sm">
                        {modalSlide.exampleNative}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSpeakText(modalSlide.exampleTarget)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Listen
                  </button>
                  <button
                    type="button"
                    onClick={() => startModalSlide(modalSlideIdx)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-90 ${modalSlide.accentClass}`}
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