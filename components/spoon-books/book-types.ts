// components/spoon-books/book-types.ts
"use client";

import { useState, useEffect } from "react";
import type {
  SpoonBookWebhookPayload,
  LocalizedPage,
} from "@/lib/schema/book-schema";
import type { BookPairMode } from "@/lib/books/reading-pair";

export const CELEBRATION_EMOJIS = [
  { emoji: "🎉", left: "12%", delay: 0, xDrift: -18 },
  { emoji: "✨", left: "26%", delay: 0.06, xDrift: 14 },
  { emoji: "🌟", left: "42%", delay: 0.02, xDrift: -10 },
  { emoji: "🥳", left: "58%", delay: 0.08, xDrift: 20 },
  { emoji: "💫", left: "74%", delay: 0.04, xDrift: -15 },
  { emoji: "🏆", left: "88%", delay: 0.1, xDrift: 12 },
];

export const SPEED_OPTIONS = [
  { label: "0.75x", value: 0.75 },
  { label: "0.85x", value: 0.85 },
  { label: "1x", value: 1.0 },
] as const;

export const CAMERA_MOTIONS = [
  { scale: [1.0, 1.065], x: ["0%", "-1.2%"], y: ["0%", "-0.8%"] },
  { scale: [1.05, 1.0], x: ["-1%", "0.8%"], y: ["-0.6%", "0%"] },
  { scale: [1.0, 1.06], x: ["0%", "1.2%"], y: ["0%", "-1%"] },
  { scale: [1.04, 1.0], x: ["1%", "-0.8%"], y: ["0.5%", "-0.5%"] },
];

export type ReadingMode = "listen" | "read";

export interface WordPronResult {
  word: string;
  accuracy: number;
  errorType?: string;
}

export interface PagePronResult {
  overallScore: number;
  wordScores: Record<string, WordPronResult>;
}

export interface BookWrapperProps {
  book: SpoonBookWebhookPayload & {
    id: string;
    mediaUrls?: {
      coverImageUrl?: string;
      introVideoUrl?: string;
      pageImageUrls?: string[];
      sentenceAudioUrls?: Record<string, string>;
    };
  };
  userPlan?: string;
  initialPairMode?: BookPairMode;
  nativeLang?: string;
  targetLang?: string;
  initialPage?: number;
  initialCompletedCheckpoints?: number[];
  initialPronunciationScores?: Record<string, PagePronResult>;
  onBackToLibrary: () => void;
  onSaveProgress?: (progress: {
    bookId: string;
    targetLanguage: string;
    currentPage: number;
    completedCheckpoints: number[];
    isFinished: boolean;
    pronunciationScores?: Record<string, PagePronResult>;
  }) => Promise<void>;
}

export const cleanTokenKey = (w: string) =>
  w
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "")
    .trim();

export function parseAzurePronunciation(rawResult: any): PagePronResult | null {
  if (!rawResult) return null;

  const overall = Math.round(
    Number(
      rawResult.pronunciationScore ??
        rawResult.accuracyScore ??
        rawResult.overallScore ??
        rawResult.score ??
        rawResult.NBest?.[0]?.PronunciationAssessment?.PronScore ??
        0,
    ),
  );

  const rawWords: any[] =
    rawResult.words ||
    rawResult.wordScores ||
    rawResult.NBest?.[0]?.Words ||
    [];

  const wordScores: Record<string, WordPronResult> = {};
  rawWords.forEach((w, idx) => {
    const surface = String(w.word ?? w.Word ?? "").trim();
    const acc = Math.round(
      Number(
        w.accuracyScore ??
          w.AccuracyScore ??
          w.score ??
          w.PronunciationAssessment?.AccuracyScore ??
          overall,
      ),
    );
    const err =
      w.errorType ??
      w.ErrorType ??
      w.PronunciationAssessment?.ErrorType ??
      "None";

    const key = cleanTokenKey(surface);
    if (key) {
      wordScores[key] = { word: surface, accuracy: acc, errorType: err };
      wordScores[`idx:${idx}`] = {
        word: surface,
        accuracy: acc,
        errorType: err,
      };
    }
  });

  return { overallScore: overall, wordScores };
}

/**
 * Resolves a speakable target phrase for `speak_phrase` checkpoints even when the LLM
 * left `speakChallenge.targetPhrase` null or embedded the word after a colon in `questionNative`.
 */
export function resolveCheckpointTargetPhrase(
  pageContent?: LocalizedPage,
): string {
  const cp = pageContent?.checkpoint as any;
  if (!cp) return "";

  const explicit =
    cp.speakChallenge?.targetPhrase ||
    cp.speakChallenge?.phrase ||
    cp.speakChallenge?.word ||
    cp.speakChallenge?.text ||
    cp.targetPhrase;

  if (explicit && String(explicit).trim()) {
    return String(explicit).trim();
  }

  // Fallback 1: Extract word/phrase after colon in questionNative (e.g. "Repeat the word after Vox: ballon")
  if (
    typeof cp.questionNative === "string" &&
    cp.questionNative.includes(":")
  ) {
    const afterColon = cp.questionNative.split(":").pop()?.trim();
    if (afterColon) {
      return afterColon.replace(/^[«"“']|[»"”'.!?]$/g, "").trim();
    }
  }

  // Fallback 2: First definition word or first sentence on the page
  return (
    pageContent?.definitions?.[0]?.word ||
    pageContent?.sentences?.[0]?.textTarget ||
    ""
  ).trim();
}

export function useIsMobileLandscape(): boolean {
  const [isMobileLandscape, setIsMobileLandscape] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(
      "(orientation: landscape) and (max-height: 540px)",
    );
    const update = () => setIsMobileLandscape(mq.matches);
    update();
    mq.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      mq.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return isMobileLandscape;
}