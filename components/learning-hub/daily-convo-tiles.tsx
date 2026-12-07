import { ArrowRight, Check, Mic } from "lucide-react";
import Link from "next/link";

export function DailyConvoTiles({
  completedToday = 0,
  dailyMax = 5,
  isHardView = false,
}: {
  completedToday?: number;
  dailyMax?: number;
  isHardView?: boolean;
}) {
  const slots = Array.from({ length: dailyMax }, (_, i) => i + 1);

  return (
    <div
      className={`rounded-2xl p-3.5 ring-1 sm:px-4 ${
        isHardView
          ? "bg-slate-900/80 ring-white/10"
          : "bg-slate-50/90 ring-slate-200/80"
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-lg border-b-2 ${
              isHardView
                ? "border-slate-950 bg-slate-800 text-slate-300"
                : "border-slate-300 bg-slate-200/90 text-slate-600"
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
          </span>
          <span
            className={`text-[11px] font-black tracking-wider uppercase ${
              isHardView ? "text-slate-300" : "text-slate-600"
            }`}
          >
            Daily 3-Min AI Convos
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
              isHardView
                ? "bg-slate-800 text-slate-400"
                : "bg-slate-200/80 text-slate-600"
            }`}
          >
            {completedToday}/{dailyMax} Today
          </span>
        </div>

      </div>

      {/* 5 Soft Tertiary Grey 3D Tiles */}
      <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
        {slots.map((slotNum, idx) => {
          const isDone = idx < completedToday;
          const isNext = idx === completedToday;

          return (
            <Link
              key={slotNum}
              href="/conversation"
              className={`group flex flex-col items-center justify-center gap-1 rounded-xl border border-b-[4px] px-2 py-2.5 text-center transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 ${
                isHardView
                  ? isDone
                    ? "border-slate-700 border-b-slate-950 bg-slate-800 text-emerald-400"
                    : "border-slate-800 border-b-slate-950 bg-slate-800/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  : isDone
                    ? "border-slate-300 border-b-slate-400 bg-slate-200/90 text-slate-800 shadow-2xs"
                    : isNext
                      ? "border-slate-300 border-b-slate-400 bg-gradient-to-b from-slate-100 to-slate-200/90 text-slate-700 shadow-2xs hover:from-white hover:to-slate-100"
                      : "border-slate-200/90 border-b-slate-300 bg-slate-100/80 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              }`}
            >
              <div className="flex items-center gap-1">
                {isDone ? (
                  <Check className="h-3.5 w-3.5 stroke-[3] text-emerald-600" />
                ) : (
                  <Mic
                    className={`h-3.5 w-3.5 ${
                      isNext
                        ? "text-slate-700 group-hover:scale-110 transition-transform"
                        : "opacity-60"
                    }`}
                  />
                )}
                <span className="text-[11px] font-black">#{slotNum}</span>
              </div>
              <span className="text-[9px] font-extrabold tracking-tight uppercase opacity-75">
                {isDone ? "Done" : "3 Min"}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}