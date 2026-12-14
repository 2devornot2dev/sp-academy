// components/learning-hub/learning-hub-config.ts
export const HARD_MODE_UNLOCK_SPOON = 30;

export const STANDARD_NODE_3D_STYLES = {
  SPOON: {
    active:
      "bg-gradient-to-b from-sky-400 to-blue-600 border-b-[6px] border-blue-800 text-white shadow-[0_10px_20px_rgba(37,99,235,0.38),inset_0_2px_0_rgba(255,255,255,0.45)]",
    done: "bg-gradient-to-b from-sky-400 to-blue-600 border-b-[6px] border-blue-800 text-white shadow-[0_6px_14px_rgba(37,99,235,0.25),inset_0_2px_0_rgba(255,255,255,0.4)]",
    locked:
      "bg-gradient-to-b from-sky-100 to-blue-200/90 border-b-[6px] border-blue-300 text-blue-700 shadow-[inset_0_2px_0_rgba(255,255,255,0.75)]",
    pedestalActive: "bg-blue-400/70",
    pedestalDone: "bg-blue-300/60",
    pedestalLocked: "bg-blue-100",
    labelColor: "text-blue-700",
    halo: "bg-blue-400/30",
  },
  BRIDGE: {
    active:
      "bg-gradient-to-b from-amber-300 to-orange-500 border-b-[5px] border-orange-700 text-slate-950 shadow-[0_10px_20px_rgba(245,158,11,0.42),inset_0_2px_0_rgba(255,255,255,0.6)]",
    done: "bg-gradient-to-b from-amber-400 to-orange-500 border-b-[5px] border-orange-700 text-white shadow-[0_6px_14px_rgba(245,158,11,0.28),inset_0_2px_0_rgba(255,255,255,0.45)]",
    locked:
      "bg-gradient-to-b from-amber-100 to-amber-200/90 border-b-[5px] border-amber-300 text-amber-700 shadow-[inset_0_2px_0_rgba(255,255,255,0.75)]",
    pedestalActive: "bg-amber-400/70",
    pedestalDone: "bg-amber-300/60",
    pedestalLocked: "bg-amber-100",
    labelColor: "text-amber-700",
    halo: "bg-amber-400/35",
  },
  SHEET: {
    active:
      "bg-gradient-to-b from-emerald-400 to-teal-600 border-b-[5px] border-emerald-800 text-white shadow-[0_10px_20px_rgba(16,185,129,0.42),inset_0_2px_0_rgba(255,255,255,0.5)]",
    done: "bg-gradient-to-b from-emerald-400 to-teal-600 border-b-[5px] border-emerald-800 text-white shadow-[0_6px_14px_rgba(16,185,129,0.28),inset_0_2px_0_rgba(255,255,255,0.45)]",
    locked:
      "bg-gradient-to-b from-emerald-100 to-teal-200/90 border-b-[5px] border-emerald-300 text-emerald-700 shadow-[inset_0_2px_0_rgba(255,255,255,0.75)]",
    pedestalActive: "bg-emerald-400/70",
    pedestalDone: "bg-emerald-300/60",
    pedestalLocked: "bg-emerald-100",
    labelColor: "text-emerald-700",
    halo: "bg-emerald-400/35",
  },
  BOSS: {
    active:
      "bg-gradient-to-b from-violet-500 via-purple-600 to-fuchsia-600 border-b-[7px] border-purple-950 text-white shadow-[0_12px_24px_rgba(147,51,234,0.45),inset_0_2px_0_rgba(255,255,255,0.45)]",
    done: "bg-gradient-to-b from-violet-500 to-purple-700 border-b-[7px] border-purple-950 text-white shadow-[0_6px_14px_rgba(147,51,234,0.3)]",
    locked:
      "bg-gradient-to-b from-violet-100 via-purple-100 to-fuchsia-100 border-b-[7px] border-purple-300 text-purple-700 shadow-[inset_0_2px_0_rgba(255,255,255,0.75)]",
    pedestalActive: "bg-purple-400/70",
    pedestalDone: "bg-purple-300/60",
    pedestalLocked: "bg-purple-100",
    labelColor: "text-purple-700",
    halo: "bg-purple-400/30",
  },
} as const;

