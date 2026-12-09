"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Flame,
  ImagePlus,
  Loader2,
  Scroll,
  Sparkles,
} from "lucide-react";
import type { UserSheet } from "@/app/actions/spoon-sheet-actions";
import type { SheetTab, SidebarStep } from "./sheet-types";

interface MobileHeaderProps {
  title: string;
  isCompleted: boolean;
  steps: SidebarStep[];
  activeTab: SheetTab;
  onSelectTab: (tab: SheetTab) => void;
}

export function SheetMobileHeader({
  title,
  isCompleted,
  steps,
  activeTab,
  onSelectTab,
}: MobileHeaderProps) {
  return (
    <div className="sticky top-2 z-30 flex flex-col gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md md:hidden">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/sheets"
          className="inline-flex items-center gap-1.5 text-xs font-black text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Sheets</span>
        </Link>

        <span className="truncate text-xs font-black text-slate-900">
          {title}
        </span>

        {isCompleted ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
            <CheckCircle2 className="h-3 w-3" />
            Done
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800">
            In Progress
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-1 pt-1">
        {steps.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelectTab(s.id)}
            className={`rounded-xl py-1.5 text-[11px] font-black transition ${
              activeTab === s.id
                ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {s.stepNum === 1
              ? "All"
              : s.stepNum === 2
                ? "Page 1"
                : s.stepNum === 3
                  ? "Page 2"
                  : "Upload"}
          </button>
        ))}
      </div>
    </div>
  );
}

interface SidebarProps {
  sheet: NonNullable<UserSheet>;
  steps: SidebarStep[];
  activeTab: SheetTab;
  onSelectTab: (tab: SheetTab) => void;
  uploadedCount: number;
  isSharedWithAi: boolean;
  isSharingAi: boolean;
  isSubmitting: boolean;
  isCompleted: boolean;
  onUploadClick: () => void;
  onShareWithAi: () => void;
  onSubmit: () => void;
}

export function SheetSidebar({
  sheet,
  steps,
  activeTab,
  onSelectTab,
  uploadedCount,
  isSharedWithAi,
  isSharingAi,
  isSubmitting,
  isCompleted,
  onUploadClick,
  onShareWithAi,
  onSubmit,
}: SidebarProps) {
  return (
    <aside className="sticky top-6 hidden h-fit w-full shrink-0 flex-col justify-between rounded-[2rem] border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white p-6 shadow-sm md:flex md:w-76 lg:w-84">
      <div>
        <Link
          href="/sheets"
          className="mb-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Spoon Sheets</span>
        </Link>

        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-xl border-b-[3px] border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-600 px-3 py-1 text-[11px] font-black tracking-wide text-white uppercase shadow-2xs">
            <Scroll className="h-3.5 w-3.5" />
            <span>
              {sheet.targetLanguage} • {sheet.type}
            </span>
          </span>

          {isCompleted && (
            <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Completed</span>
            </span>
          )}
        </div>

        <h1 className="text-xl font-black tracking-tight text-slate-900 lg:text-2xl">
          {sheet.title}
        </h1>

        {sheet.targets && sheet.targets.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {sheet.targets.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-b-4 border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-black text-slate-800"
              >
                <Flame className="h-3 w-3 fill-amber-400 text-amber-500" />
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="my-6 flex flex-col gap-2.5">
          {steps.map((s) => {
            const isActive = activeTab === s.id;
            const Icon = s.icon;

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectTab(s.id)}
                className={`flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left transition-all duration-200 ${
                  isActive
                    ? "bg-sky-50/90 ring-2 ring-sky-300/90 shadow-2xs"
                    : "hover:bg-slate-50"
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-black transition-all ${
                    isActive
                      ? "scale-105 border-b-[4px] border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-md shadow-blue-500/25"
                      : s.done
                        ? "border-b-[4px] border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                        : "border-b-[3px] border-slate-300 bg-slate-100 text-slate-500"
                  }`}
                >
                  {s.done && !isActive ? (
                    <Check size={18} strokeWidth={3.5} />
                  ) : (
                    <Icon size={18} strokeWidth={2.3} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm font-black ${
                      isActive ? "text-slate-900" : "text-slate-700"
                    }`}
                  >
                    {s.title}
                  </p>
                  <p
                    className={`truncate text-[11px] font-semibold ${
                      isActive ? "text-blue-600" : "text-slate-400"
                    }`}
                  >
                    {s.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={onUploadClick}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-slate-50 px-4 py-3 text-xs font-black text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-100 active:translate-y-0.5"
        >
          <ImagePlus className="h-4 w-4 text-indigo-600" />
          <span>
            {uploadedCount > 0
              ? `Uploaded (${uploadedCount}) • Add More`
              : "Upload Completed Sheet Photo"}
          </span>
        </button>

        <button
          type="button"
          onClick={onShareWithAi}
          disabled={isSharingAi}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-3 text-xs font-black transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 ${
            isSharedWithAi
              ? "border-violet-800 bg-gradient-to-b from-violet-500 to-purple-600 text-white shadow-md"
              : "border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-500/20"
          }`}
        >
          {isSharingAi ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-amber-300" />
          )}
          <span>
            {isSharedWithAi
              ? "Shared with AI Coach ✓"
              : "Share Sheet with AI Coach"}
          </span>
        </button>

        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-300 via-emerald-400 to-teal-500 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 disabled:opacity-50"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          <span>
            {isSubmitting
              ? "Saving to Database..."
              : isCompleted
                ? "Update Completed Sheet"
                : "Complete & Save Sheet"}
          </span>
        </button>
      </div>
    </aside>
  );
}