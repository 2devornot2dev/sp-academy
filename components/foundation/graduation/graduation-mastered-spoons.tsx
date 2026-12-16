// components/foundation/graduation/graduation-mastered-spoons.tsx
"use client";

import { CheckCircle2, Volume2 } from "lucide-react";
import type { GraduationData } from "@/lib/graduation/schemas";

interface GraduationMasteredSpoonsProps {
  canDoItems: GraduationData["canDoItems"];
  canDoAudioUrls: Array<string | undefined>;
  playingKey: string | null;
  onPlayUrl: (id: string, url?: string) => void;
  onTriggerDopamineBurst?: () => void;
}

export function GraduationMasteredSpoons({
  canDoItems,
  canDoAudioUrls,
  playingKey,
  onPlayUrl,
  onTriggerDopamineBurst,
}: GraduationMasteredSpoonsProps) {
  if (!canDoItems || canDoItems.length === 0) return null;

  const handleCardPress = (spoonNumber: number, audioUrl?: string) => {
    onTriggerDopamineBurst?.();
    if (audioUrl) {
      onPlayUrl(`spoon-${spoonNumber}`, audioUrl);
    }
  };

  return (
    <section className="shrink-0 rounded-2xl sm:rounded-3xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white p-3 shadow-lg sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black tracking-widest text-emerald-600 uppercase">
            {canDoItems.length} Spoons Mastered
          </span>
          <span className="text-slate-300">•</span>
          <h2 className="text-xs font-black tracking-tight text-slate-900 uppercase">
            Look What You Can Do Now
          </h2>
        </div>

        <span className="hidden text-[11px] font-bold text-slate-400 sm:inline">
          Tap any phrase to hear &amp; celebrate
        </span>
      </div>

      <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-0.5 md:grid md:grid-cols-3 md:overflow-visible md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {canDoItems.map((item, idx) => {
          const audioUrl = canDoAudioUrls[idx];
          const isPlaying = playingKey === `spoon-${item.spoonNumber}`;

          return (
            <div
              key={item.spoonNumber}
              onClick={() => handleCardPress(item.spoonNumber, audioUrl)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleCardPress(item.spoonNumber, audioUrl);
                }
              }}
              className={`flex w-[82%] shrink-0 snap-center cursor-pointer flex-col justify-between rounded-2xl border p-3 transition-all active:scale-[0.98] md:w-auto ${
                isPlaying
                  ? "border-emerald-500 bg-emerald-50/80 shadow-sm"
                  : "border-emerald-200/80 bg-emerald-50/30 hover:border-emerald-300 hover:bg-emerald-50/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black tracking-wider text-emerald-800 uppercase">
                    <CheckCircle2 className="h-2.5 w-2.5 shrink-0 text-emerald-600" />
                    Spoon {item.spoonNumber}
                  </span>
                  <p className="mt-1 truncate text-[11px] font-bold text-emerald-700">
                    {item.canDoNative}
                  </p>
                </div>

                {audioUrl && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCardPress(item.spoonNumber, audioUrl);
                    }}
                    aria-label={`Play Spoon ${item.spoonNumber} phrase`}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-b-2 text-white transition active:translate-y-0.5 ${
                      isPlaying
                        ? "border-emerald-700 bg-emerald-500"
                        : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600"
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-2 border-t border-emerald-100/80 pt-1.5">
                <p className="truncate text-xs font-black text-slate-900 sm:text-sm">
                  &ldquo;{item.targetSentence}&rdquo;
                </p>
                <p className="truncate text-[11px] font-semibold text-slate-500">
                  {item.nativeSentence}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}