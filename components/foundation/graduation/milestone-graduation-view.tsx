// components/foundation/graduation/milestone-graduation-view.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { ArrowRight, BookOpen, Loader2, Mic, Trophy } from "lucide-react";
import { useS3Media } from "@/context/s3-context";
import { playSfx, preloadSfx, setSfxVolume, stopSfx } from "@/lib/sfx";
import type { GraduationData } from "@/lib/graduation/schemas";
import type { GraduationPageData } from "@/app/(dashboard)/foundation/actions/get-graduation-data";
import { GraduationVideoHero } from "./graduation-video-hero";
import { GraduationMasteredSpoons } from "./graduation-mastered-spoons";
import { GraduationNextSteps } from "./graduation-next-steps";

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
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isBgMusicOn, setIsBgMusicOn] = useState(true);
  const [hasCelebrated, setHasCelebrated] = useState(false);

  // Poll while still BUILDING
  useEffect(() => {
    if (graduation.status !== "BUILDING") return;
    const interval = setInterval(() => {
      router.refresh();
    }, 3500);
    return () => clearInterval(interval);
  }, [graduation.status, router]);

  // Preload SFX & clean up voice + graduation music on unmount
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

  // Trigger confetti + FF-style graduation anthem when READY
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

  // Auto-duck background music when video or phrase audio speaks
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
    <div className="min-h-[calc(100dvh-3rem)] md:min-h-dvh w-full animate-bg px-3 py-5 font-sans text-slate-900 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-6">
        <GraduationVideoHero
          gradData={gradData}
          videoUrl={videoUrl}
          coverUrl={coverUrl}
          nativeAudioUrl={nativeAudioUrl}
          targetAudioUrl={targetAudioUrl}
          s3Loading={s3Loading}
          bossScore={bossScore}
          bossTotal={bossTotal}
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
        />

        <GraduationNextSteps
          gradData={gradData}
          isTrial={isTrial}
          showVoiceCloneTeaser={SHOW_VOICE_CLONE_TEASER}
          onLeavePage={() => stopSfx("graduation")}
        />
      </div>
    </div>
  );
}