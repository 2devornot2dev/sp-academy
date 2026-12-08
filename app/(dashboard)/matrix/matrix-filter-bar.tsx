// components/matrix/matrix-filter-bar.tsx
"use client";

import React from "react";
import {
  Search,
  Layers,
  Blocks,
  MessageSquareQuote,
  GitBranch,
  SlidersHorizontal,
  ArrowUpDown,
  X,
} from "lucide-react";
import { CATEGORY_META, SortByOption, ViewMode } from "./matrix-types";

interface MatrixFilterBarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  statsSummary: {
    total: number;
    singleWordsCount: number;
    phrasesCount: number;
  };
  familiesCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  categoryFilter: string;
  onCategoryChange: (cat: string) => void;
  statusFilter: string;
  onStatusChange: (status: string) => void;
  sortBy: SortByOption;
  onSortChange: (sort: SortByOption) => void;
}

const STATUS_OPTIONS = [
  { id: "ALL", label: "All Levels" },
  { id: "NEW", label: "New" },
  { id: "LEARNING", label: "Learning" },
  { id: "FAMILIAR", label: "Familiar" },
  { id: "MASTERED", label: "Mastered" },
];

export function MatrixFilterBar({
  viewMode,
  onViewModeChange,
  statsSummary,
  familiesCount,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  statusFilter,
  onStatusChange,
  sortBy,
  onSortChange,
}: MatrixFilterBarProps) {
  const categories = Object.entries(CATEGORY_META);

  return (
    <div className="mb-6 rounded-3xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-2xs space-y-3">
      {/* Row 1: Segmented View Switcher + Search Input */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-100/90 p-1">
          <button
            type="button"
            onClick={() => onViewModeChange("ALL")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all ${
              viewMode === "ALL"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>All ({statsSummary.total})</span>
          </button>

          <button
            type="button"
            onClick={() => onViewModeChange("WORDS")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all ${
              viewMode === "WORDS"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Blocks className="h-3.5 w-3.5" />
            <span>Words ({statsSummary.singleWordsCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onViewModeChange("PHRASES")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all ${
              viewMode === "PHRASES"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <MessageSquareQuote className="h-3.5 w-3.5" />
            <span>Phrases ({statsSummary.phrasesCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onViewModeChange("FAMILIES")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all ${
              viewMode === "FAMILIES"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-indigo-700 hover:bg-indigo-50"
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Families ({familiesCount})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 lg:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search word, phrase, or meaning..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-2 pr-8 pl-9 text-xs sm:text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Status Pills + Compact Category & Sort Dropdowns (No 2-row tag explosion!) */}
      {viewMode !== "FAMILIES" && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-2.5">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1">
            {STATUS_OPTIONS.map((st) => {
              const active = statusFilter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onStatusChange(st.id)}
                  className={`rounded-xl px-3 py-1 text-[11px] font-black transition-all ${
                    active
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          {/* Right Group: Category Select + Sort Select */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => onCategoryChange(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Categories</option>
                {categories.map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortByOption)}
                className="bg-transparent text-xs font-extrabold text-slate-700 focus:outline-none"
              >
                <option value="recent">Recently Seen</option>
                <option value="mastery">Highest Mastery</option>
                <option value="score">Accent Score</option>
                <option value="alpha">A → Z</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}