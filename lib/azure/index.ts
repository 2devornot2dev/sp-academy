// lib/azure/index.ts
import * as sdk from "microsoft-cognitiveservices-speech-sdk";

export interface WordAssessment {
  word: string;
  accuracyScore: number;
  errorType: "None" | "Mispronunciation" | "Omission" | "Insertion" | string;
  weakPhoneme?: string;
}

export interface PronunciationScore {
  pronunciationScore: number;
  accuracyScore: number;
  fluencyScore: number;
  completenessScore: number;
  recognizedText: string;
  words: WordAssessment[];
  /** Blob URL of the learner's own mic recording for side-by-side playback */
  recordedAudioUrl?: string;
  /** True when Azure heard noise/speech it couldn't align to the target */
  unintelligible?: boolean;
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

const LOCALE_FALLBACKS: Record<string, string> = {
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
  it: "it-IT",
  pt: "pt-BR",
  en: "en-US",
  ja: "ja-JP",
  ko: "ko-KR",
  zh: "zh-CN",
};

function toAzureLocale(lang: string): string {
  const clean = (lang || "fr-FR").trim();
  if (clean.includes("-")) return clean;
  return LOCALE_FALLBACKS[clean.toLowerCase()] || "fr-FR";
}

const cleanToken = (w: string) =>
  w
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "")
    .trim();

function extractWeakestPhoneme(rawWord: any): string | undefined {
  const phonemes = rawWord?.Phonemes;
  if (!Array.isArray(phonemes) || phonemes.length === 0) return undefined;
  let weakest: { p: string; score: number } | null = null;
  for (const ph of phonemes) {
    const score = ph?.PronunciationAssessment?.AccuracyScore;
    const label = ph?.Phoneme;
    if (typeof score === "number" && label && score < 65) {
      if (!weakest || score < weakest.score) {
        weakest = { p: label, score };
      }
    }
  }
  return weakest?.p;
}

