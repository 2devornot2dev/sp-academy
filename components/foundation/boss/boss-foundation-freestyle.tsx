"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Heart,
  RotateCcw,
  Zap,
  Play,
  Volume2,
  VolumeX,
  Sparkles,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { useBossFoundation } from "@/context/boss-context";
import { useWordAudio } from "@/context/word-audio-context";
import { ExerciseBlock } from "./exercise-block";
import { playSfx, preloadSfx } from "@/lib/sfx";

interface Props {
  onEnd: () => void;
  onVictory?: () => void;
  onRetry: () => void;
  introVideoUrl?: string;
  coverImageUrl?: string;
  scenarioData?: unknown;
}

type BossStageMood = "default" | "happy" | "angry" | "sad" | "thinking";

function getBossMoodMotion(mood: BossStageMood) {
  switch (mood) {
    case "happy":
      return {
        scale: [1, 1.08, 1.02],
        y: [0, -6, 0],
      };
    case "angry":
      return {
        scale: [1, 1.05, 1.01],
        x: [0, -6, 6, -4, 4, 0],
      };
    case "sad":
      return {
        scale: [1, 0.96, 0.98],
        y: [0, 4, 2],
      };
    case "thinking":
      return {
        scale: 1,
        rotate: [0, -2, 2, 0],
      };
    default:
      return { scale: 1, x: 0, y: 0, rotate: 0 };
  }
}

const BOSS_MOOD_OVERLAY: Record<
  BossStageMood,
  { tint: string; badge: string | null }
> = {
  default: { tint: "bg-transparent", badge: null },
  happy: { tint: "bg-emerald-400/20", badge: "✨" },
  angry: { tint: "bg-rose-600/30", badge: "💢" },
  sad: { tint: "bg-indigo-900/25", badge: "💧" },
  thinking: { tint: "bg-indigo-500/15", badge: "💭" },
};

