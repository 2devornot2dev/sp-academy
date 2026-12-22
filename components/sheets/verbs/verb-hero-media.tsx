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

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const INTRO_DURATION_MS = 1850;
const IMAGE_PLAY_DURATION_MS = 5400;

const primarySubject = (subject = "") => subject.split("/")[0].trim();

const allSubjects = (subject = "") =>
  subject
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);

const joinPhrase = (subject = "", conjugation = "") => {
  const primary = primarySubject(subject);
  if (!primary) return conjugation.trim();
  return `${primary}${/['’]$/.test(primary) ? "" : " "}${conjugation.trim()}`;
};

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Keeps apostrophes intact so "J'" + "ai" matches "J'ai". */
function cleanToken(str: string) {
  return str
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/^[«»“”".,!?;:()]+|[«»“”".,!?;:()]+$/g, "");
}

function findMatchingRowIdx(
  rows: HeroMediaSlide["rows"],
  exampleTarget: string,
): number {
  const normExample = (exampleTarget || "").toLowerCase().replace(/’/g, "'");
  if (!normExample || rows.length === 0) return 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const conj = (r.conjugation || "").trim().toLowerCase().replace(/’/g, "'");
    if (!conj) continue;

    for (const rawSubj of allSubjects(r.subject)) {
      const subj = rawSubj.toLowerCase().replace(/’/g, "'");
      const joined = subj.endsWith("'") ? `${subj}${conj}` : `${subj} ${conj}`;
      const rx = new RegExp(
        `(?<![\\p{L}\\p{N}])${escapeRegExp(joined)}(?![\\p{L}\\p{N}])`,
        "iu",
      );
      if (rx.test(normExample)) return i;
    }
  }

  for (let i = 0; i < rows.length; i++) {
    const conj = (rows[i].conjugation || "").trim().toLowerCase().replace(/’/g, "'");
    if (!conj) continue;
    const rx = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(conj)}(?![\\p{L}\\p{N}])`,
      "iu",
    );
    if (rx.test(normExample)) return i;
  }

  return 0;
}

interface SentenceSegment {
  text: string;
  trailingPunct?: string;
  highlight: boolean;
}

function buildSentenceSegments(
  sentence: string,
  row?: HeroMediaSlide["rows"][number],
): SentenceSegment[] {
  const words = (sentence || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  if (!row) return words.map((w) => ({ text: w, highlight: false }));

  const normWords = words.map(cleanToken);
  const conj = cleanToken(row.conjugation || "");
  const subjects = allSubjects(row.subject).map(cleanToken).filter(Boolean);

  let start = -1;
  let len = 0;

  // 1. Exact subject + conjugation match (handles "J'ai", "Tu as", "Elle a", "Nous avons")
  for (const subj of subjects) {
    const joined = subj.endsWith("'") ? `${subj}${conj}` : `${subj} ${conj}`;
    const parts = joined.split(/\s+/).filter(Boolean);
    for (let i = 0; i <= normWords.length - parts.length; i++) {
      if (parts.every((p, offset) => normWords[i + offset] === p)) {
        start = i;
        len = parts.length;
        break;
      }
    }
    if (start >= 0) break;
  }

  // 2. Fallback: match conjugated verb token alone
  if (start < 0 && conj) {
    for (let i = 0; i < normWords.length; i++) {
      if (normWords[i] === conj) {
        start = i;
        len = 1;
        break;
      }
    }
  }

  if (start < 0) return words.map((w) => ({ text: w, highlight: false }));

  const segments: SentenceSegment[] = [];
  for (let i = 0; i < words.length; i++) {
    if (i === start) {
      const phraseWords = words.slice(start, start + len);
      const last = phraseWords[phraseWords.length - 1];
      const match = last.match(/^(.+?)([.,!?;:»”"]+ )?$|^(.+?)([.,!?;:»”"]+)$/);
      if (match && match[3] && match[4]) {
        phraseWords[phraseWords.length - 1] = match[3];
        segments.push({
          text: phraseWords.join(" "),
          trailingPunct: match[4],
          highlight: true,
        });
      } else {
        segments.push({ text: phraseWords.join(" "), highlight: true });
      }
      i += len - 1;
    } else {
      segments.push({ text: words[i], highlight: false });
    }
  }

  return segments;
}

function beatFromProgress(progress: number): CaptionBeat {
  if (progress < 0.28) return "all";
  if (progress < 0.52) return "focus";
  return "sentence";
}

/** Clean white intro card matching the left side of the hero & automatically themed via accentClass / accentTextClass */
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
      exit={{ opacity: 0 }}
      transition={{ duration: 0.38, ease: EASE }}
      className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-white px-6 text-center"
    >
      {/* Faint theme-tinted ambient halo using the slide's own accentClass (blue / purple / etc.) */}
      <div
        className={`pointer-events-none absolute -top-20 h-52 w-52 rounded-full opacity-[0.09] blur-3xl ${slide.accentClass}`}
      />
      <div
        className={`pointer-events-none absolute -bottom-24 h-56 w-56 rounded-full opacity-[0.07] blur-3xl ${slide.accentClass}`}
      />

      <div className="relative z-10 flex flex-col items-center">
        <div className="overflow-hidden">
          <motion.p
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.05, ease: EASE }}
            className={`font-bold tracking-[0.22em] text-slate-400 uppercase ${
              compact ? "text-[10px]" : "text-xs"
            }`}
          >
            {slide.tense}
          </motion.p>
        </div>

        <div className="mt-1 overflow-hidden pb-1">
          <motion.h3
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ duration: 0.58, delay: 0.12, ease: EASE }}
            className={`font-serif font-black italic tracking-[-0.025em] ${
              slide.accentTextClass
            } ${compact ? "text-4xl sm:text-5xl" : "text-6xl sm:text-7xl"}`}
          >
            {slide.verbBase}
          </motion.h3>
        </div>

        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.5, delay: 0.26, ease: EASE }}
          className={`my-2 h-[2px] origin-center rounded-full ${
            compact ? "w-10" : "my-3.5 w-14"
          } ${slide.accentClass}`}
        />

        {slide.meaning && (
          <div className="overflow-hidden">
            <motion.p
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{ duration: 0.48, delay: 0.34, ease: EASE }}
              className={`font-serif italic font-medium text-slate-500 ${
                compact ? "text-sm sm:text-base" : "text-lg sm:text-xl"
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

/** Crisp white text overlays directly on the video — zero white box, vivid verb highlight swipe */
function VideoCaptionOverlay({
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
  const segments = useMemo(
    () => buildSentenceSegments(slide.exampleTarget, activeRow),
    [slide.exampleTarget, activeRow],
  );

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end ${
        compact ? "px-4 pb-3.5" : "px-7 pb-6"
      }`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {/* BEAT 1: All 3 forms in crisp white, matching one underlined in accent color */}
        {beat === "all" && rows.length > 0 && (
          <motion.div
            key="caption-all"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="flex flex-wrap items-baseline gap-x-4 gap-y-1"
          >
            {rows.map((row, idx) => {
              const isMatch = idx === spotlightIdx;
              return (
                <motion.span
                  key={row.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: isMatch ? 1 : 0.62, y: 0 }}
                  transition={{ duration: 0.34, delay: idx * 0.06, ease: EASE }}
                  className={`relative pb-1 font-serif italic tracking-[-0.01em] text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] ${
                    isMatch
                      ? compact
                        ? "text-lg font-black sm:text-xl"
                        : "text-2xl font-black sm:text-[26px]"
                      : compact
                        ? "text-[15px] font-medium sm:text-base"
                        : "text-lg font-medium sm:text-xl"
                  }`}
                >
                  {joinPhrase(row.subject, row.conjugation)}
                  {isMatch && (
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.4, delay: 0.14, ease: EASE }}
                      className={`absolute inset-x-0 bottom-0 h-[2.5px] origin-left rounded-full ${slide.accentClass}`}
                    />
                  )}
                </motion.span>
              );
            })}
          </motion.div>
        )}

        {/* BEAT 2: Spotlighted verb with crisp accent highlight swipe */}
        {beat === "focus" && activeRow && (
          <motion.div
            key={`caption-focus-${activeRow.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="flex items-center"
          >
            <span
              className={`relative inline-block font-serif font-black italic tracking-[-0.02em] text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.2)] ${
                compact
                  ? "px-2.5 py-0.5 text-2xl sm:text-[28px]"
                  : "px-3.5 py-1 text-3xl sm:text-5xl"
              }`}
            >
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.38, delay: 0.05, ease: EASE }}
                className={`absolute inset-0 -z-10 origin-left rounded-lg shadow-lg ${slide.accentClass}`}
              />
              {joinPhrase(activeRow.subject, activeRow.conjugation)}
            </span>
          </motion.div>
        )}

        {/* BEAT 3: Crisp white sentence directly over video with verb highlighted in accent color */}
        {beat === "sentence" && segments.length > 0 && (
          <motion.div
            key={`caption-sentence-${slide.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="flex flex-col items-start gap-1"
          >
            <p
              className={`max-w-[95%] font-serif font-semibold leading-[1.35] text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.5)] ${
                compact ? "text-[15px] sm:text-[17px]" : "text-xl sm:text-2xl"
              }`}
            >
              {segments.map((seg, idx) =>
                seg.highlight ? (
                  <span key={`seg-${idx}`} className="whitespace-nowrap">
                    <span className="relative mr-[0.26em] inline-block px-1.5 py-[1px] font-black italic text-white">
                      <motion.span
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: 0.4,
                          delay: 0.12 + Math.min(idx * 0.04, 0.2),
                          ease: EASE,
                        }}
                        className={`absolute inset-0 -z-10 origin-left rounded-md shadow-sm ${slide.accentClass}`}
                      />
                      {seg.text}
                    </span>
                    {seg.trailingPunct && (
                      <span className="mr-[0.26em]">{seg.trailingPunct}</span>
                    )}
                  </span>
                ) : (
                  <motion.span
                    key={`seg-${idx}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(idx * 0.045, 0.4),
                      ease: EASE,
                    }}
                    className="mr-[0.26em] inline-block"
                  >
                    {seg.text}
                  </motion.span>
                ),
              )}
            </p>

            {slide.exampleNative && (
              <motion.p
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.28, ease: EASE }}
                className={`line-clamp-1 font-medium text-white/80 [text-shadow:0_1px_8px_rgba(0,0,0,0.55)] ${
                  compact ? "text-[11px] sm:text-xs" : "text-sm"
                }`}
              >
                {slide.exampleNative}
              </motion.p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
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
      transition={{ duration: 0.25, ease: EASE }}
      whileHover={{ scale: 1.07 }}
      whileTap={{ scale: 0.94 }}
      className={`relative z-20 flex items-center justify-center rounded-full bg-white/92 text-slate-900 shadow-[0_10px_30px_rgba(15,23,42,0.3)] ring-1 ring-white backdrop-blur-md transition-colors hover:bg-white ${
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

  const [phase, setPhase] = useState<StagePhase>("intro");
  const [progress, setProgress] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);
  const [runNonce, setRunNonce] = useState(0);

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

  useEffect(() => {
    if (!previewSlide) return;
    setVideoFailed(false);
    setProgress(0);
    setPhase("intro");
    setRunNonce((n) => n + 1);
  }, [previewSlide?.id]);

  useEffect(() => {
    if (!modalOpen) return;
    if (previewVideoRef.current) previewVideoRef.current.pause();
    setPhase("ended");
  }, [modalOpen]);

  useEffect(() => {
    if (!previewSlide || modalOpen || phase !== "intro") return;
    const timer = window.setTimeout(() => {
      setProgress(0);
      setPhase("playing");
    }, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [previewSlide?.id, modalOpen, phase, runNonce]);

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

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  useEffect(() => {
    if (!modalOpen || !modalSlide || modalPhase !== "intro") return;
    const timer = window.setTimeout(() => {
      setModalProgress(0);
      setModalPhase("playing");
    }, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [modalOpen, modalSlide?.id, modalPhase, modalRunNonce]);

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
                opacity: { duration: 0.35, ease: EASE },
                scale: {
                  duration:
                    phase === "playing" && !hasInlineVideo
                      ? IMAGE_PLAY_DURATION_MS / 1000
                      : 0.45,
                  ease: "linear",
                },
              }}
              className="absolute inset-0 h-full w-full object-cover object-[50%_45%]"
            />
          )}
        </AnimatePresence>

        {/* Soft bottom gradient scrim only during caption playback */}
        <AnimatePresence>
          {phase === "playing" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-slate-950/80 via-slate-950/38 to-transparent"
            />
          )}
        </AnimatePresence>

        {/* Ended state: clean still image + frosted Play button */}
        <AnimatePresence>
          {phase === "ended" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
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

        {/* White intro card themed automatically by slide.accentClass / accentTextClass */}
        <AnimatePresence>
          {phase === "intro" && (
            <NativeIntroOverlay
              key={`intro-${previewSlide.id}-${runNonce}`}
              slide={previewSlide}
              compact
            />
          )}
        </AnimatePresence>

        {/* Crisp white caption sequence directly over video */}
        {phase === "playing" && (
          <VideoCaptionOverlay
            slide={previewSlide}
            rows={previewRows}
            spotlightIdx={activeSpotlightIdx}
            beat={inlineBeat}
            compact
          />
        )}

        {/* Top-right controls only */}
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

        {/* Hairline bottom progress bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[3px] bg-white/30">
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl ring-1 ring-slate-200/80"
            >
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
                        opacity: { duration: 0.35, ease: EASE },
                        scale: {
                          duration:
                            modalPhase === "playing" && !hasModalVideo
                              ? IMAGE_PLAY_DURATION_MS / 1000
                              : 0.45,
                          ease: "linear",
                        },
                      }}
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {modalPhase === "playing" && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-slate-950/80 via-slate-950/38 to-transparent"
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
                  <VideoCaptionOverlay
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
                      transition={{ duration: 0.25 }}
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

                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[3px] bg-white/30">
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
                            <span
                              className={`font-serif text-sm italic sm:text-base ${
                                active
                                  ? `font-black ${modalSlide.accentTextClass}`
                                  : "font-medium text-slate-400"
                              }`}
                            >
                              {joinPhrase(row.subject, row.conjugation)}
                            </span>
                            {active && (
                              <motion.div
                                layoutId="modal-active-row-underline"
                                transition={{ duration: 0.3, ease: EASE }}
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