// components/sheets/single-sheet-page.tsx
"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Lock,
  Printer,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { UserSheet } from "@/app/actions/spoon-sheet-actions";
import { PronunciationProvider } from "@/context/pronunciation-context";
import { MatrixProvider } from "@/context/matrix-context";
import { SheetProvider, useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { SheetPagesViewer } from "./sheet-pages-viewer";
import { SheetSubmitPanel } from "./sheet-submit-panel";
import { VerbSheetRenderer } from "./verb-sheet-renderer";
import { VerbPronunciationModal } from "./verb-pronunciation-modal";
import { SheetAiSidebar } from "./sheet-ai-sidebar";
import { SheetAiWhiteboard } from "./sheet-ai-whiteboard";

function formatCleanHeaderTitle(title: string, targets?: string[] | null) {
  const colonIdx = title.indexOf(":");
  if (colonIdx !== -1) {
    const left = title
      .slice(0, colonIdx)
      .replace(/\(([^)]+)\)/, "· $1")
      .trim();
    const right = title.slice(colonIdx + 1).trim();
    return { prefix: left, focus: right };
  }
  if (targets && targets.length > 0) {
    return { prefix: title, focus: targets.join(" & ") };
  }
  return { prefix: "", focus: title };
}

export function SingleSheetPage({ sheet }: { sheet: UserSheet }) {
  if (!sheet) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
        <h2 className="text-2xl font-black text-slate-800">
          Spoon Sheet not found
        </h2>
        <p className="mt-1 text-sm font-medium text-slate-500">
          This worksheet may not exist or is still being generated.
        </p>
        <Link
          href="/sheets"
          className="mt-5 inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-3 text-xs font-black text-white shadow-md"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Spoon Sheets</span>
        </Link>
      </div>
    );
  }

  return (
    <MatrixProvider>
      <PronunciationProvider>
        <SheetProvider sheet={sheet}>
          <SheetEngineShell />
        </SheetProvider>
      </PronunciationProvider>
    </MatrixProvider>
  );
}