export default function BossFoundationFreestyle({
  onEnd,
  onVictory,
  onRetry,
  introVideoUrl,
  coverImageUrl,
}: Props) {
  const {
    boss,
    messages,
    bossAvatarUrl,
    getBossAvatarUrl,
    chances,
    xp,
    currentIndex,
    totalExercises,
    stageStatus,
    hasStartedExercises,
    isRecording,
    transcript,
    isProcessing,
    isAiProcessing,
    startExercises,
    submitExerciseAnswer,
    handleTimeOut,
    submitTurn,
    startRecording,
    stopRecording,
    playExerciseAudio,
    resolveAssetUrl,
    resetRecording,
    handleReplay,
  } = useBossFoundation();

  const { playWord, stopAudio: stopWordAudio } = useWordAudio();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasPlayedRef = useRef(false);
  const lastGradedMsgIdRef = useRef<string | number | null>(null);
  const prevStageStatusRef = useRef<string>(stageStatus);

  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [videoFinished, setVideoFinished] = useState(false);

  useEffect(() => {
    preloadSfx();
  }, []);

  const showThinking = isAiProcessing && !isRecording;
  const isCutsceneMode = Boolean(introVideoUrl && !hasStartedExercises);

  const hasPendingExercise = messages.some(
    (message) => message.exercise && message.status === "pending",
  );

  const progressPercent =
    totalExercises > 0
      ? Math.min((currentIndex / totalExercises) * 100, 100)
      : 0;

  const latestBossChatMsg = useMemo(
    () =>
      [...messages]
        .reverse()
        .find(
          (m) =>
            !m.exercise && m.role !== "user" && (m as any).sender !== "user",
        ) || null,
    [messages],
  );

  const activeExerciseMsg = useMemo(
    () =>
      [...messages]
        .reverse()
        .find((m) => m.exercise && m.status === "pending") ||
      [...messages].reverse().find((m) => Boolean(m.exercise)) ||
      null,
    [messages],
  );

  useEffect(() => {
    if (!latestBossChatMsg?.id) return;
    if (lastGradedMsgIdRef.current === latestBossChatMsg.id) return;

    if (latestBossChatMsg.status === "correct") {
      lastGradedMsgIdRef.current = latestBossChatMsg.id;
      playSfx("correct");
    } else if (latestBossChatMsg.status === "incorrect") {
      lastGradedMsgIdRef.current = latestBossChatMsg.id;
      playSfx("heart-lost");
    }
  }, [latestBossChatMsg?.id, latestBossChatMsg?.status]);

  useEffect(() => {
    if (prevStageStatusRef.current === stageStatus) return;
    prevStageStatusRef.current = stageStatus;

    if (stageStatus === "PASSED") {
      playSfx("victory");
      confetti({
        particleCount: 150,
        spread: 75,
        origin: { y: 0.6 },
        colors: ["#6366F1", "#10B981", "#F59E0B", "#EC4899"],
      });
    } else if (stageStatus === "FAILED") {
      playSfx("wrong");
    }
  }, [stageStatus]);

  const effectiveMood: BossStageMood = useMemo(() => {
    if (showThinking) return "thinking";
    if (latestBossChatMsg?.status === "correct") return "happy";
    if (latestBossChatMsg?.status === "incorrect") return "angry";
    const rawMood = latestBossChatMsg?.mood;
    if (rawMood === "happy" || rawMood === "angry" || rawMood === "sad") {
      return rawMood;
    }
    return "default";
  }, [showThinking, latestBossChatMsg]);

  const activeStageAvatarUrl = useMemo(() => {
    const moodUrl =
      effectiveMood === "happy"
        ? getBossAvatarUrl("happy")
        : effectiveMood === "angry"
          ? getBossAvatarUrl("angry")
          : effectiveMood === "sad"
            ? getBossAvatarUrl("sad")
            : getBossAvatarUrl("default");
    return moodUrl || bossAvatarUrl || getBossAvatarUrl("default");
  }, [effectiveMood, bossAvatarUrl, getBossAvatarUrl]);

  useEffect(() => {
    if (hasStartedExercises || hasPlayedRef.current) return;

    if (introVideoUrl) {
      const video = videoRef.current;
      if (!video) return;
      video.muted = false;
      setIsVideoMuted(false);
      hasPlayedRef.current = true;
      video.play().catch(() => {
        hasPlayedRef.current = false;
      });
      return;
    }

    if (boss?.introMessage) {
      hasPlayedRef.current = true;
      void playExerciseAudio(
        (boss as any)?.introAudioKey ?? null,
        boss.introMessage,
      );
    }
  }, [hasStartedExercises, introVideoUrl, boss, playExerciseAudio]);

  useEffect(() => {
    if (hasStartedExercises && videoRef.current) {
      videoRef.current.pause();
    }
  }, [hasStartedExercises]);

  const handleVideoClick = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      if (!hasPlayedRef.current) {
        video.muted = false;
        setIsVideoMuted(false);
        hasPlayedRef.current = true;
      }
      if (video.ended) video.currentTime = 0;
      video.play().catch((error) => {
        console.warn("Intro video could not play:", error);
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
    <div
      className={`relative z-10 mx-auto flex h-[calc(100dvh-4.5rem)] max-h-[900px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-b-[6px] shadow-2xl transition-colors duration-500 md:h-[calc(100dvh-2.5rem)] md:rounded-[2rem] ${
        isCutsceneMode
          ? "border-slate-800 border-b-slate-950 bg-[#0B1120]"
          : "border-slate-200/90 border-b-slate-300 bg-white"
      }`}
    >
      {/* Failed state overlay */}
      {stageStatus === "FAILED" && (
        <div className="absolute inset-0 z-50 flex animate-in flex-col items-center justify-center bg-white/95 p-6 sm:p-8 text-center backdrop-blur-sm duration-300 zoom-in-95">
          <div className="mb-5 h-24 w-24 sm:h-28 sm:w-28 overflow-hidden rounded-[2rem] border-2 border-b-[6px] border-rose-500 border-b-rose-800 bg-slate-900 shadow-xl">
            <img
              src={getBossAvatarUrl("angry") || bossAvatarUrl}
              alt={boss?.name || "Boss"}
              className="h-full w-full object-cover object-top"
            />
          </div>

          <h2 className="mb-2 text-2xl sm:text-3xl font-black text-slate-900">
            Out of Hearts!
          </h2>

          <p className="mb-7 max-w-sm text-sm font-bold text-slate-500">
            {boss?.name} was not impressed. Take a deep breath and challenge the
            arena again.
          </p>

          <button
            type="button"
            onClick={() => {
              playSfx("tap");
              onRetry();
            }}
            className="flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 py-4 text-sm font-black text-white shadow-xl shadow-blue-500/25 transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0"
          >
            <RotateCcw size={18} />
            <span>Retry Encounter</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx("tap");
              onEnd();
            }}
            className="mt-3 rounded-xl px-4 py-2 text-xs font-black text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            Exit to Learning Hub
          </button>
        </div>
      )}

      {/* =====================================================================
          1. SINGLE UNIFIED HUD BAR (Zero Double Stack, Zero Plastic Gradients)
          ===================================================================== */}
      <header
        className={`relative shrink-0 border-b px-4 py-3 sm:px-6 transition-colors duration-500 ${
          isCutsceneMode
            ? "border-white/10 bg-[#0B1120]/95 text-white"
            : "border-slate-200/80 bg-white text-slate-900"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          {/* Left: Clean Lives */}
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((heartIndex) => (
              <Heart
                key={heartIndex}
                size={17}
                className={`sm:h-[19px] sm:w-[19px] transition-all duration-300 ${
                  heartIndex <= chances
                    ? "scale-100 fill-rose-500 text-rose-500"
                    : isCutsceneMode
                      ? "scale-90 fill-white/10 text-white/20"
                      : "scale-90 fill-slate-200 text-slate-300"
                }`}
              />
            ))}
          </div>

          {/* Center: Integrated Slim Progress Track */}
          <div className="flex flex-1 max-w-md items-center gap-3">
            <div
              className={`h-2 flex-1 overflow-hidden rounded-full ${
                isCutsceneMode ? "bg-white/10" : "bg-slate-100"
              }`}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-emerald-400 transition-all duration-700 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span
              className={`shrink-0 text-[11px] font-black tabular-nums ${
                isCutsceneMode ? "text-slate-300" : "text-slate-500"
              }`}
            >
              {Math.min(currentIndex + 1, Math.max(1, totalExercises))}/
              {totalExercises}
            </span>
          </div>

          {/* Right: Clean XP Counter */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-black ${
              isCutsceneMode
                ? "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30"
                : "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
            }`}
          >
            <Zap size={13} className="fill-current" />
            <span className="tabular-nums">{xp} XP</span>
          </div>
        </div>
      </header>

      {/* =====================================================================
          2. STAGE VIEW: DARK CINEMATIC THEATER FOR INTRO -> CLEAN SCENE ARENA
          ===================================================================== */}
      {isCutsceneMode ? (
        /* CINEMATIC BOSS CUTSCENE STAGE */
        <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-5 sm:px-8 sm:py-6">
          {/* Atmospheric Blurred Cover Scene Backdrop */}
          {coverImageUrl && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <img
                src={coverImageUrl}
                alt=""
                className="h-full w-full scale-110 object-cover opacity-20 blur-2xl"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0B1120]/70 via-[#0B1120]/50 to-[#0B1120]" />
            </div>
          )}

          <div className="relative z-10 flex w-full max-w-2xl flex-col items-center space-y-4 animate-in fade-in zoom-in-95 duration-300">
            {/* Boss Spotlight Header Tag */}
            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-black tracking-widest text-sky-300 uppercase backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>{boss?.name || "Boss"} • Live Challenge</span>
            </div>

            {/* Video Stage Frame */}
            <div className="relative w-full overflow-hidden rounded-3xl border border-white/15 bg-black shadow-[0_28px_70px_rgba(0,0,0,0.65)] ring-1 ring-white/10">
              <div
                role="button"
                tabIndex={0}
                aria-label={
                  isVideoPlaying ? "Pause intro video" : "Play intro video"
                }
                onClick={handleVideoClick}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    handleVideoClick();
                  }
                }}
                className="relative aspect-[16/9] w-full cursor-pointer"
              >
                <video
                  ref={videoRef}
                  src={introVideoUrl}
                  poster={coverImageUrl}
                  preload="metadata"
                  playsInline
                  onPlay={() => setIsVideoPlaying(true)}
                  onPause={() => setIsVideoPlaying(false)}
                  onEnded={() => {
                    setIsVideoPlaying(false);
                    setVideoFinished(true);
                  }}
                  className="h-full w-full object-cover"
                />

                {!isVideoPlaying && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xl">
                      <Play className="ml-1 h-7 w-7 fill-current" />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={toggleVideoMute}
                  className="absolute top-3.5 right-3.5 rounded-full border border-white/15 bg-black/60 p-2 text-white backdrop-blur-md transition hover:bg-black/80"
                  title={isVideoMuted ? "Unmute video" : "Mute video"}
                >
                  {isVideoMuted ? (
                    <VolumeX className="h-4 w-4 text-slate-300" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Game-Style Translucent Subtitle Line */}
            {latestBossChatMsg?.text && (
              <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.07] px-4 py-3 text-left backdrop-blur-md sm:px-5">
                <p className="text-sm font-bold leading-relaxed text-white/95 sm:text-base">
                  &ldquo;{latestBossChatMsg.text}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => handleReplay(latestBossChatMsg.text!)}
                  title="Replay audio"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-sky-300 transition hover:bg-white/20"
                >
                  <Volume2 size={15} />
                </button>
              </div>
            )}

            {/* Proportional Centered CTA (Instead of stretched 1000px bottom bar) */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  playSfx("round-clear");
                  startExercises();
                }}
                className={`inline-flex items-center justify-center gap-2.5 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-8 py-3.5 text-sm sm:text-base font-black text-white shadow-xl shadow-blue-500/30 transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 ${
                  videoFinished ? "ring-4 ring-sky-400/50" : ""
                }`}
              >
                <span>
                  {isProcessing ? "Skip Intro & Enter Arena" : "Enter Arena"}
                </span>
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ACTIVE ARENA STAGE (Atmospheric Scene Header + Readable Exercise Canvas) */
        <>
          <div className="relative flex-1 overflow-y-auto bg-slate-50/70">
            {/* Subtle Atmospheric Scene Strip Behind Boss Portrait */}
            <div className="relative overflow-hidden border-b border-slate-200/70 bg-white px-4 pt-5 pb-4 sm:px-6">
              {coverImageUrl && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  <img
                    src={coverImageUrl}
                    alt=""
                    className="h-full w-full scale-105 object-cover object-top opacity-[0.14] blur-xs"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-white/40 via-white/75 to-white" />
                </div>
              )}

              <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center space-y-3 text-center">
                {/* Boss Portrait */}
                <div className="relative">
                  <div
                    className={`pointer-events-none absolute -inset-2.5 rounded-[2rem] blur-lg transition-all duration-500 ${
                      effectiveMood === "happy"
                        ? "bg-emerald-400/45"
                        : effectiveMood === "angry"
                          ? "bg-rose-500/45"
                          : effectiveMood === "sad"
                            ? "bg-amber-400/35"
                            : "bg-sky-400/25"
                    }`}
                  />

                  <motion.div
                    key={`box-${effectiveMood}-${latestBossChatMsg?.id}`}
                    animate={getBossMoodMotion(effectiveMood)}
                    transition={
                      effectiveMood === "thinking"
                        ? { duration: 1.8, repeat: Infinity, ease: "easeInOut" }
                        : { duration: 0.35, ease: "easeOut" }
                    }
                    className={`relative h-20 w-20 sm:h-24 sm:w-24 overflow-hidden rounded-[1.5rem] border-2 border-b-[5px] bg-slate-900 shadow-lg ${
                      effectiveMood === "happy"
                        ? "border-emerald-400 border-b-emerald-700"
                        : effectiveMood === "angry"
                          ? "border-rose-500 border-b-rose-800"
                          : effectiveMood === "sad"
                            ? "border-amber-400 border-b-orange-700"
                            : "border-sky-400 border-b-blue-800"
                    }`}
                  >
                    <img
                      src={activeStageAvatarUrl}
                      alt={boss?.name || "Boss"}
                      className="h-full w-full object-cover object-top"
                    />
                    <div
                      className={`pointer-events-none absolute inset-0 transition-colors duration-300 ${BOSS_MOOD_OVERLAY[effectiveMood].tint}`}
                    />
                  </motion.div>

                  <AnimatePresence mode="wait">
                    {BOSS_MOOD_OVERLAY[effectiveMood].badge && (
                      <motion.div
                        key={`emoji-${effectiveMood}-${latestBossChatMsg?.id}`}
                        initial={{ scale: 0, y: 6 }}
                        animate={{ scale: 1, y: 0 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 20,
                        }}
                        className="pointer-events-none absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center text-lg drop-shadow-md"
                      >
                        {BOSS_MOOD_OVERLAY[effectiveMood].badge}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <span
                    className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-b-2 px-3 py-0.5 text-[10px] font-black tracking-wider uppercase shadow-sm ${
                      effectiveMood === "happy"
                        ? "border-emerald-800 bg-emerald-400 text-slate-950"
                        : effectiveMood === "thinking"
                          ? "border-indigo-900 bg-indigo-500 text-white"
                          : effectiveMood === "angry"
                            ? "border-rose-950 bg-rose-500 text-white"
                            : "border-blue-900 bg-sky-400 text-slate-950"
                    }`}
                  >
                    {effectiveMood === "happy"
                      ? "🔥 Impressed"
                      : effectiveMood === "thinking"
                        ? "💭 Thinking..."
                        : effectiveMood === "angry"
                          ? "💢 Not Impressed"
                          : `👑 ${boss?.name || "Boss"}`}
                  </span>
                </div>

                {/* Boss Spoken Speech Card */}
                {latestBossChatMsg && (
                  <div
                    className={`mt-2 w-full max-w-2xl rounded-2xl border-2 border-b-4 px-4 py-2.5 sm:px-5 sm:py-3 text-center shadow-2xs transition-all ${
                      latestBossChatMsg.status === "correct"
                        ? "border-emerald-300 border-b-emerald-400 bg-emerald-50/95 text-emerald-950"
                        : latestBossChatMsg.status === "incorrect"
                          ? "border-rose-300 border-b-rose-400 bg-rose-50/95 text-rose-950"
                          : "border-slate-200 border-b-slate-300 bg-white/95 text-slate-900"
                    }`}
                  >
                    {(latestBossChatMsg.status === "correct" ||
                      latestBossChatMsg.status === "incorrect") && (
                      <div className="mb-1 flex items-center justify-center gap-1.5">
                        {latestBossChatMsg.status === "correct" ? (
                          <>
                            <CheckCircle2
                              size={14}
                              className="text-emerald-600"
                            />
                            <span className="text-[10px] font-black tracking-wider text-emerald-700 uppercase">
                              Correct! +50 XP
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle size={14} className="text-rose-600" />
                            <span className="text-[10px] font-black tracking-wider text-rose-700 uppercase">
                              Incorrect • -1 Heart
                            </span>
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-2.5">
                      <p className="text-sm font-black leading-snug sm:text-base">
                        &ldquo;{latestBossChatMsg.text}&rdquo;
                      </p>
                      {latestBossChatMsg.text && (
                        <button
                          type="button"
                          onClick={() => handleReplay(latestBossChatMsg.text!)}
                          title="Replay Boss audio"
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-blue-600 transition hover:bg-sky-100"
                        >
                          <Volume2 size={14} />
                        </button>
                      )}
                    </div>

                    {latestBossChatMsg.translation && (
                      <p className="mt-0.5 text-xs font-bold text-slate-500">
                        {latestBossChatMsg.translation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Active Exercise Canvas */}
            <div className="mx-auto flex max-w-3xl flex-col items-center px-3.5 py-4 sm:px-5 sm:py-5">
              {activeExerciseMsg && (
                <div className="flex w-full justify-center">
                  <ExerciseBlock
                    key={activeExerciseMsg.id}
                    message={activeExerciseMsg}
                    onSubmit={submitExerciseAnswer}
                    onSubmitVoice={submitTurn}
                    onTimeOut={handleTimeOut}
                    isRecording={isRecording}
                    isAiProcessing={isAiProcessing}
                    transcript={transcript}
                    startRecording={startRecording}
                    stopRecording={stopRecording}
                    resetRecording={resetRecording}
                    playExerciseAudio={playExerciseAudio}
                    resolveAssetUrl={resolveAssetUrl}
                    playWord={playWord}
                    stopWordAudio={stopWordAudio}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Bottom Control Bar */}
          <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
            {!hasStartedExercises ? (
              <button
                type="button"
                onClick={() => {
                  playSfx("round-clear");
                  startExercises();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 py-3.5 text-sm font-black text-white shadow-lg transition hover:brightness-110"
              >
                <span>I&apos;m Ready, Let&apos;s Begin</span>
                <ArrowRight size={18} />
              </button>
            ) : stageStatus === "PLAYING" ? (
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    isRecording
                      ? "animate-ping bg-emerald-500"
                      : isAiProcessing
                        ? "animate-pulse bg-indigo-500"
                        : "bg-sky-500"
                  }`}
                />
                <span className="text-xs sm:text-sm font-extrabold text-slate-600">
                  {hasPendingExercise
                    ? "Complete the active challenge above to continue..."
                    : isAiProcessing
                      ? `${boss?.name || "Boss"} is speaking...`
                      : "Preparing next challenge..."}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <p className="text-xs sm:text-sm font-black tracking-wider text-slate-700 uppercase">
                  Encounter {stageStatus}
                </p>
              </div>
            )}

            {stageStatus === "PASSED" && (
              <button
                type="button"
                onClick={() => {
                  playSfx("tap");
                  (onVictory ?? onEnd)();
                }}
                className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 px-8 py-3 text-sm font-black text-white shadow-xl shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 md:w-auto"
              >
                <span>Claim Victory</span>
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}