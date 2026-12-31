// components/foundation/graduation/graduation-video-hero.tsx
"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  Loader2,
  Music,
  Play,
  Quote,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { GraduationData } from "@/lib/graduation/schemas";
import { MAX_COURSE_MILESTONES } from "@/lib/foundation/curriculum-limits";

interface GraduationVideoHeroProps {
  gradData: GraduationData;
  videoUrl?: string;
  coverUrl?: string;
  nativeAudioUrl?: string;
  targetAudioUrl?: string;
  s3Loading: boolean;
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

  const isFinalMilestone = gradData.milestoneIndex >= MAX_COURSE_MILESTONES;
  const displayMilestoneIndex = Math.min(
    gradData.milestoneIndex,
    MAX_COURSE_MILESTONES,
  );
  const displayBadgeTitle = isFinalMilestone
    ? gradData.badgeTitle.replace(
        /\bMilestone\s+\d+\b/i,
        `Milestone ${displayMilestoneIndex}`,
      )
    : gradData.badgeTitle;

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
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 sm:gap-3">
      {/* Compact Celebration Title Bar */}
      <div className="relative flex shrink-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/35 px-3 py-1 text-[10px] font-black tracking-wider text-amber-300 uppercase backdrop-blur-md sm:text-[11px]">
            <Trophy className="h-3.5 w-3.5" />
            <span>
              {isFinalMilestone
                ? `Final · M${displayMilestoneIndex} Cleared`
                : `M${displayMilestoneIndex} Cleared`}
            </span>
          </span>

          <h1 className="truncate text-base font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(15,23,42,0.3)] sm:text-2xl">
            {displayBadgeTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={onToggleBgMusic}
          aria-label={
            isBgMusicOn ? "Mute graduation music" : "Play graduation music"
          }
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black shadow-sm backdrop-blur-md transition ${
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
      </div>

      {/* PART 1: FLEX-1 VIDEO STAGE + COMPACT QUOTE & TOAST STRIP */}
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white shadow-2xl">
        {/* Flexible Cinema Video Container (Blurred backdrop replaces black letterbox bars!) */}
        <div className="relative min-h-0 flex-1 w-full overflow-hidden bg-[#0B1120]">
          {coverUrl && (
            <>
              <img
                src={coverUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-115 object-cover opacity-55 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-slate-950/35"
              />
            </>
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
              className="relative z-10 flex h-full w-full cursor-pointer items-center justify-center"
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
                className="h-full w-auto max-w-full object-contain shadow-2xl"
              />

              {/* Exact 3D Blue Play Button Overlay */}
              {!isVideoPlaying && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
                  <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-xl transition-transform hover:scale-105">
                    <Play className="ml-1 h-6 w-6 sm:h-7 sm:w-7 fill-current" />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={toggleVideoMute}
                className="absolute top-3 right-3 z-20 rounded-full border border-white/15 bg-slate-950/75 p-2 text-white backdrop-blur-md transition hover:bg-slate-900"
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
            <div className="relative z-10 flex h-full w-full items-center justify-center">
              <img
                src={coverUrl}
                alt={`${gradData.spriteName} celebration`}
                className="h-full w-auto max-w-full object-contain shadow-2xl"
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
                <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
              ) : (
                <Trophy className="h-12 w-12 text-emerald-400" />
              )}
            </div>
          )}
        </div>

        {/* Compact Coach Quote + Signature Toast Docked at Bottom of Video */}
        <div className="grid shrink-0 grid-cols-1 divide-y divide-slate-100 bg-white md:grid-cols-12 md:divide-x md:divide-y-0">
          <div className="flex items-center px-3.5 py-2 sm:px-5 sm:py-2.5 md:col-span-7">
            <p className="flex items-start gap-2 line-clamp-2 text-[11px] leading-snug font-bold text-slate-700 sm:text-xs">
              <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 rotate-180 text-blue-500" />
              <span>{gradData.speechNative}</span>
            </p>
          </div>

          <div className="flex items-center justify-between gap-2.5 bg-slate-50/70 px-3.5 py-2 sm:px-5 sm:py-2.5 md:col-span-5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-black text-slate-900 sm:text-sm">
                &ldquo;{gradData.speechTarget}&rdquo;
              </p>
              <p className="truncate text-[10px] font-semibold text-slate-500 sm:text-[11px]">
                {gradData.speechTargetGloss}
              </p>
            </div>

            {targetAudioUrl && (
              <button
                type="button"
                onClick={() => onPlayUrl("target-toast", targetAudioUrl)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-b-[3px] px-3 py-1.5 text-[11px] font-black text-white transition active:translate-y-0.5 active:border-b-0 ${
                  playingKey === "target-toast"
                    ? "border-emerald-700 bg-emerald-500"
                    : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 hover:brightness-105"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Hear</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}