function SheetEngineShell() {
  const {
    sheet,
    targetLangCode,
    tables,
    questions,
    isJsonSheet,
    pageUrls,
    activeTab,
    setActiveTab,
    voiceGender,
    setVoiceGender,
    isFromHub,
    isPathLocked,
    isTouch1Only,
    isTouch2Only,
    isCurrentTouchAlreadyDone,
    answers,
    setAnswer,
    answeredCount,
    uploadedFiles,
    openFilePicker,
    removeUploadedFile,
    isSharedWithAi,
    isSharingAi,
    isSubmitting,
    isCompleted,
    isAiSessionLive,
    checkAnswersAndUnlockAi,
    submitPhotoAndGrade,
    tryModalTarget,
    closeTryModal,
    rowScores,
    saveRowScore,
    playRowAudio,
    isDrillsLocked,
    page1TotalCount,
    heardPage1Count
  } = useSheet();

  const { prefix, focus } = formatCleanHeaderTitle(sheet.title, sheet.targets);
  const isPartialTouch = isTouch1Only || isTouch2Only;
  const backHref = isFromHub ? "/learning-hub" : "/sheets";
  const milestoneNum =
    (sheet as any).sheetAccess?.milestoneIndex ?? sheet.orderIndex ?? 1;

  // Hard gate if user direct-URLs into a locked verb sheet
  if (isPathLocked) {
    return (
      <div className="flex min-h-[85vh] flex-col items-center justify-center p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-b-4 border-emerald-200 bg-emerald-50 text-emerald-600 shadow-sm">
          <Lock className="h-8 w-8" />
        </div>
        <span className="mt-4 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-black tracking-wider text-slate-600 uppercase">
          Milestone {milestoneNum} • Pathing Exclusive
        </span>
        <h2 className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl">
          Unlock This Verb Sheet on Your Learning Hub
        </h2>
        <p className="mt-2 max-w-md text-sm font-medium text-slate-500">
          Verb sheets unlock step-by-step inside your Learning Hub adventure
          map—Singulars after Spoon I, Plurals after Spoon II, and Live AI
          Review after Spoon III.
        </p>
        <Link
          href="/learning-hub"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-600 px-7 py-3 text-sm font-black text-white shadow-md transition hover:brightness-105"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Go to Learning Hub</span>
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* Isolate ONLY the clean worksheet on print (hides outer app navbar & sidebar icon) */}
      <style>{`
        @media print {
          html, body {
            background: #ffffff !important;
          }
          body * {
            visibility: hidden !important;
          }
          #spoon-sheet-print-root,
          #spoon-sheet-print-root * {
            visibility: visible !important;
          }
          #spoon-sheet-print-root {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 20px 28px !important;
            background: #ffffff !important;
            z-index: 99999 !important;
          }
        }
      `}</style>

      {/* INTERACTIVE SCREEN WORKSPACE (Scrollable on Mobile, Split Viewport on Desktop) */}
      <div
        className={`flex min-h-[100dvh] flex-col animate-bg p-2.5 font-sans text-slate-900 sm:p-4 md:h-[100dvh] md:overflow-hidden md:pb-5 print:hidden ${
          isPartialTouch ? "pb-24 sm:pb-24" : "pb-32 sm:pb-32"
        }`}
      >
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3 md:min-h-0">
          {/* 1. COMPACT RESPONSIVE TOP BAR (Desktop only — merged into bottom dock on mobile) */}
          <header className="relative z-20 hidden shrink-0 flex-col gap-2.5 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-3 py-2.5 shadow-xs sm:px-4 md:flex lg:flex-row lg:items-center lg:justify-between lg:gap-3">
            {/* Row 1 on mobile: Back + Title Left | Voice + Print Right */}
            <div className="flex min-w-0 items-center justify-between gap-2 lg:contents">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3 lg:order-1">
                <Link
                  href={backHref}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  title={
                    isFromHub
                      ? "Back to Learning Hub"
                      : "Back to All Spoon Sheets"
                  }
                >
                  <ArrowLeft className="h-4 w-4" />
                </Link>

                <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  {prefix && (
                    <span className="hidden shrink-0 text-[11px] font-bold tracking-wide text-slate-400 uppercase sm:inline sm:text-xs">
                      {prefix}
                    </span>
                  )}
                  <h1 className="truncate font-serif text-base font-black italic text-slate-900 sm:text-lg">
                    {focus}
                  </h1>
                  {isTouch1Only && (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-black text-blue-800 uppercase">
                      Part 1/3 · Singulars
                      {isCurrentTouchAlreadyDone ? " ✓" : ""}
                    </span>
                  )}
                  {isTouch2Only && (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-black text-purple-800 uppercase">
                      Part 2/3 · Plurals
                      {isCurrentTouchAlreadyDone ? " ✓" : ""}
                    </span>
                  )}
                  {!isPartialTouch && isCompleted && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      Verified
                    </span>
                  )}
                </div>
              </div>

              {/* Right controls: compact Male/Female toggle + Print */}
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:order-3">
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-black sm:text-xs">
                  <button
                    type="button"
                    onClick={() => setVoiceGender("male")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition ${
                      voiceGender === "male"
                        ? "bg-white text-blue-600 shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Volume2 className="hidden h-3 w-3 sm:inline" />
                    <span>♂</span>
                    <span className="hidden sm:inline">Male</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceGender("female")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition ${
                      voiceGender === "female"
                        ? "bg-white text-pink-600 shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span>♀</span>
                    <span className="hidden sm:inline">Female</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-100 sm:inline-flex"
                  title="Print Clean Worksheet"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Print</span>
                </button>
              </div>
            </div>

            {/* Row 2 on mobile (Center on desktop): Clean non-clipping tabs */}
            <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center lg:order-2 lg:shrink-0">
              {(
                [
                  { id: "PAGE_1", short: "1. Tables", full: "Page 1: Tables" },
                  { id: "PAGE_2", short: "2. Drills", full: "Page 2: Drills" },
                ] as const
              ).map((tab) => {
                const locked = tab.id === "PAGE_2" && isDrillsLocked;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-disabled={locked}
                    title={
                      locked
                        ? `Listen to all ${page1TotalCount} words on Page 1 first (${heardPage1Count}/${page1TotalCount})`
                        : undefined
                    }
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-center text-xs font-black whitespace-nowrap transition sm:px-3 ${
                      activeTab === tab.id
                        ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                        : locked
                          ? "cursor-not-allowed bg-slate-100/80 text-slate-400"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {locked && <Lock className="h-3 w-3 shrink-0" />}
                    <span className="sm:hidden">{tab.short}</span>
                    <span className="hidden sm:inline">{tab.full}</span>
                  </button>
                );
              })}

              {!isPartialTouch && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab("WHITEBOARD")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-black whitespace-nowrap transition sm:px-3 ${
                      activeTab === "WHITEBOARD"
                        ? "border-b-2 border-indigo-900 bg-gradient-to-b from-indigo-500 to-purple-600 text-white shadow-xs"
                        : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span className="sm:hidden">Whiteboard</span>
                    <span className="hidden sm:inline">AI Whiteboard</span>
                    {isAiSessionLive && (
                      <span className="ml-0.5 h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("SUBMIT")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-black whitespace-nowrap transition sm:px-3 ${
                      activeTab === "SUBMIT"
                        ? "border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5 shrink-0" />
                    <span className="sm:hidden">Photo</span>
                    <span className="hidden sm:inline">Upload Photo</span>
                  </button>
                </>
              )}
            </div>
          </header>

          {/* 2. MAIN WORKSPACE: Stacked natural scroll on mobile, side-by-side split on desktop */}
          <div className="flex flex-1 flex-col gap-3 md:min-h-0 md:flex-row md:gap-4">
            <Reveal
              key={activeTab}
              y={24}
              duration={0.55}
              className="w-full rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white shadow-sm md:min-h-0 md:flex-1 md:overflow-y-auto"
            >
              {activeTab === "WHITEBOARD" ? (
                <SheetAiWhiteboard />
              ) : activeTab === "SUBMIT" ? (
                <div className="p-4 sm:p-7">
                  <SheetSubmitPanel
                    uploadedFiles={uploadedFiles}
                    onUploadClick={openFilePicker}
                    onRemoveFile={removeUploadedFile}
                    isSharedWithAi={isSharedWithAi}
                    isSharingAi={isSharingAi}
                    onShareWithAi={() => void checkAnswersAndUnlockAi()}
                    questions={questions}
                    answers={answers}
                    answeredCount={answeredCount}
                    onAnswerChange={setAnswer}
                    isSubmitting={isSubmitting}
                    isCompleted={isCompleted}
                    onSubmit={() => void submitPhotoAndGrade()}
                  />
                </div>
              ) : isJsonSheet ? (
                <VerbSheetRenderer />
              ) : (
                <div className="p-4 sm:p-5">
                  <SheetPagesViewer
                    title={sheet.title}
                    pageUrls={pageUrls}
                    activeTab={activeTab}
                    zoom={100}
                    onProceedToSubmit={() => setActiveTab("SUBMIT")}
                  />
                </div>
              )}
            </Reveal>

            <SheetAiSidebar />
          </div>
        </div>

        <VerbPronunciationModal
          isOpen={Boolean(tryModalTarget)}
          row={tryModalTarget?.row || null}
          verb={tryModalTarget?.verb || ""}
          tense={tryModalTarget?.tense || "Présent"}
          targetLangCode={targetLangCode}
          userId={sheet.currentUserId}
          existingScore={
            tryModalTarget ? rowScores[tryModalTarget.row.id] : undefined
          }
          onClose={closeTryModal}
          onPlayRowAudio={playRowAudio}
          onSaveScore={saveRowScore}
        />
      </div>

      {/* DEDICATED CLEAN PRINT LAYOUT */}
      <div
        id="spoon-sheet-print-root"
        className="hidden bg-white p-8 text-black print:block"
      >
        <div className="mb-6 border-b-2 border-black pb-3 text-center">
          <p className="text-xs font-bold tracking-widest uppercase">
            Spoon Academy • Printable Language Worksheet
          </p>
          <h1 className="mt-1 text-2xl font-black">{sheet.title}</h1>
        </div>

        {tables.length > 0 && (
          <div className="mb-8">
            <h2 className="mb-3 text-sm font-black uppercase">
              Part 1 — Reference Tables
            </h2>
            <div className="grid grid-cols-2 gap-6">
              {tables.map((t) => (
                <div key={t.id} className="border border-black">
                  <div className="border-b border-black bg-slate-100 px-3 py-1.5 text-sm font-black uppercase">
                    {t.verb} ({t.meaning}) — {t.tense}
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-black bg-slate-50">
                        <th className="border-r border-black px-2.5 py-1">
                          Subject
                        </th>
                        <th className="border-r border-black px-2.5 py-1">
                          Conjugation
                        </th>
                        <th className="px-2.5 py-1">{sheet.nativeLanguage}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.map((r) => (
                        <tr key={r.id} className="border-b border-slate-300">
                          <td className="border-r border-black px-2.5 py-1.5 font-semibold">
                            {r.subject}
                          </td>
                          <td className="border-r border-black px-2.5 py-1.5 font-black">
                            {r.conjugation}
                          </td>
                          <td className="px-2.5 py-1.5">{r.translation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </div>
        )}

        {questions.length > 0 && (
          <div>
            <h2 className="mb-3 text-sm font-black uppercase">
              Part 2 — Fill in the Blanks
            </h2>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
              {questions.map((q, idx) => (
                <div key={q.id || idx} className="py-1">
                  <p className="font-bold">
                    {idx + 1}.{" "}
                    {(q.prompt || "").replace(/_{2,}/g, "__________________")}
                  </p>
                  {q.translation && (
                    <p className="pl-5 text-xs text-slate-600">
                      ({q.translation})
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}