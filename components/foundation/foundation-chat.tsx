// components/foundation/foundation-chat.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useVoiceAssistant,
  useDataChannel,
  TrackToggle,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Timer,
  Check,
  Target,
  Volume2,
  VolumeX,
  Loader2,
  Sparkles,
  MessageSquare,
  Flame,
} from "lucide-react";
import { FoundationFreestyleChatBubble } from "./foundation-freestye-chat-bubble";
import { useMatrix } from "@/context/matrix-context";
import { useSprite } from "@/context/sprite-context";
import { useSpeak } from "@/hooks/use-speak";
import { toast } from "sonner";
import { playSfx } from "@/lib/sfx";

type PartnerMood = "default" | "happy" | "thinking" | "sad";

function getPartnerMoodMotion(mood: PartnerMood) {
  switch (mood) {
    case "happy":
      return {
        scale: [1, 1.12, 1.03],
        y: [0, -8, 0],
        rotate: [0, -3, 3, 0],
      };
    case "thinking":
      return {
        scale: 1,
        rotate: [0, -2.5, 2, 0],
      };
    case "sad":
      return {
        scale: [1, 0.96, 0.98],
        y: [0, 4, 2],
      };
    default:
      return { scale: 1, x: 0, y: 0, rotate: 0 };
  }
}

const normalizeText = (s: string) =>
  (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

function doesSpeechMatchChunk(spoken: string, targetChunk: string): boolean {
  const normSpoken = normalizeText(spoken);
  const normChunk = normalizeText(targetChunk);
  if (!normSpoken || !normChunk) return false;
  if (normSpoken.includes(normChunk)) return true;

  const targetWords = normChunk.split(" ").filter((w) => w.length > 2);
  if (targetWords.length === 0) return false;

  const spokenSet = new Set(normSpoken.split(" "));
  const hits = targetWords.filter((w) => spokenSet.has(w)).length;
  return hits / targetWords.length >= 0.75;
}

function useSceneAmbience(enabled: boolean, isDucked: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    if (!enabled) {
      if (ctxRef.current && ctxRef.current.state !== "closed") {
        ctxRef.current.close().catch(() => {});
      }
      ctxRef.current = null;
      masterGainRef.current = null;
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.025;
      master.connect(ctx.destination);
      masterGainRef.current = master;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 320;
      filter.connect(master);

      const freqs = [130.81, 164.81, 196.0, 246.94];
      const oscs = freqs.map((f) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = f;
        osc.connect(filter);
        osc.start();
        return osc;
      });

      return () => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {}
        });
        if (ctx.state !== "closed") {
          ctx.close().catch(() => {});
        }
      };
    } catch {
      return;
    }
  }, [enabled]);

  useEffect(() => {
    const ctx = ctxRef.current;
    const gain = masterGainRef.current;
    if (!ctx || !gain) return;
    const targetVol = isDucked ? 0.008 : 0.025;
    gain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.25);
  }, [isDucked]);
}

