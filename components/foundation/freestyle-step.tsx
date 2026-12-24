// components/foundation/freestyle-step.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Play,
  Loader2,
  Target,
  Sparkles,
  Volume2,
} from "lucide-react";
import FoundationChat from "./foundation-chat";
import { useSprite } from "@/context/sprite-context";
import { useSpeak } from "@/hooks/use-speak";
import { getPresignedUrls } from "@/app/actions/s3";

export function FreestyleStep({
  data,
  onNext,
}: {
  data: any;
  onNext: () => void;
}) {
  const { freestyle, grammarContent, visualContent, lessonHandoff } = data;
  const { profile, spriteName, avatarSrc: spriteAvatarSrc } = useSprite();
  const { speak, isPlaying: isTtsPlaying } = useSpeak();

  const coachName = spriteName || "Vox";
  const coachAvatarUrl =
    spriteAvatarSrc || profile?.sprite?.avatarUrl || "/sprite-m.png";

  const userId = data.userId || (data as any).meta?.userId || "usr_Paul";
  const nativeLanguage =
    data.nativeLanguage ||
    data.nativeLang ||
    data.course?.nativeLanguage ||
    "en-US";
  const targetLanguage =
    data.targetLanguage ||
    data.targetLang ||
    data.course?.targetLanguage ||
    "fr-FR";

  const dayNumber = Math.max(
    1,
    Number(data.orderIndex || data.day || (data as any).meta?.day || 1),
  );
  const milestoneIndex = Math.ceil(dayNumber / 3);
  const spoonInMilestone = ((dayNumber - 1) % 3) + 1;

  const partnerName = freestyle?.partnerName || "Scene Partner";
  const partnerGender: "male" | "female" =
    freestyle?.partnerGender === "F" ? "female" : "male";
  const targetVoiceId =
    freestyle?.targetVoiceId ||
    `${targetLanguage}-${partnerGender === "female" ? "woman-01" : "man-01"}`;

  const rawAvatars = freestyle?.partnerAvatars || {};
  const fallbackKey = visualContent?.imageS3Key || "";

  const avatarS3Keys = useMemo(
    () => ({
      default: rawAvatars.default || fallbackKey,
      happy: rawAvatars.happy || rawAvatars.default || fallbackKey,
      sad: rawAvatars.sad || rawAvatars.default || fallbackKey,
      angry: rawAvatars.angry || rawAvatars.default || fallbackKey,
    }),
    [
      rawAvatars.default,
      rawAvatars.happy,
      rawAvatars.sad,
      rawAvatars.angry,
      fallbackKey,
    ],
  );

  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [activeSession, setActiveSession] = useState<any>(null);
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    const keysToSign = [
      avatarS3Keys.default,
      avatarS3Keys.happy,
      avatarS3Keys.sad,
      avatarS3Keys.angry,
      visualContent?.imageS3Key,
    ].filter((k): k is string => Boolean(k) && !k.startsWith("http"));

    if (keysToSign.length === 0) return;
    let cancelled = false;

    getPresignedUrls(Array.from(new Set(keysToSign)))
      .then((res) => {
        if (!cancelled && res) {
          setSignedUrls(res);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [avatarS3Keys, visualContent?.imageS3Key]);

  const partnerAvatars = useMemo(() => {
    const resolveKey = (k: string) => {
      if (!k) return coachAvatarUrl;
      if (k.startsWith("http")) return k;
      return signedUrls[k] || coachAvatarUrl;
    };
    const def = resolveKey(avatarS3Keys.default);
    return {
      default: def,
      happy: resolveKey(avatarS3Keys.happy) || def,
      sad: resolveKey(avatarS3Keys.sad) || def,
      angry: resolveKey(avatarS3Keys.angry) || def,
    };
  }, [signedUrls, avatarS3Keys, coachAvatarUrl]);

  const sceneBackdropUrl = useMemo(() => {
    const rawKey = visualContent?.imageS3Key;
    if (!rawKey) return null;
    if (rawKey.startsWith("http")) return rawKey;
    return signedUrls[rawKey] || null;
  }, [visualContent?.imageS3Key, signedUrls]);

  const requiredChunks: string[] = useMemo(() => {
    const raw: string[] =
      freestyle?.requiredChunks ||
      freestyle?.targetPhrases ||
      lessonHandoff?.taughtChunks ||
      [];
    const anchorSentence: string | undefined =
      grammarContent?.targetSentence || lessonHandoff?.targetSentence;
    const validReply: string | undefined =
      visualContent?.constraint?.validReplies?.[0];

    const cleaned = raw
      .map((c) => (typeof c === "string" ? c.split("=")[0].trim() : ""))
      .filter(Boolean);

    const unique: string[] = [];
    const seen = new Set<string>();
    for (const c of cleaned) {
      const low = c.toLowerCase();
      if (!seen.has(low)) {
        seen.add(low);
        unique.push(c);
      }
    }

    const multiWordChunks = unique.filter(
      (c) => c.split(/\s+/).filter(Boolean).length >= 2,
    );

    let filtered = unique.filter((c) => {
      const words = c.split(/\s+/).filter(Boolean);
      if (words.length > 1) return true;
      const wordLow = c.toLowerCase().replace(/[.,!?;:]/g, "");
      const isSubstringOfMulti = multiWordChunks.some((m) =>
        m
          .toLowerCase()
          .replace(/[.,!?;:]/g, "")
          .split(/\s+/)
          .includes(wordLow),
      );
      return !isSubstringOfMulti;
    });

    const fullSentenceGoal = validReply || anchorSentence;
    const allSingleWords =
      filtered.length > 0 &&
      filtered.every((c) => c.trim().split(/\s+/).length === 1);

    if (
      (allSingleWords || filtered.length < 2) &&
      fullSentenceGoal &&
      !filtered.some(
        (c) => c.toLowerCase() === fullSentenceGoal.toLowerCase(),
      )
    ) {
      filtered = [...filtered.slice(0, 2), fullSentenceGoal];
    }

    return filtered.slice(0, 3);
  }, [
    freestyle?.requiredChunks,
    freestyle?.targetPhrases,
    grammarContent?.targetSentence,
    lessonHandoff?.targetSentence,
    lessonHandoff?.taughtChunks,
    visualContent?.constraint?.validReplies,
  ]);

  const starterHintTarget =
    visualContent?.constraint?.validReplies?.[0] ||
    grammarContent?.targetSentence ||
    requiredChunks[0] ||
    "";

  const targetOpenerLine =
    freestyle?.aiOpeningTarget || visualContent?.npcLine || "";
  const nativeBriefingLine = freestyle?.openingLine || "";

  const handlePlayPreview = (text?: string, lang = targetLanguage) => {
    if (!text || isTtsPlaying) return;
    void speak(text, lang, 0.95, partnerGender);
  };

  const handleStartSimulation = async () => {
    setIsStarting(true);
    try {
      const aiAvatarUrl = partnerAvatars.default;

      const roleDescription = freestyle?.persona
        ? `${partnerName} (${freestyle.persona})`
        : partnerName;

      const freestyleData = {
        ...freestyle,
        requiredChunks,
        persona: `${roleDescription}. Keep your replies short (1 concise sentence) and naturally prompt the learner to use their mission phrases (${requiredChunks.join(
          " / ",
        )}) over 3 quick back-and-forth turns!`,
        targetSentence: grammarContent?.targetSentence,
        nativeSentence: grammarContent?.nativeSentence,
        starterHintTarget,
        npcLine: visualContent?.npcLine,
      };

      const config = {
        userId,
        mode: freestyle?.mode || "SPECIFIC",
        level: freestyle?.level || "ZERO",
        topic: freestyle?.topic || lessonHandoff?.theme || "Roleplay Mission",
        nativeLanguage,
        targetLanguage,
        targetVoiceId,
        voiceGender: partnerGender,
        freestyleData,
      };

      const [sessionRes, lkRes] = await Promise.all([
        fetch("/api/foundation/freestyle/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...config, aiAvatarUrl }),
        }),
        fetch("/api/livekit/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lessonId: data.id,
            nativeLanguage,
            targetLanguage,
            targetVoiceId: config.targetVoiceId,
            voiceGender: config.voiceGender,
            freestyleData,
          }),
        }),
      ]);

      const sessionData = sessionRes.ok ? await sessionRes.json() : {};
      const lkData = await lkRes.json();

      if (!lkRes.ok || !lkData.token) {
        throw new Error(lkData.error || "Failed to get LiveKit token");
      }

      setActiveSession({
        id: sessionData.sessionId || `lk-${Date.now()}`,
        ...config,
        aiAvatarUrl,
        partnerName,
        partnerRole: freestyle?.persona || "",
        partnerAvatars,
        sceneBackdropUrl,
        coachName,
        coachAvatarUrl,
        livekitToken: lkData.token,
        livekitUrl: lkData.wsUrl,
      });
    } catch (error) {
      console.error("Failed to start session:", error);
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="flex h-full flex-col justify-between overflow-y-auto p-4 sm:p-10 animate-in fade-in duration-500">
      {!activeSession ? (
        <>
          <div className="mb-4 text-center">
            <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-black tracking-widest text-blue-600 uppercase dark:text-rose-400">
              <Sparkles className="h-3.5 w-3.5" />
              Unit {milestoneIndex} • Spoon {spoonInMilestone} of 3 • Final
              Mission
            </span>
            <h2 className="mt-1 text-xl font-black tracking-tight text-slate-900 sm:text-4xl dark:text-zinc-100">
              {freestyle?.topic ||
                lessonHandoff?.theme ||
                "Live Roleplay Mission"}
            </h2>
            <p className="mx-auto mt-1 max-w-xl text-xs font-semibold text-slate-500 sm:text-sm dark:text-zinc-400">
              {freestyle?.persona
                ? `${partnerName}: ${freestyle.persona}`
                : `Complete 3 spoken turns with ${partnerName} using your milestone phrases!`}
            </p>
          </div>

          <div className="relative my-auto flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-gradient-to-b from-sky-50/60 via-white to-indigo-50/40 p-5 text-center shadow-sm sm:p-9 dark:border-zinc-800 dark:border-b-zinc-950 dark:from-zinc-900 dark:via-zinc-950 dark:to-rose-950/20">
            {sceneBackdropUrl && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-32 overflow-hidden opacity-20">
                <img
                  src={sceneBackdropUrl}
                  alt=""
                  className="h-full w-full object-cover blur-sm"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white dark:to-zinc-950" />
              </div>
            )}

            <div className="relative z-10 mb-4">
              <div className="h-24 w-24 sm:h-28 sm:w-28 overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] border-2 border-b-[6px] border-sky-400 border-b-blue-800 bg-slate-900 shadow-xl dark:border-rose-500 dark:border-b-rose-900">
                <img
                  src={partnerAvatars.default}
                  alt={partnerName}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = coachAvatarUrl;
                  }}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-b-2 border-emerald-800 bg-emerald-400 px-3 py-0.5 text-[10px] font-black tracking-wider text-slate-950 uppercase shadow">
                {partnerName} Ready
              </span>
            </div>

            {targetOpenerLine || nativeBriefingLine ? (
              <div className="relative z-10 mt-2 max-w-lg rounded-2xl border-2 border-sky-100 bg-white/95 px-4 py-3 sm:px-5 sm:py-3.5 shadow-2xs backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-900/90">
                <div className="flex items-center justify-center gap-2">
                  <p className="text-[10px] font-black tracking-widest text-blue-600 uppercase dark:text-rose-400">
                    {targetOpenerLine
                      ? `${partnerName}'s Opening Line`
                      : "Mission Briefing"}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      targetOpenerLine
                        ? handlePlayPreview(targetOpenerLine, targetLanguage)
                        : handlePlayPreview(nativeBriefingLine, nativeLanguage)
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[10px] font-black text-blue-600 hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                  >
                    <Volume2 size={11} />
                    <span>Hear</span>
                  </button>
                </div>
                <p className="mt-1 text-sm font-black text-slate-900 sm:text-lg dark:text-zinc-100">
                  &ldquo;{targetOpenerLine || nativeBriefingLine}&rdquo;
                </p>
                {targetOpenerLine && nativeBriefingLine && (
                  <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    {nativeBriefingLine}
                  </p>
                )}
              </div>
            ) : null}

            {requiredChunks.length > 0 && (
              <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-slate-400 uppercase dark:text-zinc-500">
                  <Target className="h-3.5 w-3.5 text-amber-500" />
                  Say These + 3 Turns:
                </span>
                {requiredChunks.map((chunk, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePlayPreview(chunk, targetLanguage)}
                    title="Tap to hear pronunciation"
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-b-[3px] border-amber-200 bg-amber-50 px-3 py-1 text-xs font-black text-amber-900 transition hover:bg-amber-100/70 active:translate-y-0.5 dark:border-amber-500/40 dark:border-b-amber-700 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-200/80 text-[10px] font-black text-amber-950 dark:bg-amber-500/30 dark:text-amber-200">
                      {idx + 1}
                    </span>
                    <span>{chunk}</span>
                    <Volume2
                      size={11}
                      className="text-amber-600 dark:text-amber-400"
                    />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleStartSimulation}
              disabled={isStarting}
              className="relative z-10 mt-5 sm:mt-6 inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-8 py-3.5 sm:px-10 sm:py-4 text-sm font-black text-white shadow-xl shadow-blue-500/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:opacity-50 sm:w-auto sm:text-lg dark:border-rose-950 dark:from-rose-500 dark:to-red-700 dark:shadow-rose-900/40"
            >
              {isStarting ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  <span>Starting Roleplay with {partnerName}...</span>
                </>
              ) : (
                <>
                  <Play size={18} className="fill-current" />
                  <span>Start 3-Turn Roleplay with {partnerName}</span>
                </>
              )}
            </button>

            <div className="relative z-10 mt-4 inline-flex items-center gap-2 rounded-full bg-slate-100/90 px-3 py-1 text-[11px] font-bold text-slate-600 dark:bg-zinc-800/90 dark:text-zinc-300">
              <img
                src={coachAvatarUrl}
                alt={coachName}
                className="h-5 w-5 rounded-full object-cover object-top ring-1 ring-sky-400 dark:ring-rose-500"
              />
              <span>
                <strong>{coachName}</strong> will whisper live reply hints in
                your corner!
              </span>
            </div>
          </div>

          <div className="sticky bottom-0 z-20 -mx-4 -mb-4 mt-4 flex justify-end border-t border-slate-100 bg-white/95 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:mb-0 sm:mt-5 sm:bg-transparent sm:px-0 sm:pt-4 sm:pb-0 dark:border-zinc-800 dark:bg-zinc-900/95 sm:dark:bg-transparent">
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-5 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-black text-slate-600 transition-all hover:-translate-y-0.5 hover:text-slate-900 active:translate-y-0.5 active:border-b-2 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:text-white"
            >
              <span>Skip Roleplay</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col animate-in fade-in zoom-in-95 duration-300">
          <FoundationChat session={activeSession} onEnd={onNext} />
        </div>
      )}
    </div>
  );
}