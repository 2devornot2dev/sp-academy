// components/foundation/graduation/milestone-graduation-view.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, BookOpen, Loader2, Mic, Trophy } from "lucide-react";
import { useS3Media } from "@/context/s3-context";
import { playSfx, preloadSfx, setSfxVolume, stopSfx } from "@/lib/sfx";
import { MAX_COURSE_MILESTONES } from "@/lib/foundation/curriculum-limits";
import type { GraduationData } from "@/lib/graduation/schemas";
import type { GraduationPageData } from "@/app/(dashboard)/foundation/actions/get-graduation-data";
import { GraduationVideoHero } from "./graduation-video-hero";
import { GraduationMasteredSpoons } from "./graduation-mastered-spoons";
import { GraduationNextSteps } from "./graduation-next-steps";

const BG_NORMAL_VOL = 0.42;
const BG_DUCKED_VOL = 0.12;
const CONFETTI_COLORS = ["#38BDF8", "#10B981", "#FACC15", "#A855F7", "#F43F5E"];
const DOPAMINE_EMOJIS = ["🎉", "🔥", "✨", "🏆", "💬", "⚡", "🥳", "🚀"];

interface FloatingEmoji {
  id: string;
  emoji: string;
  leftPct: number;
  driftX: number;
  rotate: number;
  scale: number;
  duration: number;
}

function fireGraduationConfetti(): () => void {
  const timers: number[] = [];

  confetti({
    particleCount: 130,
    spread: 100,
    startVelocity: 45,
    scalar: 1.1,
    origin: { x: 0.5, y: 0.55 },
    colors: CONFETTI_COLORS,
  });
  confetti({
    particleCount: 70,
    angle: 60,
    spread: 65,
    startVelocity: 55,
    origin: { x: 0, y: 0.7 },
    colors: CONFETTI_COLORS,
  });
  confetti({
    particleCount: 70,
    angle: 120,
    spread: 65,
    startVelocity: 55,
    origin: { x: 1, y: 0.7 },
    colors: CONFETTI_COLORS,
  });

  timers.push(
    window.setTimeout(() => {
      confetti({
        particleCount: 80,
        angle: 55,
        spread: 75,
        startVelocity: 50,
        origin: { x: 0.05, y: 0.65 },
        colors: CONFETTI_COLORS,
      });
      confetti({
        particleCount: 80,
        angle: 125,
        spread: 75,
        startVelocity: 50,
        origin: { x: 0.95, y: 0.65 },
        colors: CONFETTI_COLORS,
      });
    }, 350),
  );

  timers.push(
    window.setTimeout(() => {
      confetti({
        particleCount: 110,
        spread: 120,
        startVelocity: 35,
        gravity: 0.85,
        scalar: 1.15,
        origin: { x: 0.5, y: 0.35 },
        colors: CONFETTI_COLORS,
      });
    }, 750),
  );

  return () => timers.forEach((t) => window.clearTimeout(t));
}

