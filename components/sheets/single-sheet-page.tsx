// components/sheets/single-sheet-page.tsx
"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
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
  // e.g. "French (Présent): avoir & être" -> prefix: "French · Présent", focus: "avoir & être"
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
  } = useSheet();

  const { prefix, focus } = formatCleanHeaderTitle(sheet.title, sheet.targets);

  return (
    <>
      {/* INTERACTIVE SCREEN WORKSPACE (Hidden when printing) */}
      <div className="flex h-[100dvh] flex-col overflow-hidden animate-bg p-2.5 pb-4 font-sans text-slate-900 sm:p-4 sm:pb-5 print:hidden">
        <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col gap-3">
          {/* 1. DECOUPLED FULL-WIDTH TOP BAR */}
          <Reveal
            as="header"
            y={-22}
            duration={0.55}
            className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-4 py-2.5 shadow-xs lg:flex-nowrap"
          >
            {/* Left: Back Arrow + Clean Editorial Title (Zero Flame Badge Clutter) */}
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/sheets"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                title="Back to All Spoon Sheets"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>

              <div className="flex min-w-0 items-baseline gap-2">
                {prefix && (
                  <span className="shrink-0 text-xs font-bold tracking-wide text-slate-400 uppercase">
                    {prefix}
                  </span>
                )}
                <h1 className="truncate font-serif text-base sm:text-lg font-black italic text-slate-900">
                  {focus}
                </h1>
                {isCompleted && (
                  <span className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    Verified
                  </span>
                )}
              </div>
            </div>

            {/* Center: Page Tabs */}
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "PAGE_1", label: "Page 1: Tables" },
                  { id: "PAGE_2", label: "Page 2: Drills" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                    activeTab === tab.id
                      ? "border-b-2 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setActiveTab("WHITEBOARD")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                  activeTab === "WHITEBOARD"
                    ? "border-b-2 border-indigo-900 bg-gradient-to-b from-indigo-500 to-purple-600 text-white shadow-xs"
                    : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Whiteboard</span>
                {isAiSessionLive && (
                  <span className="ml-0.5 h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("SUBMIT")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                  activeTab === "SUBMIT"
                    ? "border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950"
                    : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Upload Photo</span>
              </button>
            </div>

            {/* Right: Simple Male/Female Voice Toggle + Print */}
            <div className="flex shrink-0 items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-black">
                <button
                  type="button"
                  onClick={() => setVoiceGender("male")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition ${
                    voiceGender === "male"
                      ? "bg-white text-blue-600 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Volume2 className="h-3 w-3" />
                  <span>♂ Male</span>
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
                  <span>♀ Female</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-100"
                title="Print Clean Worksheet"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Print</span>
              </button>
            </div>
          </Reveal>

          {/* 2. MAIN FLEX-1 SPLIT */}
          <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row md:gap-4">
            <Reveal
              key={activeTab}
              y={24}
              duration={0.55}
              className="min-h-0 flex-1 overflow-y-auto rounded-3xl border-2 border-b-[6px] border-slate-200 border-b-slate-300 bg-white shadow-sm"
            >
              {activeTab === "WHITEBOARD" ? (
                <SheetAiWhiteboard />
              ) : activeTab === "SUBMIT" ? (
                <div className="p-5 sm:p-7">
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
                <div className="p-5">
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
      <div className="hidden bg-white p-8 text-black print:block">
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