function LiveKitChatInner({
  session,
  onEnd,
}: {
  session: any;
  onEnd: () => void;
}) {
  const { state: agentState } = useVoiceAssistant();
  const { trackInteraction } = useMatrix();
  const { spriteName, avatarSrc: spriteAvatarSrc } = useSprite();
  const { speak, isPlaying: isTtsPlaying } = useSpeak();

  const [messages, setMessages] = useState<any[]>([]);
  const [streamingUserTurn, setStreamingUserTurn] = useState<{
    text: string;
    isFinal: boolean;
  } | null>(null);

  const [completedChunks, setCompletedChunks] = useState<Set<string>>(
    new Set(),
  );
  const [activeReaction, setActiveReaction] = useState<{
    id: number;
    emoji: string;
    mood: string;
    label?: string;
  } | null>(null);

  const [showFullHistory, setShowFullHistory] = useState(false);
  const [ambienceOn, setAmbienceOn] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(150);
  const [isEnding, setIsEnding] = useState(false);

  const freestyleData = session?.freestyleData || {};
  const nativeSentence = freestyleData?.nativeSentence;
  const starterHintTarget =
    freestyleData?.starterHintTarget || freestyleData?.targetSentence;
  const requiredChunks: string[] = useMemo(
    () => freestyleData?.requiredChunks || freestyleData?.targetPhrases || [],
    [freestyleData?.requiredChunks, freestyleData?.targetPhrases],
  );

  const partnerName = session?.partnerName || spriteName || "Partner";
  const partnerAvatars = session?.partnerAvatars || {
    default: session?.aiAvatarUrl || spriteAvatarSrc || "/sprite-m.png",
    happy: session?.aiAvatarUrl || spriteAvatarSrc || "/sprite-m.png",
    sad: session?.aiAvatarUrl || spriteAvatarSrc || "/sprite-m.png",
    angry: session?.aiAvatarUrl || spriteAvatarSrc || "/sprite-m.png",
  };
  const partnerGender: "male" | "female" =
    session?.voiceGender === "female" ? "female" : "male";

  const coachName = session?.coachName || spriteName || "Vox";
  const coachAvatarUrl =
    session?.coachAvatarUrl || spriteAvatarSrc || "/sprite-m.png";

  useSceneAmbience(
    ambienceOn,
    agentState === "speaking" || Boolean(streamingUserTurn),
  );

  const [liveHint, setLiveHint] = useState<{
    starter: string;
    translation?: string;
    coachingTip?: string;
  }>({
    starter: starterHintTarget || requiredChunks[0] || "",
    translation: nativeSentence || "",
    coachingTip: `${coachName}'s Tip: Weave in your target phrases!`,
  });
  const [isHintLoading, setIsHintLoading] = useState(false);

  const sessionStartRef = useRef(Date.now());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const completedChunksRef = useRef<Set<string>>(new Set());
  const autoEndedRef = useRef(false);

  useEffect(() => {
    completedChunksRef.current = completedChunks;
  }, [completedChunks]);

  const checkAndMarkChunks = useCallback(
    (spokenText: string) => {
      if (!spokenText || requiredChunks.length === 0) return;
      setCompletedChunks((prev) => {
        const next = new Set(prev);
        let changed = false;
        requiredChunks.forEach((chunk) => {
          if (!next.has(chunk) && doesSpeechMatchChunk(spokenText, chunk)) {
            next.add(chunk);
            changed = true;
          }
        });
        if (changed) {
          playSfx("spark");
          setActiveReaction({
            id: Date.now(),
            emoji: "🔥",
            mood: "happy",
            label: "Phrase Nailed!",
          });
          setTimeout(() => setActiveReaction(null), 3200);
          completedChunksRef.current = next;
          return next;
        }
        return prev;
      });
    },
    [requiredChunks],
  );

  const userTurnCount = useMemo(
    () => messages.filter((m) => m.role === "user").length,
    [messages],
  );

  const allChunksCompleted =
    requiredChunks.length > 0 &&
    completedChunks.size >= requiredChunks.length;

  const missionGoalsMet = allChunksCompleted && userTurnCount >= 3;

  const nextUnmatchedChunk = useMemo(
    () => requiredChunks.find((c) => !completedChunks.has(c)) || null,
    [requiredChunks, completedChunks],
  );

  const handlePlayPhraseAudio = (text?: string) => {
    if (!text || isTtsPlaying) return;
    void speak(text, session?.targetLanguage || "fr-FR", 0.95, partnerGender);
  };

  const refreshReplyLifeline = useCallback(
    async (aiText: string, aiTranslation?: string | null) => {
      const nextChunk =
        requiredChunks.find((c) => !completedChunksRef.current.has(c)) || "";

      if (!session?.userId) {
        if (nextChunk) {
          setLiveHint((prev) => ({
            ...prev,
            starter: nextChunk,
            coachingTip: `${coachName}: Reply to ${partnerName} using "${nextChunk}"`,
          }));
        }
        return;
      }

      setIsHintLoading(true);
      try {
        const res = await fetch(
          `/api/users/${session.userId}/freestyle/create`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "HINT",
              aiText,
              aiTranslation,
              nextTargetChunk: nextChunk,
              level: freestyleData?.level || "ZERO",
              nativeLanguage: session?.nativeLanguage || "en-US",
              targetLanguage: session?.targetLanguage || "fr-FR",
            }),
          },
        );

        if (res.ok) {
          const data = await res.json();
          if (data.aiTranslation) {
            setMessages((prev) =>
              prev.map((m) =>
                m.role === "assistant" && m.text === aiText && !m.translation
                  ? { ...m, translation: data.aiTranslation }
                  : m,
              ),
            );
          }
          setLiveHint({
            starter: data.starter || nextChunk || starterHintTarget || "",
            translation: data.translation || "",
            coachingTip:
              data.coachingTip ||
              (nextChunk
                ? `${coachName}: Try replying with "${nextChunk}"!`
                : `${coachName}: Great job! Give ${partnerName} one more natural reply.`),
          });
        }
      } catch {
        // Ignore network blips
      } finally {
        setIsHintLoading(false);
      }
    },
    [
      coachName,
      freestyleData?.level,
      partnerName,
      requiredChunks,
      session?.nativeLanguage,
      session?.targetLanguage,
      session?.userId,
      starterHintTarget,
    ],
  );

  const handleFinishSession = useCallback(async () => {
    if (isEnding) return;
    setIsEnding(true);

    const duration = Math.round((Date.now() - sessionStartRef.current) / 1000);
    const toastId = toast.loading("Completing roleplay mission...", {
      description: `Saving your progress with ${partnerName}.`,
    });

    try {
      await fetch("/api/foundation/freestyle/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...session,
          sessionId: session.id,
          messages,
          mistakes: [],
          duration,
        }),
      });

      toast.success("Roleplay Mission Complete! 🎉", { id: toastId });
    } catch {
      toast.dismiss(toastId);
    } finally {
      onEnd();
    }
  }, [isEnding, messages, onEnd, partnerName, session]);

  const handleFinishRef = useRef(handleFinishSession);
  handleFinishRef.current = handleFinishSession;

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void handleFinishRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (
      !autoEndedRef.current &&
      !isEnding &&
      missionGoalsMet &&
      agentState !== "speaking"
    ) {
      autoEndedRef.current = true;
      const t = setTimeout(() => {
        void handleFinishRef.current();
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [missionGoalsMet, isEnding, agentState]);

  useDataChannel("spoon-meta", (msg) => {
    try {
      const payload = JSON.parse(new TextDecoder().decode(msg.payload));

      if (payload.type === "AI_REACTION") {
        setActiveReaction({
          id: Date.now(),
          emoji: payload.emoji,
          mood: payload.mood,
          label: payload.label,
        });
        setTimeout(() => setActiveReaction(null), 4000);
        return;
      }

      if (payload.type === "USER_TRANSCRIPT_STREAM" && payload.text) {
        const text = String(payload.text).trim();
        const isFinal = Boolean(payload.isFinal);
        setStreamingUserTurn({ text, isFinal });
        checkAndMarkChunks(text);
        return;
      }

      if (payload.type === "AGENT_TURN") {
        const aiText = payload.text || "";
        const aiTrans =
          payload.translation ||
          payload.nativeText ||
          payload.englishTranslation ||
          null;

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + Math.random(),
            role: "assistant",
            text: aiText,
            translation: aiTrans,
          },
        ]);

        if (payload.suggestedTarget) {
          setLiveHint({
            starter: payload.suggestedTarget,
            translation: payload.suggestedNative || "",
            coachingTip: `${coachName}: Reply to ${partnerName}`,
          });
        } else if (aiText) {
          void refreshReplyLifeline(aiText, aiTrans);
        }
        return;
      }

      if (payload.type === "TURN_META" && payload.role === "user") {
        const spokenText = payload.originalText || "";
        const pron = payload.pronunciation;

        setStreamingUserTurn(null);
        checkAndMarkChunks(spokenText);

        const overallScore = pron?.pronScore ?? pron?.accuracyScore ?? 85;
        requiredChunks.forEach((chunk) => {
          if (doesSpeechMatchChunk(spokenText, chunk)) {
            trackInteraction(chunk, {
              spokenAttempt: true,
              spokenScore: overallScore,
              tappedCorrect: overallScore >= 70 ? 1 : 0,
              tappedWrong: overallScore < 70 ? 1 : 0,
            });
          }
        });

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + Math.random(),
            role: "user",
            text: spokenText,
            isAnalyzingPronunciation: false,
            pronunciationScore: pron
              ? {
                  accuracyScore: pron.accuracyScore,
                  fluencyScore: pron.fluencyScore,
                  score: pron.pronScore ?? pron.accuracyScore,
                  words: pron.words ?? [],
                }
              : undefined,
          },
        ]);
      }
    } catch (err) {
      console.warn("Failed to parse spoon-meta packet:", err);
    }
  });

  useEffect(() => {
    if (showFullHistory) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, streamingUserTurn, showFullHistory]);

  const latestAiMsg = useMemo(
    () => [...messages].reverse().find((m) => m.role === "assistant") || null,
    [messages],
  );
  const latestUserMsg = useMemo(
    () => [...messages].reverse().find((m) => m.role === "user") || null,
    [messages],
  );

  const effectiveMood: PartnerMood = useMemo(() => {
    if (agentState === "thinking") return "thinking";
    if (
      activeReaction?.mood === "happy" ||
      (latestUserMsg?.pronunciationScore?.score ?? 0) >= 80
    ) {
      return "happy";
    }
    if (activeReaction?.mood === "sad") return "sad";
    return "default";
  }, [agentState, activeReaction, latestUserMsg]);

  const activePortraitSrc =
    effectiveMood === "happy"
      ? partnerAvatars.happy
      : effectiveMood === "sad"
        ? partnerAvatars.sad
        : partnerAvatars.default;

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const displaySuggestion =
    liveHint.starter || nextUnmatchedChunk || starterHintTarget || "";

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-2 sm:gap-2.5">
      <RoomAudioRenderer />

      {/* 1. COMPACT SINGLE-LINE GOAL + CONTROLS STRIP */}
      <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl bg-slate-50 px-2.5 py-1.5 sm:px-4 sm:py-2 ring-1 ring-slate-200/80 dark:bg-zinc-950/80 dark:ring-zinc-800">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto sm:flex-wrap [&::-webkit-scrollbar]:hidden">
          {requiredChunks.map((chunk, idx) => {
            const hit = completedChunks.has(chunk);
            return (
              <button
                key={chunk}
                type="button"
                onClick={() => handlePlayPhraseAudio(chunk)}
                title="Tap to hear pronunciation"
                className={`inline-flex shrink-0 items-center gap-1 rounded-lg border-b-2 px-2.5 py-1 text-[11px] font-black whitespace-nowrap transition-all active:translate-y-0.5 ${
                  hit
                    ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-xs"
                    : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100/70 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                }`}
              >
                {hit ? (
                  <Check size={11} strokeWidth={3.5} />
                ) : (
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-200/90 text-[9px] font-black text-amber-950 dark:bg-amber-500/30 dark:text-amber-200">
                    {idx + 1}
                  </span>
                )}
                <span>{chunk}</span>
                <Volume2
                  size={10}
                  className={hit ? "text-emerald-100" : "text-amber-600 dark:text-amber-400"}
                />
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAmbienceOn((prev) => !prev)}
            title={ambienceOn ? "Mute scene ambience" : "Enable scene ambience"}
            className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[10px] font-black transition ${
              ambienceOn
                ? "border-sky-200 bg-sky-50 text-blue-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300"
                : "border-slate-200 bg-white text-slate-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-500"
            }`}
          >
            {ambienceOn ? <Volume2 size={11} /> : <VolumeX size={11} />}
            <span className="hidden sm:inline">Vibe</span>
          </button>

          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => setShowFullHistory((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[10px] font-black transition ${
                showFullHistory
                  ? "border-indigo-300 bg-indigo-100 text-indigo-800 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              }`}
            >
              <MessageSquare size={11} />
              <span className="hidden sm:inline">
                {showFullHistory ? "Stage" : "Chat"}
              </span>
            </button>
          )}

          <div className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-black text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Sparkles size={11} className="text-indigo-500 dark:text-indigo-400" />
            <span>{Math.min(userTurnCount, 3)}/3</span>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1 text-[11px] font-black text-slate-800 shadow-2xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
            <Timer size={12} className="text-blue-600 dark:text-rose-400" />
            <span>
              {mins}:{secs}
            </span>
          </div>
        </div>
      </div>

      {/* 2. 1-ON-1 MILESTONE CHARACTER STAGE */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-slate-200/80 bg-slate-50/70 shadow-inner dark:border-zinc-800 dark:bg-zinc-950/80">
        {session?.sceneBackdropUrl && !showFullHistory && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden opacity-20">
            <img
              src={session.sceneBackdropUrl}
              alt=""
              className="h-full w-full object-cover blur-xs"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-slate-50 dark:to-zinc-950" />
          </div>
        )}

        {activeReaction && (
          <div
            key={activeReaction.id}
            className="absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border-2 border-b-4 border-emerald-400 bg-white px-4 py-1 shadow-xl animate-in zoom-in-75 fade-in duration-200 dark:border-emerald-500/70 dark:bg-zinc-900"
          >
            <span className="animate-bounce text-lg">
              {activeReaction.emoji}
            </span>
            <span className="text-[11px] font-black tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
              {activeReaction.label || activeReaction.mood}
            </span>
          </div>
        )}

        {!showFullHistory ? (
          <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto px-3 py-3 sm:px-6 sm:py-4">
            <div className="relative flex flex-col items-center">
              <div
                className={`pointer-events-none absolute -inset-2.5 rounded-[2rem] blur-lg transition-all duration-500 ${
                  effectiveMood === "happy"
                    ? "bg-emerald-400/50"
                    : effectiveMood === "thinking"
                      ? "bg-indigo-400/40"
                      : "bg-sky-400/30 dark:bg-rose-500/35"
                }`}
              />

              <AnimatePresence>
                <motion.div
                  key={`ring-${effectiveMood}-${messages.length}`}
                  initial={{ scale: 0.9, opacity: 0.8 }}
                  animate={{ scale: 1.3, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.55, ease: "easeOut" }}
                  className={`pointer-events-none absolute inset-0 rounded-[1.5rem] border-4 ${
                    effectiveMood === "happy"
                      ? "border-emerald-400"
                      : effectiveMood === "thinking"
                        ? "border-indigo-400"
                        : "border-sky-400 dark:border-rose-500"
                  }`}
                />
              </AnimatePresence>

              <motion.div
                key={`portrait-${effectiveMood}`}
                animate={getPartnerMoodMotion(effectiveMood)}
                transition={
                  effectiveMood === "thinking"
                    ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
                    : { duration: 0.4, ease: "easeOut" }
                }
                className={`relative h-20 w-20 sm:h-24 sm:w-24 overflow-hidden rounded-[1.5rem] border-2 border-b-[5px] bg-slate-900 shadow-lg ${
                  effectiveMood === "happy"
                    ? "border-emerald-400 border-b-emerald-700"
                    : effectiveMood === "thinking"
                      ? "border-indigo-400 border-b-indigo-800"
                      : "border-sky-400 border-b-blue-800 dark:border-rose-500 dark:border-b-rose-900"
                }`}
              >
                <img
                  src={activePortraitSrc}
                  alt={partnerName}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = coachAvatarUrl;
                  }}
                  className="h-full w-full object-cover object-top"
                />
              </motion.div>

              <span
                className={`-mt-2.5 z-10 whitespace-nowrap rounded-full border-b-2 px-3 py-0.5 text-[10px] font-black tracking-wider uppercase shadow-xs ${
                  effectiveMood === "happy"
                    ? "border-emerald-800 bg-emerald-400 text-slate-950"
                    : effectiveMood === "thinking"
                      ? "border-indigo-900 bg-indigo-500 text-white"
                      : "border-blue-900 bg-sky-400 text-slate-950 dark:border-rose-950 dark:bg-rose-500 dark:text-white"
                }`}
              >
                {effectiveMood === "happy"
                  ? `✨ ${partnerName} • Impressed`
                  : effectiveMood === "thinking"
                    ? `💭 ${partnerName} • Thinking...`
                    : `${partnerName}`}
              </span>
            </div>

            <div className="w-full max-w-2xl rounded-2xl sm:rounded-3xl border-2 border-b-[5px] border-slate-200 border-b-slate-300 bg-white px-4 py-3 sm:px-5 sm:py-3.5 text-center shadow-xs dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
              {latestAiMsg ? (
                <>
                  <div className="flex items-center justify-center gap-2">
                    <p className="text-sm font-black leading-snug text-slate-900 sm:text-lg dark:text-zinc-100">
                      &ldquo;{latestAiMsg.text}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => handlePlayPhraseAudio(latestAiMsg.text)}
                      title="Replay line"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-blue-600 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                    >
                      <Volume2 size={14} />
                    </button>
                  </div>
                  {latestAiMsg.translation && (
                    <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                      {latestAiMsg.translation}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs sm:text-sm font-bold text-slate-400 dark:text-zinc-500">
                  {agentState === "connecting"
                    ? `Connecting voice roleplay with ${partnerName}...`
                    : `${partnerName} is ready — say your opening phrase!`}
                </p>
              )}
            </div>

            {(streamingUserTurn || latestUserMsg) && (
              <div className="flex w-full max-w-2xl flex-col items-end">
                <div className="rounded-2xl rounded-br-xs border-b-4 border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-black text-white shadow-sm">
                  {streamingUserTurn
                    ? streamingUserTurn.text
                    : latestUserMsg?.text}
                </div>

                {!streamingUserTurn && latestUserMsg?.pronunciationScore && (
                  <div className="mt-1.5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-[10px] font-black text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <Flame size={11} className="text-emerald-600 dark:text-emerald-400" />
                    <span>
                      {Math.round(latestUserMsg.pronunciationScore.score)}%
                      NATIVE FLOW
                    </span>
                    <span className="text-emerald-600/80 dark:text-emerald-400/70">•</span>
                    <span>
                      ACC{" "}
                      {Math.round(
                        latestUserMsg.pronunciationScore.accuracyScore,
                      )}
                      %
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
            <div className="space-y-3 sm:space-y-4">
              {messages.map((message) => (
                <FoundationFreestyleChatBubble
                  key={message.id}
                  message={message}
                  aiAvatarUrl={partnerAvatars.default}
                  ttsStatus="idle"
                />
              ))}

              {streamingUserTurn && (
                <FoundationFreestyleChatBubble
                  key="streaming-user-turn"
                  message={{
                    id: "streaming-user-turn",
                    role: "user",
                    text: streamingUserTurn.text,
                    isAnalyzingPronunciation: streamingUserTurn.isFinal,
                  }}
                  aiAvatarUrl={partnerAvatars.default}
                  ttsStatus="idle"
                />
              )}
              <div ref={messagesEndRef} className="h-1" />
            </div>
          </div>
        )}

        {displaySuggestion && !streamingUserTurn && (
          <div className="relative z-10 flex shrink-0 items-center justify-between gap-2.5 border-t border-sky-200/80 bg-white/95 px-3 py-2 sm:px-4 sm:py-2.5 dark:border-zinc-800 dark:bg-zinc-900/95">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-lg border border-b-2 border-sky-400 bg-slate-900 shadow-2xs dark:border-rose-500">
                <img
                  src={coachAvatarUrl}
                  alt={coachName}
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[10px] font-black tracking-wider text-blue-600 uppercase dark:text-rose-400">
                    {liveHint.coachingTip || `${coachName}'s Tip`}
                  </span>
                  {isHintLoading && (
                    <Loader2 className="h-3 w-3 shrink-0 animate-spin text-blue-500 dark:text-rose-400" />
                  )}
                </div>
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-zinc-100">
                    &ldquo;{displaySuggestion}&rdquo;
                  </p>
                  {liveHint.translation && (
                    <span className="truncate text-[11px] font-semibold text-slate-400 dark:text-zinc-500">
                      ({liveHint.translation})
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePlayPhraseAudio(displaySuggestion)}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-black text-blue-600 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
            >
              <Volume2 size={12} />
              <span>Hear</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. SINGLE-ROW BOTTOM LIVE STATUS & 3D ACTION BAR */}
      <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3 py-2 sm:px-4 sm:py-2.5 ring-1 ring-slate-200/80 dark:bg-zinc-950/80 dark:ring-zinc-800">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              agentState === "listening"
                ? "animate-ping bg-emerald-500"
                : agentState === "speaking"
                  ? "animate-pulse bg-blue-500 dark:bg-rose-500"
                  : "bg-amber-400"
            }`}
          />
          <span className="truncate text-xs font-black text-slate-800 sm:text-sm dark:text-zinc-100">
            {streamingUserTurn && !streamingUserTurn.isFinal
              ? `Hearing: "${streamingUserTurn.text}"`
              : agentState === "listening"
                ? `Listening (${partnerName})...`
                : agentState === "speaking"
                  ? `${partnerName} Speaking...`
                  : "Connecting..."}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <TrackToggle
            source={Track.Source.Microphone}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-black text-slate-700 transition hover:bg-slate-100 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            <span>Mic</span>
          </TrackToggle>

          <button
            type="button"
            onClick={handleFinishSession}
            disabled={isEnding}
            className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border-b-4 px-3.5 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-black text-white shadow-md transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:opacity-50 ${
              allChunksCompleted
                ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 shadow-emerald-500/25"
                : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 shadow-blue-500/25 dark:border-rose-950 dark:from-rose-500 dark:to-red-700 dark:shadow-rose-900/40"
            }`}
          >
            <span>
              {isEnding
                ? "Saving..."
                : allChunksCompleted
                  ? "Mission Complete!"
                  : "Finish Mission"}
            </span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function FoundationChat({
  session,
  onEnd,
}: {
  session: any;
  onEnd: () => void;
}) {
  return (
    <LiveKitRoom
      serverUrl={session.livekitUrl}
      token={session.livekitToken}
      connect={true}
      audio={true}
      video={false}
      className="flex min-h-0 flex-1 flex-col"
    >
      <LiveKitChatInner session={session} onEnd={onEnd} />
    </LiveKitRoom>
  );
}