export default function MilestoneGraduationView({
  data,
}: {
  data: GraduationPageData;
}) {
  const router = useRouter();
  const { graduation, isTrial } = data;
  const gradData =
    graduation.graduationData as unknown as GraduationData | null;

  const isFinalMilestone = graduation.milestoneIndex >= MAX_COURSE_MILESTONES;
  const displayMilestoneIndex = Math.min(
    graduation.milestoneIndex,
    MAX_COURSE_MILESTONES,
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isBgMusicOn, setIsBgMusicOn] = useState(true);
  const [hasCelebrated, setHasCelebrated] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);

  const spawnEmojiBurst = useCallback(() => {
    playSfx("spark");
    const batchId = `${Date.now()}-${Math.random()}`;
    const newItems: FloatingEmoji[] = Array.from({ length: 6 }).map((_, i) => ({
      id: `${batchId}-${i}`,
      emoji:
        DOPAMINE_EMOJIS[Math.floor(Math.random() * DOPAMINE_EMOJIS.length)],
      leftPct: 10 + Math.random() * 80,
      driftX: (Math.random() - 0.5) * 90,
      rotate: (Math.random() - 0.5) * 40,
      scale: 0.95 + Math.random() * 0.55,
      duration: 1.8 + Math.random() * 0.7,
    }));

    setFloatingEmojis((prev) => [...prev.slice(-30), ...newItems]);

    const newIds = new Set(newItems.map((e) => e.id));
    window.setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((e) => !newIds.has(e.id)));
    }, 2600);
  }, []);

  useEffect(() => {
    if (graduation.status !== "BUILDING") return;
    const interval = setInterval(() => {
      router.refresh();
    }, 3500);
    return () => clearInterval(interval);
  }, [graduation.status, router]);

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

  useEffect(() => {
    if (graduation.status === "READY" && !hasCelebrated) {
      setHasCelebrated(true);
      playSfx("graduation", { loop: true, volume: BG_NORMAL_VOL });
      return fireGraduationConfetti();
    }
  }, [graduation.status, hasCelebrated]);

  useEffect(() => {
    if (!isBgMusicOn) return;
    const isVoiceActive = isVideoPlaying || playingKey !== null;
    setSfxVolume(
      "graduation",
      isVoiceActive ? BG_DUCKED_VOL : BG_NORMAL_VOL,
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

  if (graduation.status === "BUILDING") {
    return (
      <div className="flex h-[calc(100dvh-3rem)] md:h-dvh w-full items-center justify-center animate-bg p-4">
        <div className="w-full max-w-md rounded-3xl border-2 border-b-[5px] border-slate-200 bg-white p-7 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
          <h2 className="text-xl font-black text-slate-900">
            {isFinalMilestone
              ? "Putting Your Final Graduation Together..."
              : "Putting Your Milestone Recap Together..."}
          </h2>
          <p className="mt-2 text-sm font-semibold text-slate-500">
            Milestone {displayMilestoneIndex} Boss defeated! Hang tight for a
            few seconds while your coach finishes recording.
          </p>
        </div>
      </div>
    );
  }

  if (graduation.status === "FAILED" || !gradData) {
    return (
      <div className="flex h-[calc(100dvh-3rem)] md:h-dvh w-full items-center justify-center animate-bg p-4">
        <div className="w-full max-w-md rounded-3xl border-2 border-b-[5px] border-slate-200 bg-white p-7 text-center shadow-xl space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white">
            <Trophy className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-black text-slate-900">
              {isFinalMilestone
                ? "Standard Course Complete!"
                : `Milestone ${displayMilestoneIndex} Cleared!`}
            </h2>
            <p className="text-sm font-semibold text-slate-500">
              {isFinalMilestone
                ? `You defeated the final Boss and mastered all ${MAX_COURSE_MILESTONES} Milestones!`
                : "You defeated the Boss and unlocked the next stage of your journey."}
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
    <div className="relative flex h-[calc(100dvh-3rem)] md:h-dvh w-full flex-col overflow-hidden animate-bg p-2.5 font-sans text-slate-900 sm:p-5">
      {/* Floating Dopamine Emoji Overlay (Spawns from bottom on Spoon card clicks!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      >
        <AnimatePresence>
          {floatingEmojis.map((item) => (
            <motion.span
              key={item.id}
              style={{ left: `${item.leftPct}%` }}
              initial={{ y: "100vh", x: 0, scale: 0.4, opacity: 0, rotate: 0 }}
              animate={{
                y: "8vh",
                x: item.driftX,
                scale: [0.4, item.scale, item.scale * 0.9],
                opacity: [0, 1, 1, 0],
                rotate: item.rotate,
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: item.duration,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute top-0 select-none text-3xl sm:text-4xl drop-shadow-md will-change-transform"
            >
              {item.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-2.5 sm:gap-3.5">
        <GraduationVideoHero
          gradData={gradData}
          videoUrl={videoUrl}
          coverUrl={coverUrl}
          nativeAudioUrl={nativeAudioUrl}
          targetAudioUrl={targetAudioUrl}
          s3Loading={s3Loading}
          isBgMusicOn={isBgMusicOn}
          playingKey={playingKey}
          onToggleBgMusic={toggleBgMusic}
          onVideoPlayChange={setIsVideoPlaying}
          onPlayUrl={playUrl}
        />

        <GraduationMasteredSpoons
          canDoItems={canDoItems}
          canDoAudioUrls={canDoAudioUrls}
          playingKey={playingKey}
          onPlayUrl={playUrl}
          onTriggerDopamineBurst={spawnEmojiBurst}
        />

        <GraduationNextSteps
          gradData={gradData}
          isTrial={isTrial}
          onLeavePage={() => stopSfx("graduation")}
        />
      </div>
    </div>
  );
}