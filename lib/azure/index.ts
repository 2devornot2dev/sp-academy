// lib/azure/index.ts
import * as sdk from "microsoft-cognitiveservices-speech-sdk";

export interface WordAssessment {
  word: string;
  accuracyScore: number;
  errorType: "None" | "Mispronunciation" | "Omission" | "Insertion" | string;
}

export interface PronunciationScore {
  pronunciationScore: number;
  accuracyScore: number;
  fluencyScore: number;
  completenessScore: number;
  recognizedText: string;
  words: WordAssessment[];
}

export interface AssessmentController {
  stop: () => void;
  cancel: () => void;
}

interface SegmentCapture {
  text: string;
  pronunciationScore: number;
  accuracyScore: number;
  fluencyScore: number;
  completenessScore: number;
  words: WordAssessment[];
}

const cleanToken = (w: string) =>
  w
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "")
    .trim();

/**
 * Merges 1 or more continuous Azure recognition segments back onto the reference text
 * so multi-sentence pages or mid-sentence pauses don't lose words or zero out scores.
 */
function aggregateSegments(
  referenceText: string,
  segments: SegmentCapture[],
): PronunciationScore {
  if (segments.length === 1) {
    const seg = segments[0];
    return {
      pronunciationScore: Math.round(seg.pronunciationScore),
      accuracyScore: Math.round(seg.accuracyScore),
      fluencyScore: Math.round(seg.fluencyScore),
      completenessScore: Math.round(seg.completenessScore),
      recognizedText: seg.text,
      words: seg.words,
    };
  }

  // Collect all spoken (non-omitted) word scores across segments in order
  const spokenQueue: WordAssessment[] = [];
  for (const seg of segments) {
    for (const w of seg.words) {
      if (w.errorType !== "Omission" && w.errorType !== "Insertion") {
        spokenQueue.push(w);
      }
    }
  }

  // Align spoken words sequentially against the reference words
  const refTokens = referenceText.trim().split(/\s+/).filter(Boolean);
  const usedIndices = new Set<number>();
  const alignedWords: WordAssessment[] = [];
  let cursor = 0;

  for (const refWord of refTokens) {
    const refKey = cleanToken(refWord);
    let matchedIdx = -1;

    // Look ahead up to 4 spoken words for a token match
    for (
      let i = cursor;
      i < Math.min(spokenQueue.length, cursor + 5);
      i++
    ) {
      if (!usedIndices.has(i) && cleanToken(spokenQueue[i].word) === refKey) {
        matchedIdx = i;
        break;
      }
    }

    if (matchedIdx !== -1) {
      usedIndices.add(matchedIdx);
      alignedWords.push(spokenQueue[matchedIdx]);
      cursor = matchedIdx + 1;
    } else if (cursor < spokenQueue.length && !usedIndices.has(cursor)) {
      // Fallback: consume next spoken attempt if learner mispronounced it
      usedIndices.add(cursor);
      alignedWords.push({
        word: refWord,
        accuracyScore: spokenQueue[cursor].accuracyScore,
        errorType: spokenQueue[cursor].errorType,
      });
      cursor++;
    } else {
      alignedWords.push({
        word: refWord,
        accuracyScore: 0,
        errorType: "Omission",
      });
    }
  }

  const nonOmitted = alignedWords.filter((w) => w.errorType !== "Omission");
  const avgAccuracy =
    nonOmitted.length > 0
      ? Math.round(
          nonOmitted.reduce((sum, w) => sum + w.accuracyScore, 0) /
            nonOmitted.length,
        )
      : 0;
  const completeness =
    refTokens.length > 0
      ? Math.round((nonOmitted.length / refTokens.length) * 100)
      : 0;
  const avgFluency = Math.round(
    segments.reduce((sum, s) => sum + s.fluencyScore, 0) / segments.length,
  );

  // Azure's weighted formula: 0.4 accuracy + 0.2 fluency + 0.4 completeness (approx)
  const overall = Math.round(
    avgAccuracy * 0.55 + avgFluency * 0.2 + completeness * 0.25,
  );

  return {
    pronunciationScore: Math.min(100, Math.max(0, overall)),
    accuracyScore: Math.min(100, Math.max(0, avgAccuracy)),
    fluencyScore: Math.min(100, Math.max(0, avgFluency)),
    completenessScore: Math.min(100, Math.max(0, completeness)),
    recognizedText: segments
      .map((s) => s.text.trim())
      .filter(Boolean)
      .join(" "),
    words: alignedWords,
  };
}