function aggregateSegments(
  referenceText: string,
  segments: SegmentCapture[],
  recordedAudioUrl?: string,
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
      recordedAudioUrl,
    };
  }

  const spokenQueue: WordAssessment[] = [];
  for (const seg of segments) {
    for (const w of seg.words) {
      if (w.errorType !== "Omission" && w.errorType !== "Insertion") {
        spokenQueue.push(w);
      }
    }
  }

  const refTokens = referenceText.trim().split(/\s+/).filter(Boolean);
  const usedIndices = new Set<number>();
  const alignedWords: WordAssessment[] = [];
  let cursor = 0;

  for (const refWord of refTokens) {
    const refKey = cleanToken(refWord);
    let matchedIdx = -1;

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
      usedIndices.add(cursor);
      alignedWords.push({
        word: refWord,
        accuracyScore: spokenQueue[cursor].accuracyScore,
        errorType: spokenQueue[cursor].errorType,
        weakPhoneme: spokenQueue[cursor].weakPhoneme,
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
    recordedAudioUrl,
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

  if (!token) throw new Error("Azure Speech token is missing.");
  const cleanRef = referenceText.trim();
  if (!cleanRef) throw new Error("Reference text is missing.");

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

  // Parallel local recording so the learner can replay their own voice
  let recorder: MediaRecorder | null = null;
  const audioChunks: Blob[] = [];
  if (mediaStream && typeof MediaRecorder !== "undefined") {
    try {
      recorder = new MediaRecorder(mediaStream);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };
      recorder.start();
    } catch {
      recorder = null;
    }
  }

  const finalizeRecordedAudio = (): Promise<string | undefined> =>
    new Promise((res) => {
      if (!recorder || recorder.state === "inactive") {
        if (audioChunks.length > 0) {
          res(
            URL.createObjectURL(
              new Blob(audioChunks, {
                type: recorder?.mimeType || "audio/webm",
              }),
            ),
          );
        } else {
          res(undefined);
        }
        return;
      }

      const timeout = setTimeout(() => {
        if (audioChunks.length > 0) {
          res(
            URL.createObjectURL(
              new Blob(audioChunks, {
                type: recorder?.mimeType || "audio/webm",
              }),
            ),
          );
        } else {
          res(undefined);
        }
      }, 250);

      recorder.onstop = () => {
        clearTimeout(timeout);
        if (audioChunks.length > 0) {
          res(
            URL.createObjectURL(
              new Blob(audioChunks, {
                type: recorder?.mimeType || "audio/webm",
              }),
            ),
          );
        } else {
          res(undefined);
        }
      };

      try {
        recorder.stop();
      } catch {
        clearTimeout(timeout);
        res(undefined);
      }
    });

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

    const INITIAL_SILENCE_MS = 7000;
    const POST_SPEECH_SILENCE_MS = isShortCard ? 1200 : 2300;
    const MAX_RECORDING_MS = Math.min(45000, Math.max(12000, wordCount * 1500));

    let recognizer: sdk.SpeechRecognizer | null = null;

    const clearAllTimers = () => {
      if (initialSilenceTimer) clearTimeout(initialSilenceTimer);
      if (postSpeechTimer) clearTimeout(postSpeechTimer);
      if (maxDurationTimer) clearTimeout(maxDurationTimer);
      initialSilenceTimer = null;
      postSpeechTimer = null;
      maxDurationTimer = null;
    };

    const releaseResources = () => {
      clearAllTimers();
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {}
      }
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {}
        });
        mediaStream = null;
      }
      if (recognizer) {
        const r = recognizer;
        recognizer = null;
        try {
          r.close();
        } catch {}
      }
    };

    const finishWithCurrentSegments = async () => {
      if (settled) return;
      settled = true;

      const recordedAudioUrl = await finalizeRecordedAudio();
      releaseResources();

      if (segments.length > 0) {
        resolve(aggregateSegments(cleanRef, segments, recordedAudioUrl));
        return;
      }

      if (!heardAnySpeech) {
        if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
        reject(
          "No audio detected — check that your mic is unmuted and try again.",
        );
        return;
      }

      // Honest unintelligible result instead of a fake 25% score
      resolve({
        pronunciationScore: 0,
        accuracyScore: 0,
        fluencyScore: 0,
        completenessScore: 0,
        recognizedText: "",
        words: refWords.map((w) => ({
          word: w,
          accuracyScore: 0,
          errorType: "Mispronunciation",
        })),
        recordedAudioUrl,
        unintelligible: true,
      });
    };

    const triggerStop = () => {
      if (settled || isStopping) return;
      isStopping = true;
      clearAllTimers();
      onSpeechEnd?.();

      if (!recognizer) {
        void finishWithCurrentSegments();
        return;
      }

      const safetyTimer = setTimeout(() => {
        void finishWithCurrentSegments();
      }, 2200);

      recognizer.stopContinuousRecognitionAsync(
        () => {
          setTimeout(() => {
            clearTimeout(safetyTimer);
            void finishWithCurrentSegments();
          }, 250);
        },
        () => {
          clearTimeout(safetyTimer);
          void finishWithCurrentSegments();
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
      speechConfig.speechRecognitionLanguage = toAzureLocale(targetLanguage);

      speechConfig.setProperty(
        sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs,
        isShortCard ? "1100" : "2000",
      );
      speechConfig.setProperty(
        sdk.PropertyId.SpeechServiceConnection_InitialSilenceTimeoutMs,
        String(INITIAL_SILENCE_MS),
      );

      // Enable miscue on 2+ words so omissions & wrong verbs are caught honestly
      const enableMiscue = wordCount >= 2;

      const pronunciationAssessmentConfig =
        new sdk.PronunciationAssessmentConfig(
          cleanRef,
          sdk.PronunciationAssessmentGradingSystem.HundredMark,
          sdk.PronunciationAssessmentGranularity.Phoneme,
          enableMiscue,
        );
      pronunciationAssessmentConfig.phonemeAlphabet = "IPA";

      recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);
      pronunciationAssessmentConfig.applyTo(recognizer);

      // Only use phrase bias on long multi-sentence passages (never short drills where it fakes accuracy)
      if (wordCount > 8) {
        const phraseList = sdk.PhraseListGrammar.fromRecognizer(recognizer);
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
          if (!heardAnySpeech && segments.length === 0) triggerStop();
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
            weakPhoneme: extractWeakestPhoneme(w),
          }));

          segments.push({
            text: event.result.text || "",
            pronunciationScore: pronRes.pronunciationScore ?? 0,
            accuracyScore: pronRes.accuracyScore ?? 0,
            fluencyScore: pronRes.fluencyScore ?? 0,
            completenessScore: pronRes.completenessScore ?? 0,
            words,
          });

          const totalSpoken = segments.reduce(
            (acc, seg) =>
              acc +
              seg.words.filter(
                (w) => w.errorType !== "Omission" && w.errorType !== "Insertion",
              ).length,
            0,
          );

          if (totalSpoken >= wordCount) {
            schedulePostSpeechStop(350);
          } else {
            schedulePostSpeechStop(POST_SPEECH_SILENCE_MS);
          }
        } else if (event.result.reason === sdk.ResultReason.NoMatch) {
          if (heardAnySpeech) schedulePostSpeechStop(1000);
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
          void finishWithCurrentSegments();
        }
      };

      recognizer.sessionStopped = () => {
        if (isStopping) void finishWithCurrentSegments();
      };

      onControllerReady?.({ stop: triggerStop, cancel: triggerCancel });

      recognizer.startContinuousRecognitionAsync(
        () => {},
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