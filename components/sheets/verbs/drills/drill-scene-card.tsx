"use client";

import React from "react";
import { Volume2 } from "lucide-react";
import { Reveal } from "@/components/ui/misc/reveal";

interface DrillSceneCardProps {
  scene: {
    verb: string;
    meaning: string;
    imageUrl?: string;
    sentence: string;
    translation: string;
  };
  tables: { id: string; verb: string }[];
  effectiveSceneIdx: number;
  isSecondSceneVerb: boolean;
  isPartialTouch: boolean;
  onSelectScene: (idx: number) => void;
  onSpeak: (text: string) => void;
}

export function DrillSceneCard({
  scene,
  tables,
  effectiveSceneIdx,
  isSecondSceneVerb,
  isPartialTouch,
  onSelectScene,
  onSpeak,
}: DrillSceneCardProps) {
  return (
    <Reveal
      y={14}
      delay={0.08}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border-2 border-b-[5px] shadow-xs transition-colors duration-300 sm:min-h-[200px] sm:justify-between sm:p-3.5 lg:col-span-5 ${
        isSecondSceneVerb
          ? "border-purple-200 border-b-purple-400 bg-white sm:bg-purple-100"
          : "border-sky-200 border-b-blue-300 bg-white sm:bg-sky-100"
      }`}
    >
      <div className="relative h-44 w-full shrink-0 overflow-hidden sm:static sm:h-auto">
        {scene.imageUrl ? (
          <img
            key={scene.imageUrl}
            src={scene.imageUrl}
            alt={scene.verb}
            className="pointer-events-none h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 sm:absolute sm:inset-0"
          />
        ) : (
          <div className="pointer-events-none h-full w-full bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 sm:absolute sm:inset-0" />
        )}

        <div
          className={`pointer-events-none hidden sm:absolute sm:inset-x-0 sm:bottom-0 sm:block sm:h-28 sm:bg-gradient-to-t sm:to-transparent ${
            isSecondSceneVerb
              ? "from-purple-950/45 via-purple-800/15"
              : "from-blue-900/45 via-blue-700/15"
          }`}
        />

        <div className="absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2 sm:relative sm:inset-auto">
          {!isPartialTouch && tables.length > 1 ? (
            <div className="inline-flex rounded-xl border border-b-2 border-white/80 border-b-slate-300 bg-white/90 p-0.5 shadow-sm backdrop-blur-md">
              {tables.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectScene(idx)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition sm:px-3 sm:text-xs ${
                    effectiveSceneIdx === idx
                      ? idx === 0
                        ? "bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-2xs"
                        : "bg-gradient-to-b from-purple-500 to-indigo-600 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span className="font-serif italic">{t.verb}</span>
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => onSpeak(scene.sentence)}
            className={`flex h-8 w-8 items-center justify-center rounded-xl border border-b-2 border-white/80 border-b-slate-300 bg-white/95 shadow-sm backdrop-blur-md transition hover:scale-105 hover:bg-white ${
              isSecondSceneVerb ? "text-purple-600" : "text-blue-600"
            }`}
            title="Hear Illustrated Sentence"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        className={`relative z-10 border-t border-slate-100 bg-white px-3.5 py-2.5 text-slate-900 sm:rounded-2xl sm:border sm:border-b-[4px] sm:border-white/90 sm:bg-white/95 sm:py-2 sm:shadow-md sm:backdrop-blur-md ${
          isSecondSceneVerb
            ? "sm:border-b-purple-200/90"
            : "sm:border-b-sky-200/90"
        }`}
      >
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span
            className={`font-serif text-sm font-black italic sm:text-base ${
              isSecondSceneVerb ? "text-purple-600" : "text-blue-600"
            }`}
          >
            {scene.verb}
          </span>
          {scene.meaning && (
            <span className="text-[11px] font-semibold italic text-slate-400">
              — &ldquo;{scene.meaning}&rdquo;
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs font-black leading-snug text-slate-900 sm:text-[13px]">
          &ldquo;{scene.sentence}&rdquo;
        </p>
        <p className="text-[11px] font-medium italic text-slate-500">
          {scene.translation}
        </p>
      </div>
    </Reveal>
  );
}