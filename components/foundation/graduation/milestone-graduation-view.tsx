// components/foundation/graduation/milestone-graduation-view.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mic,
  Music,
  Play,
  Quote,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useS3Media } from "@/context/s3-context";
import {
  playSfx,
  preloadSfx,
  setSfxVolume,
  stopSfx,
} from "@/lib/sfx";
import type { GraduationData } from "@/lib/graduation/schemas";
import type { GraduationPageData } from "@/app/(dashboard)/foundation/actions/get-graduation-data";

// Flip to true in Phase 0.5 once Voice Cloning is wired
const SHOW_VOICE_CLONE_TEASER = false;

const BG_NORMAL_VOL = 0.42;
const BG_DUCKED_VOL = 0.12;

export default function MilestoneGraduationView({
  data,
}: {
  data: GraduationPageData;
}) {
  const router = useRouter();
  const { graduation, bossStage, isTrial } = data;
  const gradData =
    graduation.graduationData as unknown as GraduationData | null;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isBgMusicOn, setIsBgMusicOn] = useState(true);
  const [hasCelebrated, setHasCelebrated] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  // Poll while still BUILDING (e.g. user beat the Boss faster than Replicate finished)
  useEffect(() => {
    if (graduation.status !== "BUILDING") return;
    const interval = setInterval(() => {
      router.refresh();
    }, 3500);
    return () => clearInterval(interval);
  }, [graduation.status, router]);

  // Preload SFX & clean up voice + graduation music when leaving the page
  useEffect(() => {
    preloadSfx();
    return () => {
      stopSfx("graduation");
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Trigger confetti + background graduation anthem when READY
  useEffect(() => {
    if (graduation.status === "READY" && !hasCelebrated) {
      setHasCelebrated(true);
      playSfx("graduation", { loop: true, volume: BG_NORMAL_VOL });
      confetti({
        particleCount: 140,
        spread: 80,
        origin: { y: 0.55 },
        colors: ["#6366F1", "#10B981", "#F59E0B", "#EC4899"],
      });
    }
  }, [graduation.status, hasCelebrated]);

  // Automatically duck background graduation music whenever video or TTS audio is speaking
  useEffect(() => {
    if (!isBgMusicOn) return;
    const isVoiceActive = isVideoPlaying || playingKey !== null;
    setSfxVolume(
      "graduation",
      isVoiceActive ? BG_DUCKED_VOL : BG_NORMAL_VOL
    );
  }, [isVideoPlaying, playingKey, isBgMusicOn]);

  const toggleBgMusic = () => {
    if (isBgMusicOn) {
      stopSfx("graduation");
      setIsBgMusicOn(false);
    } else {
      const isVoiceActive = isVideoPlaying || playingKey !== null;
      playSfx("graduation", {
        loop: true,
        volume: isVoiceActive ? BG_DUCKED_VOL : BG_NORMAL_VOL,
      });
      setIsBgMusicOn(true);
    }
  };

  const canDoItems = gradData?.canDoItems || [];

  const s3Keys = useMemo(() => {
    const base: (string | undefined)[] = [
      graduation.videoS3Key ?? gradData?.videoS3Key ?? undefined,
      graduation.coverImageS3Key ?? gradData?.coverImageS3Key ?? undefined,
      graduation.audioNativeS3Key ?? gradData?.audioNativeS3Key ?? undefined,
      graduation.audioTargetS3Key ?? gradData?.audioTargetS3Key ?? undefined,
    ];
    for (const item of canDoItems) {
      base.push(item.audioS3Key ?? undefined);
    }
    return base;
  }, [graduation, gradData, canDoItems]);

  const { urls, isLoading: s3Loading } = useS3Media(s3Keys);
  const videoUrl = urls[0];
  const coverUrl = urls[1];
  const nativeAudioUrl = urls[2];
  const targetAudioUrl = urls[3];
  const canDoAudioUrls = urls.slice(4);

  const playUrl = (id: string, url?: string) => {
    if (!url) return;
    try {
      playSfx("tap");
      if (audioRef.current) audioRef.current.pause();
      if (playingKey === id) {
        setPlayingKey(null);
        return;
      }
      const a = new Audio(url);
      audioRef.current = a;
      setPlayingKey(id);
      a.onended = () => setPlayingKey(null);
      void a.play();
    } catch {
      setPlayingKey(null);
    }
  };

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || canDoItems.length === 0) return;
    const cardWidth = el.firstElementChild?.clientWidth || el.clientWidth;
    const idx = Math.round(el.scrollLeft / (cardWidth + 10));
    setActiveSlide(Math.min(canDoItems.length - 1, Math.max(0, idx)));
  };

  const scrollToSlide = (idx: number) => {
    const el = carouselRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child) {
      playSfx("tap");
      el.scrollTo({
        left: child.offsetLeft - 12,
        behavior: "smooth",
      });
      setActiveSlide(idx);
    }
  };

  // Compute Boss score pill from BossStage
  const bossRules = (bossStage?.scenarioData as any)?.rules;
  const bossTotal = bossRules?.totalExercises || null;
  const bossScore =
    typeof bossStage?.score === "number" ? Math.round(bossStage.score) : null;

  if (graduation.status === "BUILDING") {
    return (
      <div className="flex min-h-[calc(100dvh-3rem)] md:min-h-dvh w-full items-center justify-center animate-bg p-4">
        <div className="w-full max-w-md rounded-3xl border-2 border-b-[5px] border-slate-200 bg-white p-7 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
          <h2 className="text-xl font-black text-slate-900">
            Putting Your Milestone Recap Together...
          </h2>
          <p className="mt-2 text-sm font-semibold text-slate-500">
            Milestone {graduation.milestoneIndex} Boss defeated! Hang tight for
            a few seconds while your coach finishes recording.
          </p>
        </div>
      </div>
    );
  }

  if (graduation.status === "FAILED" || !gradData) {
    return (
      <div className="flex min-h-[calc(100dvh-3rem)] md:min-h-dvh w-full items-center justify-center animate-bg p-4">
        <div className="w-full max-w-md rounded-3xl border-2 border-b-[5px] border-slate-200 bg-white p-7 text-center shadow-xl space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white">
            <Trophy className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-black text-slate-900">
              Milestone {graduation.milestoneIndex} Cleared!
            </h2>
            <p className="text-sm font-semibold text-slate-500">
              You defeated the Boss and unlocked the next stage of your journey.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/books"
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 bg-white px-3 py-3 text-xs font-black text-slate-700 hover:bg-slate-50"
            >
              <BookOpen className="h-4 w-4 text-amber-600" />
              <span>Story Books</span>
            </Link>
            <Link
              href="/conversation"
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 bg-white px-3 py-3 text-xs font-black text-slate-700 hover:bg-slate-50"
            >
              <Mic className="h-4 w-4 text-purple-600" />
              <span>3-Min AI Chat</span>
            </Link>
          </div>
          <Link
            href="/learning-hub"
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 py-3.5 text-sm font-black text-white shadow-md"
          >
            <span>Continue to Learning Hub</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100dvh-3rem)] md:min-h-dvh w-full animate-bg px-2.5 py-3 font-sans text-slate-900 sm:px-6 sm:py-6">
      <div className="mx-auto w-full max-w-6xl">
        <div className="grid grid-cols-1 gap-3.5 sm:gap-5 lg:grid-cols-12 lg:items-start">
          {/* ================= LEFT / TOP COLUMN (7 cols on lg): VIDEO + COACH TOAST ================= */}
          <section className="overflow-hidden rounded-3xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white shadow-xl lg:col-span-7">
            {/* Compact Celebration Header Strip */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-emerald-50/90 via-sky-50/90 to-indigo-50/90 px-3.5 py-2.5 sm:px-5 sm:py-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-b-2 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-2xs">
                  <Trophy className="h-3.5 w-3.5" />
                </span>
                <h1 className="truncate text-xs font-black tracking-tight text-slate-900 sm:text-base">
                  {gradData.badgeTitle}
                </h1>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {bossScore !== null && bossTotal && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-100/90 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 sm:text-[11px]">
                    Boss {bossScore}/{bossTotal}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100/90 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-amber-900 uppercase">
                  <Sparkles className="h-2.5 w-2.5 text-amber-600" />
                  <span>M{gradData.milestoneIndex}</span>
                </span>

                {/* Background Graduation Music Toggle */}
                <button
                  type="button"
                  onClick={toggleBgMusic}
                  aria-label={
                    isBgMusicOn
                      ? "Mute graduation music"
                      : "Play graduation music"
                  }
                  title={
                    isBgMusicOn
                      ? "Mute graduation music"
                      : "Play graduation music"
                  }
                  className={`flex h-6 w-6 items-center justify-center rounded-full border transition ${
                    isBgMusicOn
                      ? "border-sky-200 bg-sky-100 text-blue-700 hover:bg-sky-200"
                      : "border-slate-200 bg-slate-100 text-slate-400 hover:bg-slate-200"
                  }`}
                >
                  {isBgMusicOn ? (
                    <Music className="h-3 w-3" />
                  ) : (
                    <VolumeX className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            {/* Edge-to-Edge Video Stage (Auto-ducks background music while playing!) */}
            <div className="relative aspect-[16/11] sm:aspect-[16/10] w-full bg-slate-950">
              {videoUrl ? (
                <video
                  src={videoUrl}
                  poster={coverUrl}
                  controls
                  autoPlay
                  playsInline
                  onPlay={() => setIsVideoPlaying(true)}
                  onPause={() => setIsVideoPlaying(false)}
                  onEnded={() => setIsVideoPlaying(false)}
                  className="h-full w-full object-cover"
                />
              ) : coverUrl ? (
                <div className="relative h-full w-full">
                  <img
                    src={coverUrl}
                    alt={`${gradData.spriteName} celebration`}
                    className="h-full w-full object-cover"
                  />
                  {nativeAudioUrl && (
                    <button
                      type="button"
                      onClick={() => playUrl("native", nativeAudioUrl)}
                      className="absolute right-3 bottom-3 inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-4 py-2 text-xs font-black text-white shadow-lg active:translate-y-0.5 active:border-b-0"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Hear {gradData.spriteName}</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  {s3Loading ? (
                    <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
                  ) : (
                    <Trophy className="h-12 w-12 text-emerald-400" />
                  )}
                </div>
              )}
            </div>

            {/* Unified Coach Quote + Target-Language Toast Bar */}
            <div className="divide-y divide-slate-100 bg-gradient-to-b from-sky-50/40 to-white">
              <div className="px-3.5 py-3 sm:px-5 sm:py-3.5">
                <p className="flex items-start gap-2 text-xs leading-relaxed font-bold text-slate-700 sm:text-sm">
                  <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 rotate-180 text-blue-500 sm:h-4 sm:w-4" />
                  <span>{gradData.speechNative}</span>
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 sm:px-5 sm:py-3">
                <div className="min-w-0 flex-1">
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
                    onClick={() => playUrl("target-toast", targetAudioUrl)}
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

          {/* ================= RIGHT / BOTTOM COLUMN (5 cols on lg): CAROUSEL + SIDE-BY-SIDE ACTIONS ================= */}
          <div className="flex flex-col gap-3.5 sm:gap-4 lg:col-span-5">
            {/* SCENE 2: LOOK WHAT YOU CAN DO NOW (Horizontal Swipe Carousel) */}
            <section className="overflow-hidden rounded-3xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white py-3.5 shadow-lg sm:py-4">
              <div className="mb-2.5 flex items-center justify-between gap-2 px-3.5 sm:px-5">
                <div>
                  <span className="text-[10px] font-black tracking-widest text-emerald-600 uppercase">
                    {canDoItems.length} Spoons Mastered
                  </span>
                  <h2 className="text-xs font-black tracking-tight text-slate-900 uppercase sm:text-sm">
                    Look What You Can Do Now
                  </h2>
                </div>

                {canDoItems.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        scrollToSlide(Math.max(0, activeSlide - 1))
                      }
                      disabled={activeSlide === 0}
                      aria-label="Previous phrase"
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="min-w-[2.2rem] text-center text-[11px] font-black text-slate-600">
                      {activeSlide + 1}/{canDoItems.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        scrollToSlide(
                          Math.min(canDoItems.length - 1, activeSlide + 1)
                        )
                      }
                      disabled={activeSlide === canDoItems.length - 1}
                      aria-label="Next phrase"
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Horizontal Snap Carousel Track */}
              <div
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3.5 pb-1 sm:px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {canDoItems.map((item, idx) => {
                  const audioUrl = canDoAudioUrls[idx];
                  const isPlaying = playingKey === `spoon-${item.spoonNumber}`;

                  return (
                    <div
                      key={item.spoonNumber}
                      onClick={() =>
                        audioUrl &&
                        playUrl(`spoon-${item.spoonNumber}`, audioUrl)
                      }
                      role={audioUrl ? "button" : undefined}
                      tabIndex={audioUrl ? 0 : undefined}
                      className={`flex w-[86%] shrink-0 snap-center flex-col justify-between rounded-2xl border-2 p-3.5 transition-all sm:w-[88%] ${
                        isPlaying
                          ? "border-emerald-500 bg-emerald-50/80 shadow-sm"
                          : "border-emerald-200/90 bg-gradient-to-br from-emerald-50/50 via-white to-teal-50/30 hover:border-emerald-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="inline-flex items-center gap-1 rounded-full bg-emerald-100/90 px-2 py-0.5 text-[10px] font-black tracking-wider text-emerald-800 uppercase">
                            <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                            <span className="truncate">
                              Spoon {item.spoonNumber}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-1 text-[11px] font-extrabold text-emerald-700">
                            {item.canDoNative}
                          </p>
                        </div>

                        {audioUrl && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playUrl(`spoon-${item.spoonNumber}`, audioUrl);
                            }}
                            aria-label={`Play Spoon ${item.spoonNumber} phrase`}
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-b-[3px] text-white transition active:translate-y-0.5 active:border-b-0 ${
                              isPlaying
                                ? "border-emerald-700 bg-emerald-500"
                                : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 hover:brightness-105"
                            }`}
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="mt-2.5 border-t border-emerald-100/80 pt-2">
                        <p className="text-sm leading-snug font-black text-slate-900 sm:text-base">
                          &ldquo;{item.targetSentence}&rdquo;
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-slate-500">
                          {item.nativeSentence}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Interactive Pagination Dots */}
              {canDoItems.length > 1 && (
                <div className="mt-2.5 flex items-center justify-center gap-1.5">
                  {canDoItems.map((item, idx) => (
                    <button
                      key={item.spoonNumber}
                      type="button"
                      onClick={() => scrollToSlide(idx)}
                      aria-label={`Go to Spoon ${item.spoonNumber}`}
                      className={`h-1.5 rounded-full transition-all ${
                        activeSlide === idx
                          ? "w-5 bg-emerald-500"
                          : "w-1.5 bg-slate-200 hover:bg-slate-300"
                      }`}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* SCENE 3 (PHASE 0.5): VOICE CLONE SLOT */}
            {SHOW_VOICE_CLONE_TEASER && (
              <section className="rounded-3xl border-2 border-dashed border-indigo-300 bg-indigo-50/60 p-3.5">
                <p className="text-xs font-black text-indigo-900">
                  Voice Cloning (Phase 0.5)
                </p>
              </section>
            )}

            {/* SCENE 4: USE IT BEFORE YOU LOSE IT (Side-by-Side 2-Col Grid on Mobile & Desktop!) */}
            <section className="rounded-3xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white p-3.5 shadow-lg sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-black tracking-tight text-slate-900 uppercase sm:text-sm">
                    Use It Before You Lose It
                  </h2>
                  <p className="text-[11px] font-semibold text-slate-500 sm:text-xs">
                    Lock in{" "}
                    <span className="font-extrabold text-slate-700">
                      {gradData.milestoneTheme}
                    </span>{" "}
                    right now:
                  </p>
                </div>
              </div>

              {/* Always 2 Columns Side-by-Side */}
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/books"
                  onClick={() => stopSfx("graduation")}
                  className="group flex flex-col justify-between rounded-2xl border-2 border-b-4 border-amber-200 border-b-amber-300 bg-gradient-to-b from-amber-50/80 to-orange-50/40 p-3 transition hover:-translate-y-0.5 hover:border-amber-400 active:translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 shadow-2xs">
                        <BookOpen className="h-4 w-4" />
                      </div>
                      <h3 className="text-xs font-black leading-tight text-slate-900 sm:text-sm">
                        Story Books
                      </h3>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[11px] leading-snug font-semibold text-slate-600">
                      Spot your new phrases inside a real 5-min story.
                    </p>
                  </div>

                  <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-black text-amber-800">
                    <span>Read Now</span>
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>

                <Link
                  href="/conversation"
                  onClick={() => stopSfx("graduation")}
                  className="group flex flex-col justify-between rounded-2xl border-2 border-b-4 border-purple-200 border-b-purple-300 bg-gradient-to-b from-purple-50/80 to-indigo-50/40 p-3 transition hover:-translate-y-0.5 hover:border-purple-400 active:translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-purple-900 bg-gradient-to-b from-violet-500 to-purple-700 text-white shadow-2xs">
                        <Mic className="h-4 w-4" />
                      </div>
                      <h3 className="text-xs font-black leading-tight text-slate-900 sm:text-sm">
                        3-Min AI Chat
                      </h3>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[11px] leading-snug font-semibold text-slate-600">
                      Live voice practice on {gradData.milestoneTheme}.
                    </p>
                  </div>

                  <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-black text-purple-800">
                    <span>Start Chat</span>
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </div>

              {/* Up Next Teaser + Primary 3D CTA Button */}
              <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/80 space-y-2.5">
                <p className="text-[11px] leading-snug font-bold text-slate-600 sm:text-xs">
                  <span className="font-black text-blue-700 uppercase">
                    Up Next:{" "}
                  </span>
                  {gradData.nextMilestoneTeaser}
                </p>

                <Link
                  href="/learning-hub"
                  onClick={() => stopSfx("graduation")}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 py-3.5 text-sm font-black text-white shadow-md shadow-blue-500/20 transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0"
                >
                  <span>
                    {isTrial && gradData.milestoneIndex === 1
                      ? "Back to Learning Hub (Unlock Milestone 2)"
                      : `Continue to Milestone ${gradData.milestoneIndex + 1}`}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}