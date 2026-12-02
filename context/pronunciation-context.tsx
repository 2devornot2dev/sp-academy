// context/pronunciation-context.tsx
"use client";

import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
  ReactNode,
} from "react";

import { getAzureSpeechToken } from "@/app/actions/azure-speech";
import {
  PronunciationScore,
  AssessmentController,
  evaluatePronunciation,
} from "../lib/azure/index";

export type AssessmentStatus = "idle" | "listening" | "analyzing";

interface CachedToken {
  data: string | { token: string; region?: string };
  fetchedAt: number;
}

// Azure auth tokens are valid for 10 minutes; refresh after 8 minutes
const TOKEN_TTL_MS = 8 * 60 * 1000;

interface PronunciationContextProps {
  status: AssessmentStatus;
  isRecording: boolean;
  score: PronunciationScore | null;
  error: string | null;
  assessSpeech: (
    text: string,
    targetLanguage: string,
  ) => Promise<PronunciationScore | null>;
  cancelAssessment: () => void;
  reset: () => void;
  stopRecording: () => void;
}

const PronunciationContext = createContext<
  PronunciationContextProps | undefined
>(undefined);

export const PronunciationProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [status, setStatus] = useState<AssessmentStatus>("idle");
  const [score, setScore] = useState<PronunciationScore | null>(null);
  const [error, setError] = useState<string | null>(null);

  const controllerRef = useRef<AssessmentController | null>(null);
  const tokenCacheRef = useRef<CachedToken | null>(null);
  const tokenInFlightRef = useRef<Promise<
    string | { token: string; region?: string }
  > | null>(null);

  const getCachedToken = useCallback(async () => {
    const cached = tokenCacheRef.current;
    if (cached && Date.now() - cached.fetchedAt < TOKEN_TTL_MS) {
      return cached.data;
    }

    if (tokenInFlightRef.current) {
      return tokenInFlightRef.current;
    }

    const req = getAzureSpeechToken()
      .then((data) => {
        tokenCacheRef.current = { data, fetchedAt: Date.now() };
        tokenInFlightRef.current = null;
        return data;
      })
      .catch((err) => {
        tokenInFlightRef.current = null;
        throw err;
      });

    tokenInFlightRef.current = req;
    return req;
  }, []);

  // Pre-warm Azure Speech token on mount so the very first mic click has ~0ms token latency
  useEffect(() => {
    void getCachedToken().catch(() => {});
  }, [getCachedToken]);

  // Clean up any active recording if provider unmounts
  useEffect(() => {
    return () => {
      controllerRef.current?.cancel();
      controllerRef.current = null;
    };
  }, []);

  const assessSpeech = useCallback(
    async (text: string, targetLanguage: string) => {
      // Cancel any stale session before starting a new one
      if (controllerRef.current) {
        controllerRef.current.cancel();
        controllerRef.current = null;
      }

      try {
        setScore(null);
        setError(null);

        const token = await getCachedToken();

        const result = await evaluatePronunciation(
          text,
          targetLanguage,
          token,
          (controller) => {
            controllerRef.current = controller;
          },
          () => {
            setStatus("analyzing");
          },
          () => {
            setStatus("listening");
          },
        );

        setScore(result);
        return result;
      } catch (err: any) {
        const msg =
          typeof err === "string" ? err : err?.message || String(err);

        // If the cached token somehow expired early (401/Auth), invalidate it for next click
        if (
          msg.toLowerCase().includes("401") ||
          msg.toLowerCase().includes("auth") ||
          msg.toLowerCase().includes("token")
        ) {
          tokenCacheRef.current = null;
        }

        if (msg !== "Assessment canceled") {
          setError(msg);
        }
        return null;
      } finally {
        controllerRef.current = null;
        setStatus("idle");
      }
    },
    [getCachedToken],
  );

  const cancelAssessment = useCallback(() => {
    controllerRef.current?.cancel();
    controllerRef.current = null;
    setStatus("idle");
  }, []);

  const reset = useCallback(() => {
    controllerRef.current?.cancel();
    controllerRef.current = null;
    setScore(null);
    setError(null);
    setStatus("idle");
  }, []);

  const stopRecording = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.stop();
    } else {
      setStatus("idle");
    }
  }, []);

  return (
    <PronunciationContext.Provider
      value={{
        status,
        isRecording: status === "listening" || status === "analyzing",
        score,
        error,
        assessSpeech,
        cancelAssessment,
        stopRecording,
        reset,
      }}
    >
      {children}
    </PronunciationContext.Provider>
  );
};

export const usePronunciation = () => {
  const context = useContext(PronunciationContext);
  if (!context)
    throw new Error(
      "usePronunciation must be used within a PronunciationProvider",
    );
  return context;
};