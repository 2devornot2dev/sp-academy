// components/learning-hub/up-next-wide-banner.tsx
import type { LearningPathData } from "@/app/actions/get-learning-path";
import {
  Zap,
  Swords,
  Lock,
  ArrowRight,
  Flame,
  Headphones,
  Scroll,
} from "lucide-react";

type Lesson = NonNullable<LearningPathData["standardTrack"]>["lessons"][number];

export function UpNextWideBanner({
  type,
  lesson,
  milestoneNum,
  isHardView,
  displayTitles,
}: {
  type: "SPOON" | "BRIDGE" | "BOSS" | "SHEET" | null;
  lesson: Lesson;
  milestoneNum: number;
  isHardView: boolean;
  displayTitles?: Map<string, string>;
}) {
  const formattedTitle = displayTitles?.get(lesson.id) || lesson.title;
  const displaySpoonNum = lesson.orderIndex;
  const sheetTouch = lesson.sheetTouch;

  const touchLabel =
    sheetTouch?.touch === 1
      ? "Singulars"
      : sheetTouch?.touch === 2
        ? "Plurals"
        : "Full Sheet & AI Review";

  const title =
    type === "SPOON"
      ? formattedTitle ||
        (isHardView
          ? `Hard Spoon ${displaySpoonNum}`
          : `Spoon ${displaySpoonNum}`)
      : type === "BRIDGE"
        ? formattedTitle
          ? `Vocab Bridge: ${formattedTitle}`
          : `Vocab Checkpoint ${displaySpoonNum}`
        : type === "SHEET"
          ? sheetTouch
            ? `Verb Sheet (${touchLabel}): ${sheetTouch.verb}`
            : `Verb Sheet Checkpoint ${displaySpoonNum}`
          : lesson.bossStage?.scenarioData?.boss?.name ||
            (isHardView
              ? `Hard Mode Boss ${milestoneNum} Arena`
              : `Milestone ${milestoneNum} Boss Arena`);

  const badge =
    type === "SPOON"
      ? isHardView
        ? `Hard Spoon ${displaySpoonNum}`
        : `Spoon ${displaySpoonNum}`
      : type === "BRIDGE"
        ? isHardView
          ? `Hard Bridge ${displaySpoonNum}`
          : `Vocab Bridge ${displaySpoonNum}`
        : type === "SHEET"
          ? `Verb Touch ${sheetTouch?.touch ?? 1} of 3`
          : isHardView
            ? `Hard Boss ${milestoneNum}`
            : `Boss ${milestoneNum}`;

  if (isHardView) {
    return (
      <div className="relative overflow-hidden rounded-2xl bg-slate-900/90 p-4 ring-1 ring-rose-500/30 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-b-4 text-white shadow-sm ${
                type === "SHEET"
                  ? "border-emerald-950 bg-gradient-to-b from-emerald-400 to-teal-600"
                  : "border-rose-950 bg-gradient-to-b from-rose-500 to-red-700"
              }`}
            >
              {type === "BRIDGE" ? (
                <Zap className="h-5 w-5 fill-current" />
              ) : type === "SHEET" ? (
                <Scroll className="h-5 w-5" />
              ) : type === "BOSS" ? (
                <Swords className="h-5 w-5" />
              ) : (
                <Flame className="h-5 w-5 fill-amber-300 text-amber-300" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black tracking-wider text-rose-400 uppercase">
                  Next in Hard Mode
                </span>
                <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-black text-rose-200 uppercase">
                  {badge}
                </span>
              </div>
              <h4 className="mt-0.5 truncate text-sm font-black text-white sm:text-base">
                {title}
              </h4>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-4 py-2 text-xs font-extrabold text-rose-200 ring-1 ring-rose-500/30">
              <Lock className="h-3.5 w-3.5 text-rose-400" />
              <span>Unlocks Next</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </span>
          </div>
        </div>
      </div>
    );
  }

  const bannerStyles =
    type === "BRIDGE"
      ? {
          container: "bg-amber-50/75 ring-amber-200/80",
          iconBox:
            "border-b-4 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950",
          label: "text-amber-700",
          badge: "bg-amber-100 text-amber-900",
          lockIcon: "text-amber-500",
        }
      : type === "SHEET"
        ? {
            container: "bg-emerald-50/75 ring-emerald-200/80",
            iconBox:
              "border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 text-white",
            label: "text-emerald-700",
            badge: "bg-emerald-100 text-emerald-900",
            lockIcon: "text-emerald-600",
          }
        : type === "BOSS"
          ? {
              container: "bg-purple-50/75 ring-purple-200/80",
              iconBox:
                "border-b-4 border-purple-900 bg-gradient-to-b from-violet-500 to-purple-700 text-white",
              label: "text-purple-700",
              badge: "bg-purple-100 text-purple-900",
              lockIcon: "text-purple-500",
            }
          : {
              container: "bg-sky-50/75 ring-sky-200/80",
              iconBox:
                "border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white",
              label: "text-blue-700",
              badge: "bg-sky-100 text-blue-900",
              lockIcon: "text-blue-500",
            };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-4 ring-1 sm:px-5 ${bannerStyles.container}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${bannerStyles.iconBox}`}
          >
            {type === "BRIDGE" ? (
              <Zap className="h-5 w-5 fill-current" />
            ) : type === "SHEET" ? (
              <Scroll className="h-5 w-5" />
            ) : type === "BOSS" ? (
              <Swords className="h-5 w-5" />
            ) : (
              <Headphones className="h-5 w-5" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-[10px] font-black tracking-wider uppercase ${bannerStyles.label}`}
              >
                Next on Map
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${bannerStyles.badge}`}
              >
                {badge}
              </span>
            </div>
            <h4 className="mt-0.5 truncate text-sm font-black text-slate-900 sm:text-base">
              {title}
            </h4>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-slate-600 shadow-xs ring-1 ring-slate-200/80">
            <Lock className={`h-3.5 w-3.5 ${bannerStyles.lockIcon}`} />
            <span>Unlocks Next</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
          </span>
        </div>
      </div>
    </div>
  );
}