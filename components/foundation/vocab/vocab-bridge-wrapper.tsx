"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Video,
  BookOpen,
  BrainCircuit,
  Mic,
  Award,
  Loader2,
  Zap,
} from "lucide-react";
import type { UserVocabBridge } from "@/app/actions/get-vocab-bridge";
import { completeVocabBridge } from "@/app/actions/complete-vocab-bridge";

import { MatrixProvider, useMatrix } from "@/context/matrix-context";
import { WordAudioProvider, useWordAudio } from "@/context/word-audio-context";

import { BridgeSceneStep } from "./bridge-scene-step";
import { VocabMomentStep } from "./vocab-moment-step";
import { CooldownStep } from "./cooldown-step";
import { BridgePronunciationStep } from "./bridge-pronunciation-step";
import { BridgeOutroStep } from "./bridge-outro-step";
import { playSfx, preloadSfx } from "@/lib/sfx";

const BRIDGE_STEPS = [
  { id: 1, title: "Scene Context", subtitle: "Listen & observe", icon: Video },
  {
    id: 2,
    title: "New Vocabulary",
    subtitle: "Unlock & match",
    icon: BookOpen,
  },
  {
    id: 3,
    title: "Cooldown Drills",
    subtitle: "Context practice",
    icon: BrainCircuit,
  },
  {
    id: 4,
    title: "Pronunciation Check",
    subtitle: "Voice assessment",
    icon: Mic,
  },
  {
    id: 5,
    title: "Bridge Complete",
    subtitle: "Claim rewards",
    icon: Award,
  },
];

function AudioStepGuard({ step }: { step: number }) {
  const { stopAudio } = useWordAudio();
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [step, stopAudio]);
  return null;
}

interface VocabBridgeWrapperProps {
  bridge: UserVocabBridge | null;
}