export const evaluatePronunciation = async (
  referenceText: string,
  targetLanguage: string,
  tokenData: string | { token: string; region?: string },
  onControllerReady?: (controller: AssessmentController) => void,
  onSpeechEnd?: () => void,
  onSessionStarted?: () => void,
): Promise<PronunciationScore> => {
  const token = typeof tokenData === "object" ? tokenData.token : tokenData;
  const speechRegion =
    (typeof tokenData === "object" && tokenData.region) ||
    process.env.NEXT_PUBLIC_AZURE_SPEECH_REGION ||
    "eastus";

  if (!token) {
    throw new Error("Azure Speech token is missing.");
  }

  const cleanRef = referenceText.trim();
  if (!cleanRef) {
    throw new Error("Reference text is missing.");
  }

  // Acquire a WebRTC-processed MediaStream (same clean voice isolation as LiveKit)
  let mediaStream: MediaStream | null = null;
  let audioConfig: sdk.AudioConfig;

  try {
    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      audioConfig = sdk.AudioConfig.fromStreamInput(mediaStream);
    } else {
      audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput();
    }
  } catch (micErr: any) {
    if (
      micErr?.name === "NotAllowedError" ||
      micErr?.name === "PermissionDeniedError"
    ) {
      throw new Error(
        "Microphone permission denied. Please allow mic access and try again.",
      );
    }
    audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput();
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let isStopping = false;
    let heardAnySpeech = false;
    const segments: SegmentCapture[] = [];

    let initialSilenceTimer: ReturnType<typeof setTimeout> | null = null;
    let postSpeechTimer: ReturnType<typeof setTimeout> | null = null;
    let maxDurationTimer: ReturnType<typeof setTimeout> | null = null;

    const refWords = cleanRef.split(/\s+/).filter(Boolean);
    const wordCount = refWords.length;
    const isShortCard = wordCount <= 5;

    // Generous pause tolerance so learners can sound out unfamiliar words
    const INITIAL_SILENCE_MS = 7000;
    const POST_SPEECH_SILENCE_MS = isShortCard ? 1300 : 2500;
    const MAX_RECORDING_MS = Math.min(45000, Math.max(12000, wordCount * 1500));

    let recognizer: sdk.SpeechRecognizer | null = null;

    const clearAllTimers = () => {
      if (initialSilenceTimer) {
        clearTimeout(initialSilenceTimer);
        initialSilenceTimer = null;
      }
      if (postSpeechTimer) {
        clearTimeout(postSpeechTimer);
        postSpeechTimer = null;
      }
      if (maxDurationTimer) {
        clearTimeout(maxDurationTimer);
        maxDurationTimer = null;
      }
    };

    const releaseResources = () => {
      clearAllTimers();
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {
            // ignore
          }
        });
        mediaStream = null;
      }
      if (recognizer) {
        const r = recognizer;
        recognizer = null;
        try {
          r.close();
        } catch {
          // ignore
        }
      }
    };

    const finishWithCurrentSegments = () => {
      if (settled) return;
      settled = true;
      releaseResources();

      if (segments.length > 0) {
        resolve(aggregateSegments(cleanRef, segments));
        return;
      }

      if (!heardAnySpeech) {
        reject(
          "No audio detected — check that your mic is unmuted and try again.",
        );
        return;
      }

      // Azure heard speech, but pronunciation was too far off to align cleanly
      const fallbackWords: WordAssessment[] = refWords.map((w) => ({
        word: w,
        accuracyScore: 25,
        errorType: "Mispronunciation",
      }));

      resolve({
        pronunciationScore: 25,
        accuracyScore: 25,
        fluencyScore: 30,
        completenessScore: 0,
        recognizedText: "",
        words: fallbackWords,
      });
    };

    const triggerStop = () => {
      if (settled || isStopping) return;
      isStopping = true;
      clearAllTimers();
      onSpeechEnd?.();

      if (!recognizer) {
        finishWithCurrentSegments();
        return;
      }

      // Failsafe in case Azure's sessionStopped event hangs
      const safetyTimer = setTimeout(() => {
        finishWithCurrentSegments();
      }, 2200);

      recognizer.stopContinuousRecognitionAsync(
        () => {
          // Wait briefly for any in-flight `recognized` event to arrive, then resolve
          setTimeout(() => {
            clearTimeout(safetyTimer);
            finishWithCurrentSegments();
          }, 250);
        },
        () => {
          clearTimeout(safetyTimer);
          finishWithCurrentSegments();
        },
      );
    };

    const triggerCancel = () => {
      if (settled) return;
      settled = true;
      isStopping = true;
      const r = recognizer;
      if (r) {
        try {
          r.stopContinuousRecognitionAsync(
            () => releaseResources(),
            () => releaseResources(),
          );
        } catch {
          releaseResources();
        }
      } else {
        releaseResources();
      }
      reject("Assessment canceled");
    };

    try {
      const speechConfig = sdk.SpeechConfig.fromAuthorizationToken(
        token,
        speechRegion,
      );
      speechConfig.speechRecognitionLanguage = targetLanguage;

      // Let Azure wait 1.5s–2s of silence before splitting segments in continuous mode
      speechConfig.setProperty(
        sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs,
        isShortCard ? "1200" : "2000",
      );
      speechConfig.setProperty(
        sdk.PropertyId.SpeechServiceConnection_InitialSilenceTimeoutMs,
        String(INITIAL_SILENCE_MS),
      );

      // Only enableMiscue on 4+ word sentences so short flashcards grade closeness kindly
      const enableMiscue = wordCount >= 4;

      const pronunciationAssessmentConfig =
        new sdk.PronunciationAssessmentConfig(
          cleanRef,
          sdk.PronunciationAssessmentGradingSystem.HundredMark,
          sdk.PronunciationAssessmentGranularity.Word,
          enableMiscue,
        );

      recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);
      pronunciationAssessmentConfig.applyTo(recognizer);

      // Bias acoustic model toward the target vocabulary
      const phraseList = sdk.PhraseListGrammar.fromRecognizer(recognizer);
      if (wordCount <= 8) {
        phraseList.addPhrase(cleanRef);
      } else {
        // For multi-sentence Book pages, add individual sentences so alignment stays sharp
        cleanRef
          .split(/(?<=[.!?])\s+/)
          .filter(Boolean)
          .forEach((sentence) => phraseList.addPhrase(sentence.trim()));
      }

      const schedulePostSpeechStop = (delayMs = POST_SPEECH_SILENCE_MS) => {
        if (postSpeechTimer) clearTimeout(postSpeechTimer);
        postSpeechTimer = setTimeout(() => {
          triggerStop();
        }, delayMs);
      };

      recognizer.sessionStarted = () => {
        if (settled) return;
        onSessionStarted?.();

        initialSilenceTimer = setTimeout(() => {
          if (!heardAnySpeech && segments.length === 0) {
            triggerStop();
          }
        }, INITIAL_SILENCE_MS);

        maxDurationTimer = setTimeout(() => {
          triggerStop();
        }, MAX_RECORDING_MS);
      };

      recognizer.speechStartDetected = () => {
        heardAnySpeech = true;
        if (initialSilenceTimer) {
          clearTimeout(initialSilenceTimer);
          initialSilenceTimer = null;
        }
        if (postSpeechTimer) {
          clearTimeout(postSpeechTimer);
          postSpeechTimer = null;
        }
      };

      recognizer.recognizing = () => {
        heardAnySpeech = true;
        if (initialSilenceTimer) {
          clearTimeout(initialSilenceTimer);
          initialSilenceTimer = null;
        }
        if (postSpeechTimer) {
          clearTimeout(postSpeechTimer);
          postSpeechTimer = null;
        }
      };

      recognizer.recognized = (_sender, event) => {
        if (settled) return;

        if (event.result.reason === sdk.ResultReason.RecognizedSpeech) {
          heardAnySpeech = true;
          const pronRes = sdk.PronunciationAssessmentResult.fromResult(
            event.result,
          );
          const rawWords = (pronRes as any).detailResult?.Words || [];
          const words: WordAssessment[] = rawWords.map((w: any) => ({
            word: w.Word,
            accuracyScore: w.PronunciationAssessment?.AccuracyScore ?? 0,
            errorType: w.PronunciationAssessment?.ErrorType ?? "None",
          }));

          segments.push({
            text: event.result.text || "",
            pronunciationScore: pronRes.pronunciationScore ?? 0,
            accuracyScore: pronRes.accuracyScore ?? 0,
            fluencyScore: pronRes.fluencyScore ?? 0,
            completenessScore: pronRes.completenessScore ?? 0,
            words,
          });

          // Count how many non-omitted words we've captured across all segments so far
          const totalSpoken = segments.reduce(
            (acc, seg) =>
              acc +
              seg.words.filter(
                (w) => w.errorType !== "Omission" && w.errorType !== "Insertion",
              ).length,
            0,
          );

          // If they already finished the full reference phrase, wrap up quickly!
          if (totalSpoken >= wordCount) {
            schedulePostSpeechStop(350);
          } else {
            schedulePostSpeechStop(POST_SPEECH_SILENCE_MS);
          }
        } else if (event.result.reason === sdk.ResultReason.NoMatch) {
          if (heardAnySpeech) {
            schedulePostSpeechStop(1000);
          }
        }
      };

      recognizer.canceled = (_sender, event) => {
        if (settled) return;
        if (event.reason === sdk.CancellationReason.Error) {
          settled = true;
          releaseResources();
          reject(
            `Azure Error: ${event.errorDetails || event.errorCode || "Connection canceled"}`,
          );
        } else {
          finishWithCurrentSegments();
        }
      };

      recognizer.sessionStopped = () => {
        if (isStopping) {
          finishWithCurrentSegments();
        }
      };

      onControllerReady?.({
        stop: triggerStop,
        cancel: triggerCancel,
      });

      recognizer.startContinuousRecognitionAsync(
        () => {
          // Continuous recognition running
        },
        (err) => {
          if (settled) return;
          settled = true;
          releaseResources();
          reject(`Azure Start Error: ${err}`);
        },
      );
    } catch (e: any) {
      if (!settled) {
        settled = true;
        releaseResources();
        reject(`Setup Error: ${e?.message || e}`);
      }
    }
  });
};