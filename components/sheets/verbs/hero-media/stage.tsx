"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Maximize2, RotateCcw } from "lucide-react";
import { VerbCaptionOverlay, VerbIntroCard } from "./overlays";
import {
  beatFromProgress,
  IMAGE_PLAY_DURATION_MS,
  INTRO_DURATION_MS,
  MOTION_EASE,
  type CaptionBeat,
  type HeroMediaSlide,
  type StagePhase,
} from "./utils";

interface HeroMediaStageProps {
  slide: HeroMediaSlide;
  spotlightIdx: number;
  /** False when inline stage is covered by the theater modal */
  isActive: boolean;
  compact?: boolean;
  /** Bump externally (e.g. from modal footer Replay button) to restart cleanly */
  replaySignal?: number;
  onExpand?: () => void;
  onBeatChange?: (beat: CaptionBeat, phase: StagePhase) => void;
  /** Fires once when playback naturally finishes (playing -> ended while active) */
  onComplete?: () => void;
}

export function HeroMediaStage({
  slide,
  spotlightIdx,
  isActive,
  compact = false,
  replaySignal = 0,
  onExpand,
  onBeatChange,
  onComplete,
}: HeroMediaStageProps) {
  const [phase, setPhase] = useState<StagePhase>("intro");
  const [progress, setProgress] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [runNonce, setRunNonce] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prevPhaseRef = useRef<StagePhase>("intro");
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const rows = slide.rows.slice(0, 3);
  const beat = beatFromProgress(progress);
  const hasVideo = Boolean(slide.videoUrl) && !videoFailed;
  const isWaitingForMedia =
    slide.isLoadingImage && !slide.imageUrl && !slide.videoUrl;

  const restart = useCallback(() => {
    setVideoFailed(false);
    setProgress(0);
    setPhase("intro");
    setRunNonce((n) => n + 1);
  }, []);

  // Reset decoded-frame state only when the video URL actually changes
  useEffect(() => {
    setVideoFailed(false);
    setVideoReady(
      Boolean(videoRef.current && videoRef.current.readyState >= 2),
    );
  }, [slide.videoUrl]);

  // Restart when slide changes or parent explicitly signals replay
  useEffect(() => {
    if (!isActive) return;
    restart();
  }, [slide.id, replaySignal, isActive, restart]);

  // Pause cleanly without resetting frame when covered by modal
  useEffect(() => {
    if (isActive) return;
    if (videoRef.current) videoRef.current.pause();
    setPhase((prev) => (prev === "ended" ? prev : "ended"));
  }, [isActive]);

  // Notify optional listeners (e.g. modal footer row underline)
  useEffect(() => {
    onBeatChange?.(beat, phase);
  }, [beat, phase, onBeatChange]);

  // Notify parent when playback naturally completes while stage is active
  useEffect(() => {
    if (isActive && prevPhaseRef.current === "playing" && phase === "ended") {
      onCompleteRef.current?.();
    }
    prevPhaseRef.current = phase;
  }, [phase, isActive]);

  // Intro -> playing (hold on intro card while S3 media URLs are still signing)
  useEffect(() => {
    if (!isActive || phase !== "intro" || isWaitingForMedia) return;

    if (hasVideo && videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }

    const timer = window.setTimeout(() => {
      setProgress(0);
      setPhase("playing");
    }, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [isActive, phase, isWaitingForMedia, hasVideo, slide.id, runNonce]);

  // Playback runner: real video OR timed image fallback
  useEffect(() => {
    if (!isActive || phase !== "playing" || isWaitingForMedia) return;

    if (hasVideo) {
      const vid = videoRef.current;
      if (vid) {
        vid.play().catch(() => {
          // Fall back cleanly to the animated image if mobile blocks/stalls video
          setVideoFailed(true);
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
  }, [
    isActive,
    phase,
    isWaitingForMedia,
    hasVideo,
    slide.id,
    slide.videoUrl,
    runNonce,
  ]);

  // Hold the video paused on its actual final frame
  useEffect(() => {
    if (phase === "ended" && videoRef.current) {
      videoRef.current.pause();
    }
  }, [phase]);

  return (
    <div
      className={`group/media relative overflow-hidden bg-slate-100 dark:bg-zinc-900 ${
        compact ? "h-56 w-full sm:h-full" : "aspect-video w-full"
      } ${isWaitingForMedia ? "animate-pulse" : ""}`}
    >
      {/* Permanent image base layer underneath so a blank grey box can never show */}
      {slide.imageUrl && (
        <motion.img
          key={slide.imageUrl}
          src={slide.imageUrl}
          alt={slide.exampleTarget}
          initial={{ scale: 1 }}
          animate={{ scale: !hasVideo && phase === "playing" ? 1.05 : 1 }}
          transition={{
            duration:
              !hasVideo && phase === "playing"
                ? IMAGE_PLAY_DURATION_MS / 1000
                : 0.4,
            ease: "linear",
          }}
          className={`absolute inset-0 h-full w-full object-cover ${
            compact ? "object-[50%_45%]" : "object-center"
          }`}
        />
      )}

      {/* Video layer fades in only once frame 0 is actually decoded */}
      {hasVideo && (
        <video
          key={slide.videoUrl}
          ref={videoRef}
          src={slide.videoUrl}
          poster={slide.imageUrl}
          muted
          playsInline
          preload="auto"
          onLoadedData={() => setVideoReady(true)}
          onPlaying={() => setVideoReady(true)}
          onError={() => {
            setVideoReady(false);
            setVideoFailed(true);
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (!el.duration || !Number.isFinite(el.duration)) return;
            setProgress(Math.min(1, el.currentTime / el.duration));
          }}
          onEnded={() => {
            setProgress(1);
            setPhase("ended");
          }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
            videoReady ? "opacity-100" : "opacity-0"
          } ${compact ? "object-[50%_45%]" : "object-center"}`}
        />
      )}

      {/* Soft bottom scrim fades in cleanly as the intro clears */}
      <AnimatePresence>
        {phase === "playing" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: MOTION_EASE }}
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-slate-950/80 via-slate-950/38 to-transparent ${
              compact ? "h-32" : "h-44"
            }`}
          />
        )}
      </AnimatePresence>

      {/* Solid intro card that cross-dissolves cleanly into the already-moving video */}
      <AnimatePresence>
        {phase === "intro" && (
          <VerbIntroCard
            key={`intro-${slide.id}-${runNonce}`}
            slide={slide}
            compact={compact}
          />
        )}
      </AnimatePresence>

      {/* Smoothly staggered caption overlay */}
      <AnimatePresence>
        {phase === "playing" && (
          <VerbCaptionOverlay
            key={`captions-${slide.id}-${runNonce}`}
            slide={slide}
            rows={rows}
            spotlightIdx={spotlightIdx}
            beat={beat}
            compact={compact}
          />
        )}
      </AnimatePresence>

      {/* Top-right expand button (inline only) */}
      {onExpand && (
        <div className="absolute right-3 top-2.5 z-30">
          <button
            type="button"
            onClick={onExpand}
            title="Expand theater view"
            aria-label="Expand theater view"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-slate-700 shadow-sm ring-1 ring-white backdrop-blur-md transition hover:bg-white hover:text-slate-950 dark:bg-zinc-900/85 dark:text-zinc-200 dark:ring-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Small frosted Replay button in bottom-right once video stops on last frame */}
      <AnimatePresence>
        {phase === "ended" && (
          <motion.button
            type="button"
            onClick={restart}
            aria-label={`Replay ${slide.verbBase}`}
            initial={{ opacity: 0, scale: 0.92, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.24, ease: MOTION_EASE }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            className={`absolute z-30 inline-flex items-center gap-1.5 rounded-full bg-white/90 font-bold text-slate-800 shadow-md ring-1 ring-white backdrop-blur-md transition-colors hover:bg-white hover:text-slate-950 dark:bg-zinc-900/90 dark:text-zinc-100 dark:ring-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-white ${
              compact
                ? "bottom-3 right-3 px-2.5 py-1 text-[11px]"
                : "bottom-4 right-4 px-3.5 py-1.5 text-xs"
            }`}
          >
            <RotateCcw className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
            Replay
          </motion.button>
        )}
      </AnimatePresence>

      {/* Hairline bottom progress bar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[3px] bg-white/25 dark:bg-white/15">
        {phase === "intro" && !isWaitingForMedia && (
          <motion.div
            key={`intro-bar-${slide.id}-${runNonce}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: INTRO_DURATION_MS / 1000, ease: "linear" }}
            className={`h-full origin-left opacity-70 ${slide.accentClass}`}
          />
        )}
        {phase === "playing" && (
          <div
            style={{ transform: `scaleX(${progress})` }}
            className={`h-full origin-left transition-transform duration-100 ease-linear ${slide.accentClass}`}
          />
        )}
      </div>
    </div>
  );
}