function VocabBridgeContent({
  bridge,
}: {
  bridge: NonNullable<UserVocabBridge>;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isFinishing, setIsFinishing] = useState(false);
  const stageCardRef = useRef<HTMLDivElement>(null);

  const { syncCart } = useMatrix();

  useEffect(() => {
    preloadSfx();
  }, []);

  // Automatically snap back to the top whenever the bridge step changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });

    const el = stageCardRef.current;
    if (!el) return;

    el.scrollTo({ top: 0, left: 0, behavior: "instant" });
    el.querySelectorAll<HTMLElement>(".overflow-y-auto").forEach((child) => {
      child.scrollTo({ top: 0, left: 0, behavior: "instant" });
    });

    let parent = el.parentElement;
    while (parent) {
      if (parent.scrollTop > 0) {
        parent.scrollTo({ top: 0, left: 0, behavior: "instant" });
      }
      parent = parent.parentElement;
    }
  }, [step]);

  const userId = bridge.userId;
  const targetLang = bridge.course?.targetLanguage || "fr-FR";

  const wordAudio =
    (bridge.wordAudio as any) ||
    (bridge.handoffFragment as any)?.wordAudio ||
    {};

  const handleNext = (nextStepIndex: number) => {
    playSfx(nextStepIndex === 5 ? "victory" : "round-clear");
    syncCart(userId, targetLang);
    setStep(nextStepIndex);
  };

  const handleFinishBridge = async () => {
    if (isFinishing) return;
    setIsFinishing(true);
    playSfx("victory");

    try {
      if (syncCart && userId && targetLang) {
        await syncCart(userId, targetLang);
      }

      const res = await completeVocabBridge(bridge.id);

      if (!res.ok) {
        throw new Error(res.error);
      }

      router.push("/learning-hub");
      router.refresh();
    } catch (err) {
      console.error("Error finishing vocab bridge:", err);
      setIsFinishing(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <BridgeSceneStep
            data={bridge.bridgeScene as any}
            onNext={() => handleNext(2)}
          />
        );
      case 2:
        return (
          <VocabMomentStep
            data={bridge.vocabMoment as any}
            onNext={() => handleNext(3)}
          />
        );
      case 3:
        return (
          <CooldownStep
            data={bridge.cooldown as any}
            onNext={() => handleNext(4)}
          />
        );
      case 4:
        return (
          <BridgePronunciationStep
            data={bridge.pronunciationCheck as any}
            onNext={() => handleNext(5)}
          />
        );
      case 5:
        return (
          <BridgeOutroStep
            data={bridge as any}
            onFinish={() => handleFinishBridge()}
          />
        );
      default:
        return (
          <div className="p-8 text-center text-slate-500 dark:text-zinc-400">
            Unknown Step
          </div>
        );
    }
  };

  const spoonNum = bridge.bridgeIndex || bridge.lesson?.orderIndex || 1;
  const progressPct = Math.round(
    ((step - 1) / (BRIDGE_STEPS.length - 1)) * 100,
  );

  return (
    <WordAudioProvider wordAudio={wordAudio} targetLang={targetLang}>
      <AudioStepGuard step={step} />

      <div className="mx-auto flex min-h-full max-w-7xl flex-col gap-3 p-3 sm:gap-5 sm:p-5 md:flex-row md:items-center md:gap-8 md:p-8">
        {/* =================================================================
            MOBILE-ONLY STICKY SLIM CONTEXT BAR (< md)
            ================================================================= */}
        <div className="sticky top-2 z-30 flex items-center justify-between gap-3 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur-md md:hidden dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900/95">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-gradient-to-b from-amber-300 to-orange-500 px-2 py-0.5 text-[10px] font-black tracking-wide text-slate-950 uppercase">
                <Zap className="h-2.5 w-2.5 fill-current" />
                Bridge {spoonNum}
              </span>
              <span className="truncate text-xs font-black text-slate-900 dark:text-zinc-100">
                {BRIDGE_STEPS[step - 1]?.title}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-500 transition-all duration-500"
                style={{ width: `${Math.max(15, progressPct)}%` }}
              />
            </div>
          </div>
          <span className="shrink-0 text-xs font-black text-emerald-600 dark:text-emerald-400">
            {step}/5
          </span>
        </div>

        {/* =================================================================
            LEFT SIDEBAR: 3D TACTILE STEPPER CARD (md+)
            ================================================================= */}
        <div className="hidden h-fit w-full shrink-0 flex-col justify-between rounded-[2rem] border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white p-6 shadow-sm md:flex md:min-h-[640px] md:w-72 md:p-7 lg:w-80 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900">
          <div>
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-xl border-b-[3px] border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 px-3 py-1 text-[11px] font-black tracking-wide text-slate-950 uppercase shadow-2xs">
              <Zap className="h-3.5 w-3.5 fill-current" />
              <span>Vocab Bridge • Spoon {spoonNum}</span>
            </div>

            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-zinc-100">
              Cooldown &amp; Review
            </h2>
            <p className="mt-1 text-xs font-semibold text-slate-400 dark:text-zinc-500">
              Complete all 5 stages to unlock the next step
            </p>
          </div>

          <div className="relative my-7">
            <div className="absolute top-5 bottom-5 left-[21px] w-1 rounded-full bg-slate-100 dark:bg-zinc-800">
              <div
                className="w-full rounded-full bg-gradient-to-b from-emerald-400 to-sky-500 transition-all duration-500"
                style={{ height: `${progressPct}%` }}
              />
            </div>

            <div className="relative z-10 flex flex-col gap-4">
              {BRIDGE_STEPS.map((s) => {
                const isCompleted = step > s.id;
                const isActive = step === s.id;
                const Icon = s.icon;

                return (
                  <div
                    key={s.id}
                    className={`flex items-center gap-3.5 rounded-2xl p-2 transition-all duration-300 ${
                      isActive
                        ? "bg-sky-50/90 ring-1 ring-sky-200/90 shadow-2xs dark:bg-rose-500/10 dark:ring-rose-500/30"
                        : ""
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-black transition-all duration-300 ${
                        isCompleted
                          ? "border-b-[4px] border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-sm shadow-emerald-500/20"
                          : isActive
                            ? "scale-105 border-b-[4px] border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md shadow-blue-500/25"
                            : "border-b-[3px] border-slate-300 bg-slate-100 text-slate-400 dark:border-zinc-950 dark:bg-zinc-800 dark:text-zinc-500"
                      }`}
                    >
                      {isCompleted ? (
                        <Check size={18} strokeWidth={3.5} />
                      ) : (
                        <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-black ${
                          isActive
                            ? "text-slate-900 dark:text-zinc-100"
                            : isCompleted
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-slate-400 dark:text-zinc-500"
                        }`}
                      >
                        {s.title}
                      </p>
                      <p
                        className={`truncate text-[11px] font-semibold ${
                          isActive
                            ? "text-blue-600 dark:text-rose-400"
                            : "text-slate-400 dark:text-zinc-500"
                        }`}
                      >
                        {isCompleted
                          ? "Completed ✓"
                          : isActive
                            ? s.subtitle
                            : "Locked"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-slate-100 pt-4 dark:border-zinc-800">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-500 dark:text-zinc-400">
              <span>Stage {step} of 5</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {progressPct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-500 transition-all duration-500"
                style={{ width: `${Math.max(10, progressPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* =================================================================
            RIGHT SIDE: MAIN CONTENT STAGE CARD
            ================================================================= */}
        <div
          ref={stageCardRef}
          className="relative flex min-h-0 flex-1 flex-col justify-center overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white shadow-sm md:min-h-[640px] md:rounded-[2rem] dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900"
        >
          {isFinishing && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/85 backdrop-blur-xs dark:bg-zinc-950/85">
              <Loader2 className="h-9 w-9 animate-spin text-blue-600 dark:text-rose-400" />
              <p className="mt-3 text-sm font-black text-slate-800 dark:text-zinc-100">
                Saving progress &amp; unlocking next step...
              </p>
            </div>
          )}
          {renderStep()}
        </div>
      </div>
    </WordAudioProvider>
  );
}

export function VocabBridgeWrapper({ bridge }: VocabBridgeWrapperProps) {
  if (!bridge) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-zinc-100">
          Vocab Bridge not found
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
          This bridge may not exist or does not belong to your account.
        </p>
      </div>
    );
  }

  return (
    <MatrixProvider>
      <VocabBridgeContent bridge={bridge} />
    </MatrixProvider>
  );
}