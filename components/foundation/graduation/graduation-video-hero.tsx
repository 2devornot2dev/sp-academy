// components/foundation/graduation/graduation-video-hero.tsx
"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import {
  Loader2,
  Music,
  Play,
  Quote,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { GraduationData } from "@/lib/graduation/schemas";

interface GraduationVideoHeroProps {
  gradData: GraduationData;
  videoUrl?: string;
  coverUrl?: string;
  nativeAudioUrl?: string;
  targetAudioUrl?: string;
  s3Loading: boolean;
  bossScore: number | null;
  bossTotal: number | null;
  isBgMusicOn: boolean;
  playingKey: string | null;
  onToggleBgMusic: () => void;
  onVideoPlayChange: (playing: boolean) => void;
  onPlayUrl: (id: string, url?: string) => void;
}

export function GraduationVideoHero({
  gradData,
  videoUrl,
  coverUrl,
  nativeAudioUrl,
  targetAudioUrl,
  s3Loading,
  bossScore,
  bossTotal,
  isBgMusicOn,
  playingKey,
  onToggleBgMusic,
  onVideoPlayChange,
  onPlayUrl,
}: GraduationVideoHeroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasAutoPlayedRef = useRef(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);

  // Attempt auto-play once when videoUrl resolves (falls back cleanly to showing the 3D blue Play button if blocked)
  useEffect(() => {
    if (!videoUrl || hasAutoPlayedRef.current) return;
    const video = videoRef.current;
    if (!video) return;

    hasAutoPlayedRef.current = true;
    video.muted = false;
    setIsVideoMuted(false);
    video.play().catch(() => {
      setIsVideoPlaying(false);
      onVideoPlayChange(false);
    });
  }, [videoUrl, onVideoPlayChange]);

  const handleVideoClick = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      if (video.ended) video.currentTime = 0;
      video.play().catch((err) => {
        console.warn("Graduation video could not play:", err);
      });
    } else {
      video.pause();
    }
  };

  const toggleVideoMute = (event: ReactMouseEvent) => {
    event.stopPropagation();
    const video = videoRef.current;
    const next = !isVideoMuted;
    if (video) video.muted = next;
    setIsVideoMuted(next);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. CENTERED CELEBRATION MARQUEE HEADER */}
      <div className="relative flex flex-col items-center text-center">
        <button
          type="button"
          onClick={onToggleBgMusic}
          aria-label={
            isBgMusicOn ? "Mute graduation music" : "Play graduation music"
          }
          title={
            isBgMusicOn ? "Mute victory anthem" : "Play victory anthem"
          }
          className={`absolute top-0 right-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-black shadow-sm backdrop-blur-md transition ${
            isBgMusicOn
              ? "border-white/30 bg-slate-950/35 text-white hover:bg-slate-950/50"
              : "border-white/20 bg-slate-950/20 text-white/60 hover:bg-slate-950/35"
          }`}
        >
          {isBgMusicOn ? (
            <Music className="h-3.5 w-3.5 text-amber-300" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">
            {isBgMusicOn ? "Anthem On" : "Muted"}
          </span>
        </button>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/35 px-3.5 py-1 text-[11px] font-black tracking-wider text-amber-300 uppercase shadow-sm backdrop-blur-md">
            <Trophy className="h-3.5 w-3.5" />
            <span>Milestone {gradData.milestoneIndex} Cleared</span>
          </span>

          {bossScore !== null && bossTotal && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/40 bg-emerald-950/40 px-3 py-1 text-[11px] font-black text-emerald-300 backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              Boss {bossScore}/{bossTotal}
            </span>
          )}
        </div>

        <h1 className="mt-2.5 max-w-2xl text-2xl font-black tracking-tight text-white drop-shadow-[0_2px_12px_rgba(15,23,42,0.3)] sm:text-4xl">
          {gradData.badgeTitle}
        </h1>
      </div>

      {/* 2. CENTER-STAGE VIDEO SHOWCASE + CUSTOM 3D PLAY BUTTON */}
      <section className="relative mx-auto w-full max-w-4xl overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-2xl">
        <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full bg-[#0B1120]">
          {coverUrl && (
            <img
              src={coverUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
            />
          )}

          {videoUrl ? (
            <div
              role="button"
              tabIndex={0}
              aria-label={
                isVideoPlaying
                  ? "Pause celebration video"
                  : "Play celebration video"
              }
              onClick={handleVideoClick}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  handleVideoClick();
                }
              }}
              className="relative z-10 h-full w-full cursor-pointer"
            >
              <video
                ref={videoRef}
                src={videoUrl}
                poster={coverUrl}
                preload="metadata"
                playsInline
                onPlay={() => {
                  setIsVideoPlaying(true);
                  onVideoPlayChange(true);
                }}
                onPause={() => {
                  setIsVideoPlaying(false);
                  onVideoPlayChange(false);
                }}
                onEnded={() => {
                  setIsVideoPlaying(false);
                  onVideoPlayChange(false);
                }}
                className="h-full w-full object-contain sm:object-cover"
              />

              {/* Exact Same 3D Blue Play Button Overlay as Boss Arena */}
              {!isVideoPlaying && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-xl transition-transform hover:scale-105">
                    <Play className="ml-1 h-6 w-6 sm:h-7 sm:w-7 fill-current" />
                  </div>
                </div>
              )}

              {/* Top-Right Mute Toggle (Matches Boss Arena) */}
              <button
                type="button"
                onClick={toggleVideoMute}
                className="absolute top-3.5 right-3.5 z-20 rounded-full border border-white/15 bg-slate-950/75 p-2 text-white backdrop-blur-md transition hover:bg-slate-900"
                title={isVideoMuted ? "Unmute video" : "Mute video"}
              >
                {isVideoMuted ? (
                  <VolumeX className="h-4 w-4 text-slate-300" />
                ) : (
                  <Volume2 className="h-4 w-4 text-emerald-400" />
                )}
              </button>
            </div>
          ) : coverUrl ? (
            <div className="relative z-10 h-full w-full">
              <img
                src={coverUrl}
                alt={`${gradData.spriteName} celebration`}
                className="h-full w-full object-cover"
              />
              {nativeAudioUrl && (
                <button
                  type="button"
                  onClick={() => onPlayUrl("native", nativeAudioUrl)}
                  className="absolute right-4 bottom-4 inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-xs font-black text-white shadow-xl active:translate-y-0.5 active:border-b-0"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Hear {gradData.spriteName}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="relative z-10 flex h-full w-full items-center justify-center">
              {s3Loading ? (
                <Loader2 className="h-9 w-9 animate-spin text-sky-400" />
              ) : (
                <Trophy className="h-14 w-14 text-emerald-400" />
              )}
            </div>
          )}
        </div>

        {/* Coach Quote + Target-Language Toast Bar */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 bg-gradient-to-b from-sky-50/40 to-white md:grid-cols-12 md:divide-x md:divide-y-0">
          <div className="flex items-center px-4 py-3.5 sm:px-6 md:col-span-7">
            <p className="flex items-start gap-2.5 text-xs leading-relaxed font-bold text-slate-700 sm:text-sm">
              <Quote className="mt-0.5 h-4 w-4 shrink-0 rotate-180 text-blue-500" />
              <span>{gradData.speechNative}</span>
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 bg-slate-50/60 px-4 py-3.5 sm:px-6 md:col-span-5">
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-black tracking-wider text-blue-600 uppercase">
                Signature Toast
              </span>
              <p className="truncate text-sm font-black text-slate-900 sm:text-base">
                &ldquo;{gradData.speechTarget}&rdquo;
              </p>
              <p className="truncate text-[11px] font-semibold text-slate-500">
                {gradData.speechTargetGloss}
              </p>
            </div>

            {targetAudioUrl && (
              <button
                type="button"
                onClick={() => onPlayUrl("target-toast", targetAudioUrl)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-b-[3px] px-3.5 py-2 text-xs font-black text-white transition active:translate-y-0.5 active:border-b-0 ${
                  playingKey === "target-toast"
                    ? "border-emerald-700 bg-emerald-500"
                    : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 hover:brightness-105"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Hear Toast</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}