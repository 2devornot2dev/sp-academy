// components/foundation/graduation/graduation-mastered-spoons.tsx
"use client";

import { CheckCircle2, Volume2 } from "lucide-react";
import type { GraduationData } from "@/lib/graduation/schemas";

interface GraduationMasteredSpoonsProps {
  canDoItems: GraduationData["canDoItems"];
  canDoAudioUrls: Array<string | undefined>;
  playingKey: string | null;
  onPlayUrl: (id: string, url?: string) => void;
}

export function GraduationMasteredSpoons({
  canDoItems,
  canDoAudioUrls,
  playingKey,
  onPlayUrl,
}: GraduationMasteredSpoonsProps) {
  if (!canDoItems || canDoItems.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-4xl rounded-3xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white p-4 shadow-lg sm:p-6">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-black tracking-widest text-emerald-600 uppercase">
            {canDoItems.length} Spoons Mastered
          </span>
          <h2 className="text-sm font-black tracking-tight text-slate-900 uppercase sm:text-base">
            Look What You Can Do Now
          </h2>
        </div>

        <span className="text-xs font-bold text-slate-400">
          Tap any card to hear your new phrases
        </span>
      </div>

      {/* Full 3-column grid on desktop (zero clipping!), horizontal snap on mobile */}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {canDoItems.map((item, idx) => {
          const audioUrl = canDoAudioUrls[idx];
          const isPlaying = playingKey === `spoon-${item.spoonNumber}`;

          return (
            <div
              key={item.spoonNumber}
              onClick={() =>
                audioUrl && onPlayUrl(`spoon-${item.spoonNumber}`, audioUrl)
              }
              role={audioUrl ? "button" : undefined}
              tabIndex={audioUrl ? 0 : undefined}
              className={`flex w-[84%] shrink-0 snap-center flex-col justify-between rounded-2xl border-2 p-4 transition-all md:w-auto ${
                audioUrl ? "cursor-pointer" : ""
              } ${
                isPlaying
                  ? "border-emerald-500 bg-emerald-50/80 shadow-sm"
                  : "border-emerald-200/90 bg-gradient-to-br from-emerald-50/50 via-white to-teal-50/30 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-sm"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/90 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-emerald-800 uppercase">
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                    <span>Spoon {item.spoonNumber}</span>
                  </span>

                  {audioUrl && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayUrl(`spoon-${item.spoonNumber}`, audioUrl);
                      }}
                      aria-label={`Play Spoon ${item.spoonNumber} phrase`}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-[3px] text-white transition active:translate-y-0.5 active:border-b-0 ${
                        isPlaying
                          ? "border-emerald-700 bg-emerald-500"
                          : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 hover:brightness-105"
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="mt-2 text-xs font-extrabold text-emerald-700">
                  {item.canDoNative}
                </p>
              </div>

              <div className="mt-3 border-t border-emerald-100/80 pt-2.5">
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
    </section>
  );
}