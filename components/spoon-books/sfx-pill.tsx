// components/spoon-books/sfx-pill.tsx
"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Volume2, RefreshCw, SlidersHorizontal, X, Check } from "lucide-react";
import { toast } from "sonner";
import type { SentenceSfxCue } from "@/lib/schema/book-schema";

interface SfxPillBarProps {
  cues: Array<{ sentenceIdx: number; sfx: SentenceSfxCue }>;
  activeSfxSentenceIdx: number | null;
  canEdit?: boolean;
  onPlaySfx: (sfx: SentenceSfxCue, overrideUrl?: string) => void;
  onSfxUrlUpdated: (s3Key: string, newPresignedUrl: string) => void;
}

export function SfxPillBar({
  cues,
  activeSfxSentenceIdx,
  canEdit = true,
  onPlaySfx,
  onSfxUrlUpdated,
}: SfxPillBarProps) {
  const [editingCue, setEditingCue] = useState<SentenceSfxCue | null>(null);
  const [promptInput, setPromptInput] = useState("");
  const [isRegenerating, setIsRegenerating] = useState(false);

  if (!cues.length) return null;

  const openEditor = (e: React.MouseEvent, sfx: SentenceSfxCue) => {
    e.stopPropagation();
    setEditingCue(sfx);
    setPromptInput(sfx.prompt || `${sfx.category} ${sfx.slug.replace(/_/g, " ")}`);
  };

  const handleRegenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCue || isRegenerating) return;
    setIsRegenerating(true);

    try {
      const res = await fetch("/api/books/sfx/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: editingCue.category,
          slug: editingCue.slug,
          prompt: promptInput,
          audioS3Key: editingCue.audioS3Key,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to regenerate SFX");

      if (data.s3Key && data.presignedUrl) {
        onSfxUrlUpdated(data.s3Key, data.presignedUrl);
        editingCue.prompt = data.prompt;
        onPlaySfx(editingCue, data.presignedUrl);
      }
      toast.success(`Updated '${editingCue.slug}' in SFX cache!`);
      setEditingCue(null);
    } catch (err: any) {
      toast.error(err?.message || "Could not regenerate sound effect");
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <div className="relative flex flex-wrap items-center gap-1.5">
      {cues.map(({ sentenceIdx, sfx }) => {
        const isTriggering = activeSfxSentenceIdx === sentenceIdx;

        return (
          <motion.div
            key={`${sentenceIdx}-${sfx.slug}`}
            animate={
              isTriggering
                ? { scale: [1, 1.16, 1.06, 1], y: [0, -4, 0] }
                : { scale: 1, y: 0 }
            }
            transition={{ duration: 0.4 }}
            className={`inline-flex items-center gap-1 rounded-full border border-b-[3px] px-2.5 py-1 text-[11px] font-black shadow-md backdrop-blur-md transition-colors ${
              isTriggering
                ? "border-amber-600 bg-amber-300 text-slate-950 shadow-amber-400/40"
                : "border-white/25 bg-slate-950/75 text-white hover:bg-slate-900/90"
            }`}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlaySfx(sfx);
              }}
              className="inline-flex items-center gap-1.5"
              title={`Tap to hear: ${sfx.slug} (${sfx.category})`}
            >
              <span className="text-sm leading-none">{sfx.emoji || "🔊"}</span>
              <span>{sfx.label || sfx.slug.replace(/_/g, " ")}</span>
              <Volume2
                className={`h-3 w-3 ${
                  isTriggering ? "text-slate-950" : "text-amber-300"
                }`}
              />
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={(e) => openEditor(e, sfx)}
                className={`ml-0.5 rounded-full p-0.5 opacity-60 transition hover:opacity-100 ${
                  isTriggering
                    ? "hover:bg-black/10"
                    : "hover:bg-white/15"
                }`}
                title={`Edit / Regenerate cached SFX (${sfx.category}/${sfx.slug})`}
              >
                <SlidersHorizontal className="h-2.5 w-2.5" />
              </button>
            )}
          </motion.div>
        );
      })}

      {/* Inline Live SFX Editor Popover */}
      <AnimatePresence>
        {editingCue && (
          <motion.form
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            onSubmit={handleRegenerate}
            onClick={(e) => e.stopPropagation()}
            className="absolute top-10 left-0 z-50 w-72 rounded-2xl border-2 border-slate-200 bg-white p-3 text-slate-900 shadow-2xl"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-black tracking-wider text-indigo-600 uppercase">
                SFX Cache: {editingCue.category}/{editingCue.slug}
              </span>
              <button
                type="button"
                onClick={() => setEditingCue(null)}
                className="rounded-lg p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Describe isolated sound effect..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />

            <div className="mt-2 flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => onPlaySfx(editingCue)}
                className="rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-black text-slate-700 hover:bg-slate-200"
              >
                Test Current
              </button>
              <button
                type="submit"
                disabled={isRegenerating}
                className="inline-flex items-center gap-1 rounded-xl border-b-2 border-indigo-800 bg-indigo-600 px-3 py-1 text-[11px] font-black text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {isRegenerating ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    <span>Baking...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-3 w-3" />
                    <span>Regenerate SFX</span>
                  </>
                )}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}