"use client";

import React from "react";
import { ArrowRight, ExternalLink, Loader2 } from "lucide-react";
import type { SheetTab } from "./sheet-types";

interface SheetPagesViewerProps {
  title: string;
  pageUrls: string[];
  activeTab: Exclude<SheetTab, "SUBMIT">;
  zoom: number;
  onProceedToSubmit: () => void;
}

export function SheetPagesViewer({
  title,
  pageUrls,
  activeTab,
  zoom,
  onProceedToSubmit,
}: SheetPagesViewerProps) {
  const visiblePages = pageUrls
    .map((url, idx) => ({ url, pageNumber: idx + 1 }))
    .filter((item) => {
      if (activeTab === "PAGE_1") return item.pageNumber === 1;
      if (activeTab === "PAGE_2") return item.pageNumber === 2;
      return true;
    });

  return (
    <div className="mx-auto flex flex-col items-center gap-8">
      {pageUrls.length === 0 ? (
        <div className="my-16 flex flex-col items-center justify-center text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-3 text-sm font-black text-slate-700">
            Worksheet images are generating...
          </p>
        </div>
      ) : (
        visiblePages.map((item) => (
          <div
            key={item.pageNumber}
            style={{ width: `${zoom}%`, maxWidth: "100%" }}
            className="group relative w-full overflow-hidden rounded-2xl border-2 border-b-[6px] border-slate-300 bg-white shadow-xl transition-all"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
              <span className="text-xs font-black tracking-wider text-slate-500 uppercase">
                Page {item.pageNumber} of {pageUrls.length} •{" "}
                {item.pageNumber === 1
                  ? "Reference Sheet"
                  : "Worksheet Exercises"}
              </span>

              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"
              >
                <span>Open Full Size</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <img
              src={item.url}
              alt={`${title} - Page ${item.pageNumber}`}
              className="h-auto w-full object-contain"
            />
          </div>
        ))
      )}

      <div className="flex w-full max-w-3xl flex-col items-center justify-between gap-4 rounded-3xl border-2 border-b-[5px] border-indigo-200 bg-white p-5 sm:flex-row">
        <div>
          <p className="text-sm font-black text-slate-900">
            Finished reviewing the worksheet pages?
          </p>
          <p className="text-xs font-semibold text-slate-500">
            Upload a photo of your completed worksheet or type your answers to
            share with AI &amp; mark complete.
          </p>
        </div>

        <button
          type="button"
          onClick={onProceedToSubmit}
          className="inline-flex shrink-0 items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-3 text-xs font-black text-white shadow-md transition hover:-translate-y-0.5 sm:text-sm"
        >
          <span>Upload &amp; Complete</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}