export const HARD_NODE_3D_STYLES = {
  SPOON: {
    active:
      "bg-gradient-to-b from-rose-500 via-red-600 to-rose-700 border-b-[6px] border-rose-950 text-white shadow-[0_10px_24px_rgba(244,63,94,0.48),inset_0_2px_0_rgba(255,255,255,0.4)]",
    done: "bg-gradient-to-b from-rose-500 to-red-700 border-b-[6px] border-rose-950 text-white shadow-[0_6px_14px_rgba(244,63,94,0.3)]",
    locked:
      "bg-slate-900/90 border-2 border-rose-500/30 border-b-[6px] border-b-rose-950 text-rose-300/70",
    pedestalActive: "bg-rose-500/60",
    pedestalDone: "bg-rose-500/40",
    pedestalLocked: "bg-slate-800",
    labelColor: "text-rose-300",
    halo: "bg-rose-500/40",
  },
  BRIDGE: {
    active:
      "bg-gradient-to-b from-fuchsia-400 to-pink-600 border-b-[5px] border-pink-950 text-white shadow-[0_10px_22px_rgba(217,70,239,0.45),inset_0_2px_0_rgba(255,255,255,0.45)]",
    done: "bg-gradient-to-b from-fuchsia-500 to-pink-700 border-b-[5px] border-pink-950 text-white shadow-[0_6px_14px_rgba(217,70,239,0.3)]",
    locked:
      "bg-slate-900/90 border-2 border-fuchsia-500/30 border-b-[5px] border-b-fuchsia-950 text-fuchsia-300/70",
    pedestalActive: "bg-fuchsia-500/60",
    pedestalDone: "bg-fuchsia-500/40",
    pedestalLocked: "bg-slate-800",
    labelColor: "text-fuchsia-300",
    halo: "bg-fuchsia-500/40",
  },
  SHEET: {
    active:
      "bg-gradient-to-b from-emerald-400 to-teal-600 border-b-[5px] border-emerald-950 text-slate-950 shadow-[0_10px_22px_rgba(16,185,129,0.45),inset_0_2px_0_rgba(255,255,255,0.5)]",
    done: "bg-gradient-to-b from-emerald-500 to-teal-700 border-b-[5px] border-emerald-950 text-white shadow-[0_6px_14px_rgba(16,185,129,0.3)]",
    locked:
      "bg-slate-900/90 border-2 border-emerald-500/30 border-b-[5px] border-b-emerald-950 text-emerald-300/70",
    pedestalActive: "bg-emerald-500/60",
    pedestalDone: "bg-emerald-500/40",
    pedestalLocked: "bg-slate-800",
    labelColor: "text-emerald-300",
    halo: "bg-emerald-500/40",
  },
  BOSS: {
    active:
      "bg-gradient-to-b from-amber-300 via-orange-500 to-red-600 border-b-[7px] border-red-950 text-slate-950 shadow-[0_12px_28px_rgba(245,158,11,0.5),inset_0_2px_0_rgba(255,255,255,0.65)]",
    done: "bg-gradient-to-b from-amber-400 to-orange-600 border-b-[7px] border-red-950 text-slate-950 shadow-[0_6px_16px_rgba(245,158,11,0.35)]",
    locked:
      "bg-slate-900/90 border-2 border-amber-500/35 border-b-[7px] border-b-amber-950 text-amber-300/80",
    pedestalActive: "bg-amber-400/70",
    pedestalDone: "bg-amber-400/40",
    pedestalLocked: "bg-slate-800",
    labelColor: "text-amber-300",
    halo: "bg-amber-400/40",
  },
} as const;