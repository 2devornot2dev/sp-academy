// components/spoon-books/book-wrapper.tsx
"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Lock,
  Volume2,
  VolumeX,
  Sparkles,
  Play,
  Square,
  Mic,
  CheckCircle2,
  HelpCircle,
  X,
  Gauge,
  BookOpenCheck,
  Headphones,
  Music,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
} from "lucide-react";
import { useSprite } from "@/context/sprite-context";
import { usePronunciation } from "@/context/pronunciation-context";
import { playSfx, preloadSfx } from "@/lib/sfx";
import type {
  LocalizedPage,
  CheckpointOption,
  PageDefinition,
  BookSentence,
  SentenceSfxCue,
} from "@/lib/schema/book-schema";
import { SfxPillBar } from "./sfx-pill";
import { BookCheckpointDrawer } from "./book-checkpoint-drawer";
import { BookCoverStage, BookOutroStage } from "./book-cover-and-outro";
import { BookSentenceLine } from "./book-sentence-line";
import {
  SPEED_OPTIONS,
  CAMERA_MOTIONS,
  cleanTokenKey,
  parseAzurePronunciation,
  resolveCheckpointTargetPhrase,
  useIsMobileLandscape,
  type ReadingMode,
  type PagePronResult,
  type BookWrapperProps,
} from "./book-types";

export type {
  ReadingMode,
  WordPronResult,
  PagePronResult,
  BookWrapperProps,
} from "./book-types";

export interface RelatedBookItem {
  id: string;
  slug: string;
  title: string;
  synopsis: string;
  characterName: string;
  characterAvatarUrl: string;
  coverImageUrl: string;
  episodeNumber: number | null;
  levelBand: string;
  genre: string;
  totalPages: number;
  isCompleted: boolean;
  isSameSeries: boolean;
  isNextEpisode: boolean;
}

const IMMERSIVE_STORAGE_KEY = "spoon_books_immersive";

export function BookWrapper({
  book,
  relatedBooks = [],
  userPlan = "founder",
  initialPage = 0,
  initialCompletedCheckpoints = [],
  initialPronunciationScores = {},
  onBackToLibrary,
  onSelectBook,
  onSaveProgress,
}: BookWrapperProps & {
  relatedBooks?: RelatedBookItem[];
  onSelectBook?: (slug: string) => void;
}) {
  const { profile } = useSprite();
  const {
    status: pronStatus,
    isRecording,
    assessSpeech,
    stopRecording,
    cancelAssessment,
  } = usePronunciation();

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const railScrollRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const sfxAudioRef = useRef<HTMLAudioElement | null>(null);
  const [activeSfxSentenceIdx, setActiveSfxSentenceIdx] = useState<
    number | null
  >(null);
  const [sfxUrlOverrides, setSfxUrlOverrides] = useState<
    Record<string, string>
  >({});
  const rafRef = useRef<number | null>(null);
  const sequenceCancelledRef = useRef<boolean>(false);
  const navigatingKeepImmersiveRef = useRef<boolean>(false);

  // =========================================================================
  // IMMERSIVE FULLSCREEN (STRICTLY LANDSCAPE-ONLY) & PERSISTENT MEMORY STATE
  // =========================================================================
  const isMobileLandscape = useIsMobileLandscape();
  const [isLandscape, setIsLandscape] = useState<boolean>(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [manualCinemaMode, setManualCinemaMode] = useState<boolean>(false);
  const [showHudInCinema, setShowHudInCinema] = useState(true);
  const [showVocabPopover, setShowVocabPopover] = useState(false);

  useEffect(() => {
    const checkLandscape = () => {
      const landscapeNow = window.innerWidth > window.innerHeight;
      setIsLandscape(landscapeNow);
    };

    const syncFs = () => {
      const fsActive = Boolean(
        document.fullscreenElement ||
          (document as any).webkitFullscreenElement,
      );
      setIsNativeFullscreen(fsActive);
      if (fsActive) {
        setManualCinemaMode(true);
      } else if (!navigatingKeepImmersiveRef.current) {
        try {
          if (window.localStorage.getItem(IMMERSIVE_STORAGE_KEY) !== "1") {
            setManualCinemaMode(false);
          }
        } catch {
          setManualCinemaMode(false);
        }
      }
    };

    checkLandscape();
    syncFs();
    try {
      if (window.localStorage.getItem(IMMERSIVE_STORAGE_KEY) === "1") {
        setManualCinemaMode(true);
      }
    } catch {}

    window.addEventListener("resize", checkLandscape);
    window.addEventListener("orientationchange", checkLandscape);
    document.addEventListener("fullscreenchange", syncFs);
    document.addEventListener("webkitfullscreenchange", syncFs);
    return () => {
      window.removeEventListener("resize", checkLandscape);
      window.removeEventListener("orientationchange", checkLandscape);
      document.removeEventListener("fullscreenchange", syncFs);
      document.removeEventListener("webkitfullscreenchange", syncFs);
    };
  }, []);

  // STRICT RULE: Immersive mode ONLY renders when the viewport is in LANDSCAPE. Never in portrait!
  const isImmersiveCinema =
    isLandscape && (isMobileLandscape || manualCinemaMode || isNativeFullscreen);

  useEffect(() => {
    if (!isImmersiveCinema) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isImmersiveCinema]);

  const requestTrueBrowserFullscreen = useCallback(async () => {
    try {
      const rootEl = document.documentElement as any;
      if (
        !document.fullscreenElement &&
        !(document as any).webkitFullscreenElement
      ) {
        if (rootEl.requestFullscreen) {
          await rootEl.requestFullscreen({ navigationUI: "hide" });
        } else if (rootEl.webkitRequestFullscreen) {
          await rootEl.webkitRequestFullscreen();
        }
      }
    } catch {
      // Fallback if browser blocks
    }
  }, []);

  const enterImmersiveMode = useCallback(async () => {
    if (!isLandscape) return;
    playSfx("tap");
    setManualCinemaMode(true);
    setShowHudInCinema(true);
    try {
      window.localStorage.setItem(IMMERSIVE_STORAGE_KEY, "1");
    } catch {}
    await requestTrueBrowserFullscreen();
  }, [isLandscape, requestTrueBrowserFullscreen]);

  const exitImmersiveMode = useCallback(async () => {
    playSfx("tap");
    setManualCinemaMode(false);
    try {
      window.localStorage.removeItem(IMMERSIVE_STORAGE_KEY);
    } catch {}
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if ((document as any).webkitFullscreenElement) {
        await (document as any).webkitExitFullscreen?.();
      }
    } catch {}
  }, []);

  const toggleCinemaFullscreen = useCallback(async () => {
    if (!isLandscape) return;
    if (!isNativeFullscreen) {
      await enterImmersiveMode();
    } else {
      await exitImmersiveMode();
    }
  }, [isLandscape, isNativeFullscreen, enterImmersiveMode, exitImmersiveMode]);

  // 1. LANGUAGE SELECTION
  const defaultLang = profile?.targetLanguage || "fr-FR";
  const availableLanguages = Object.keys(book.translations || {});
  const [selectedLang, setSelectedLang] = useState<string>(
    book.translations[defaultLang]
      ? defaultLang
      : availableLanguages[0] || "fr-FR",
  );

  const isMultiLangUnlocked =
    userPlan === "unlimited" || userPlan === "enterprise";

  // 2. ACTIVE LOCALIZED EDITION & PAGE COUNT
  const currentTranslation = useMemo(() => {
    return (
      book.translations[selectedLang] ||
      book.translations[defaultLang] ||
      book.translations[availableLanguages[0]]
    );
  }, [book.translations, selectedLang, defaultLang, availableLanguages]);

  const totalPages =
    currentTranslation?.pages?.length || book.pageImageS3Keys?.length || 5;
  const outroPage = totalPages + 1;

  // 3. MODE & PROGRESS STATE
  const [readingMode, setReadingMode] = useState<ReadingMode>("read");
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [completedCheckpoints, setCompletedCheckpoints] = useState<Set<number>>(
    new Set(initialCompletedCheckpoints),
  );
  const [pagePronScores, setPagePronScores] = useState<
    Record<string, PagePronResult>
  >(initialPronunciationScores);
  const [checkpointPronResult, setCheckpointPronResult] =
    useState<PagePronResult | null>(null);
  const [recordingTarget, setRecordingTarget] = useState<
    "page" | "checkpoint" | null
  >(null);

  const [isCheckpointDrawerOpen, setIsCheckpointDrawerOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<CheckpointOption | null>(
    null,
  );
  const [emojiBurstKey, setEmojiBurstKey] = useState<number>(0);
  const [wrongShakeKey, setWrongShakeKey] = useState<number>(0);

  // Audio + 60fps Word Tracking + Ambient Music State
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(0.85);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(
    null,
  );
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);
  const [isPlayingPage, setIsPlayingPage] = useState<boolean>(false);
  const [activeVocab, setActiveVocab] = useState<PageDefinition | null>(null);
  const [showTranslations, setShowTranslations] = useState<boolean>(true);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isMusicEnabled, setIsMusicEnabled] = useState(true);

  const pageScoreKey = `${selectedLang}:p${currentPage}`;
  const currentPagePron = pagePronScores[pageScoreKey] || null;
  const hasReadCurrentPageAloud = Boolean(currentPagePron);

  const isPlayDisabled =
    isRecording || (readingMode === "read" && !hasReadCurrentPageAloud);

  const activePageContent: LocalizedPage | undefined =
    currentPage >= 1 && currentPage <= totalPages
      ? currentTranslation?.pages?.[currentPage - 1]
      : undefined;

  const checkpointTargetPhrase = useMemo(
    () => resolveCheckpointTargetPhrase(activePageContent),
    [activePageContent],
  );

  const activePageImageUrl =
    book.mediaUrls?.pageImageUrls?.[currentPage - 1] ||
    book.mediaUrls?.coverImageUrl ||
    book.characterAvatarUrl;

  const ambientBackdropUrl =
    currentPage === 0
      ? book.mediaUrls?.coverImageUrl || book.characterAvatarUrl
      : activePageImageUrl;

  const isAudioActive = isPlayingPage || activeSentenceIdx !== null;
  const isSpeakingCheckpointOpen =
    isCheckpointDrawerOpen &&
    activePageContent?.checkpoint?.type === "speak_phrase";

  const cameraMotion =
    CAMERA_MOTIONS[(Math.max(1, currentPage) - 1) % CAMERA_MOTIONS.length];

  const AMBIENT_VOLUME = 0.56;
  const AMBIENT_VOLUME_DUCKED = 0.28;
  const SFX_VOLUME = 0.32;

  useEffect(() => {
    preloadSfx();

    const bg = new Audio("/sfx/book-ambient.mp3");
    bg.loop = true;
    bg.preload = "auto";
    bg.volume = AMBIENT_VOLUME;
    ambientAudioRef.current = bg;

    return () => {
      bg.pause();
      bg.src = "";
      ambientAudioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const bg = ambientAudioRef.current;
    if (!bg) return;

    const shouldPlay =
      isMusicEnabled &&
      !isAudioMuted &&
      currentPage >= 1 &&
      currentPage <= totalPages &&
      !isSpeakingCheckpointOpen &&
      !isRecording;

    if (!shouldPlay) {
      bg.pause();
      return;
    }

    bg.volume = isAudioActive ? AMBIENT_VOLUME_DUCKED : AMBIENT_VOLUME;
    if (bg.paused) {
      void bg.play().catch(() => {});
    }
  }, [
    isMusicEnabled,
    isAudioMuted,
    currentPage,
    totalPages,
    isAudioActive,
    isSpeakingCheckpointOpen,
    isRecording,
  ]);

  const latestPageContentRef = useRef(activePageContent);
  latestPageContentRef.current = activePageContent;

  const shuffledOptions = useMemo(() => {
    const opts = latestPageContentRef.current?.checkpoint?.options;
    if (!opts) return [];

    const shuffled = [...opts];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, selectedLang]);

  const stopAudio = useCallback(() => {
    sequenceCancelledRef.current = true;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlayingPage(false);
    setActiveSentenceIdx(null);
    setActiveWordIdx(null);
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  const resolveAudioUrl = useCallback(
    (s3Key?: string | null) => {
      if (!s3Key) return undefined;
      return (
        sfxUrlOverrides[s3Key] ||
        book.mediaUrls?.sentenceAudioUrls?.[s3Key] ||
        s3Key
      );
    },
    [book.mediaUrls?.sentenceAudioUrls, sfxUrlOverrides],
  );

  const playSentenceSfx = useCallback(
    (
      sfx?: SentenceSfxCue | null,
      idx?: number,
      overrideUrl?: string,
    ): Promise<void> => {
      return new Promise((resolve) => {
        if (!sfx?.audioS3Key || isAudioMuted) {
          resolve();
          return;
        }
        const url = overrideUrl || resolveAudioUrl(sfx.audioS3Key);
        if (!url || !url.startsWith("http")) {
          resolve();
          return;
        }

        if (sfxAudioRef.current) {
          sfxAudioRef.current.pause();
        }
        const sfxAudio = new Audio(url);
        sfxAudio.volume = SFX_VOLUME;
        sfxAudioRef.current = sfxAudio;

        if (typeof idx === "number") {
          setActiveSfxSentenceIdx(idx);
        }

        const done = () => {
          if (typeof idx === "number") {
            setActiveSfxSentenceIdx((cur) => (cur === idx ? null : cur));
          }
          resolve();
        };

        const safetyCap = setTimeout(done, 1600);
        sfxAudio.onended = () => {
          clearTimeout(safetyCap);
          done();
        };
        sfxAudio.onerror = () => {
          clearTimeout(safetyCap);
          done();
        };
        sfxAudio.play().catch(() => {
          clearTimeout(safetyCap);
          done();
        });
      });
    },
    [isAudioMuted, resolveAudioUrl],
  );

  const pageSfxCues = useMemo(() => {
    const list: Array<{ sentenceIdx: number; sfx: SentenceSfxCue }> = [];
    (activePageContent?.sentences || []).forEach((s, idx) => {
      if (s.sfx?.audioS3Key) {
        list.push({ sentenceIdx: idx, sfx: s.sfx });
      }
    });
    return list;
  }, [activePageContent?.sentences]);

  const playSentenceWithWordTracking = useCallback(
    (sentence: BookSentence, sentenceIdx?: number): Promise<void> => {
      return new Promise((resolve) => {
        if (!sentence.audioS3Key || isAudioMuted) {
          resolve();
          return;
        }
        const url = resolveAudioUrl(sentence.audioS3Key);
        if (!url || !url.startsWith("http")) {
          resolve();
          return;
        }

        if (audioRef.current) audioRef.current.pause();
        if (rafRef.current) cancelAnimationFrame(rafRef.current);

        const audio = new Audio(url);
        audio.playbackRate = playbackSpeed;
        if ("preservesPitch" in audio) {
          audio.preservesPitch = true;
        }
        audioRef.current = audio;

        const words = sentence.textTarget.trim().split(/\s+/);
        const timestamps = sentence.wordTimestamps || [];
        const resolvedSentIdx = sentenceIdx ?? sentence.sentenceIndex ?? 0;

        const sfxCue = sentence.sfx?.audioS3Key ? sentence.sfx : null;
        const targetAnchorIdx =
          sfxCue?.trigger === "after_word" &&
          typeof sfxCue.anchorWordIndex === "number" &&
          sfxCue.anchorWordIndex >= 0
            ? Math.min(sfxCue.anchorWordIndex, words.length - 1)
            : -1;
        let sfxFired = false;

        const updateWordHighlight = () => {
          if (!audioRef.current || audioRef.current.paused) return;
          const currentMs = audioRef.current.currentTime * 1000;
          let nextWordIdx: number | null = null;

          if (timestamps.length > 0) {
            let matchedIdx = -1;
            for (let i = 0; i < timestamps.length; i++) {
              const ts = timestamps[i];
              if (currentMs >= ts.startMs - 60 && currentMs <= ts.endMs + 120) {
                matchedIdx = i;
                break;
              }
              if (currentMs >= ts.startMs) {
                matchedIdx = i;
              }
            }
            if (matchedIdx !== -1) {
              nextWordIdx = Math.min(matchedIdx, words.length - 1);
            }
          } else if (audioRef.current.duration > 0) {
            const progress =
              audioRef.current.currentTime / audioRef.current.duration;
            nextWordIdx = Math.min(
              words.length - 1,
              Math.floor(progress * words.length),
            );
          }

          if (nextWordIdx !== null) {
            setActiveWordIdx(nextWordIdx);

            if (sfxCue && !sfxFired && targetAnchorIdx >= 0) {
              const anchorTs = timestamps[targetAnchorIdx];
              const reachedAnchor = anchorTs
                ? currentMs >= anchorTs.endMs - 60
                : nextWordIdx >= targetAnchorIdx;

              if (reachedAnchor) {
                sfxFired = true;
                void playSentenceSfx(sfxCue, resolvedSentIdx);
              }
            }
          }

          rafRef.current = requestAnimationFrame(updateWordHighlight);
        };

        audio.onplay = () => {
          setActiveWordIdx(0);
          rafRef.current = requestAnimationFrame(updateWordHighlight);
        };

        const cleanupOnError = () => {
          if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          setActiveWordIdx(null);
          resolve();
        };

        audio.onended = async () => {
          if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          setActiveWordIdx(null);

          if (sfxCue && !sfxFired && !sequenceCancelledRef.current) {
            sfxFired = true;
            await playSentenceSfx(sfxCue, resolvedSentIdx);
          }
          resolve();
        };

        audio.onerror = cleanupOnError;
        audio.play().catch(cleanupOnError);
      });
    },
    [isAudioMuted, playbackSpeed, resolveAudioUrl, playSentenceSfx],
  );

  const playVocabAudio = useCallback(
    (s3Key?: string | null) => {
      if (!s3Key || isAudioMuted) return;
      const url = resolveAudioUrl(s3Key);
      if (!url || !url.startsWith("http")) return;
      if (audioRef.current) audioRef.current.pause();
      const audio = new Audio(url);
      audio.playbackRate = playbackSpeed;
      audioRef.current = audio;
      void audio.play().catch(() => {});
    },
    [isAudioMuted, playbackSpeed, resolveAudioUrl],
  );

  const runPageNarration = useCallback(
    async (sentences: BookSentence[]) => {
      if (!sentences.length) return;
      sequenceCancelledRef.current = false;
      setIsPlayingPage(true);

      for (let i = 0; i < sentences.length; i++) {
        if (sequenceCancelledRef.current) break;
        setActiveSentenceIdx(i);
        await playSentenceWithWordTracking(sentences[i], i);

        if (!sequenceCancelledRef.current && i < sentences.length - 1) {
          await new Promise((r) => setTimeout(r, 380));
        }
      }

      if (!sequenceCancelledRef.current) {
        setIsPlayingPage(false);
        setActiveSentenceIdx(null);
        setActiveWordIdx(null);
      }
    },
    [playSentenceWithWordTracking],
  );

  const handlePlayAllSentences = useCallback(async () => {
    if (isPlayDisabled || !activePageContent?.sentences?.length) return;
    if (isPlayingPage) {
      stopAudio();
      return;
    }
    await runPageNarration(activePageContent.sentences);
  }, [
    isPlayDisabled,
    activePageContent,
    isPlayingPage,
    runPageNarration,
    stopAudio,
  ]);

  const syncProgress = useCallback(
    (
      page: number,
      checkpoints: Set<number>,
      scores: Record<string, PagePronResult> = pagePronScores,
    ) => {
      if (!onSaveProgress) return;
      void onSaveProgress({
        bookId: book.id,
        targetLanguage: selectedLang,
        currentPage: page,
        completedCheckpoints: Array.from(checkpoints),
        isFinished: page === outroPage,
        pronunciationScores: scores,
      });
    },
    [book.id, selectedLang, onSaveProgress, outroPage, pagePronScores],
  );

  const handleReadPageAloud = useCallback(async () => {
    if (!activePageContent?.sentences?.length) return;
    stopAudio();

    if (isRecording && recordingTarget === "page") {
      stopRecording();
      setRecordingTarget(null);
      return;
    }

    const referenceText = activePageContent.sentences
      .map((s) => s.textTarget.trim())
      .join(" ");

    setRecordingTarget("page");
    const rawResult = await assessSpeech(referenceText, selectedLang);
    setRecordingTarget(null);

    const parsed = parseAzurePronunciation(rawResult) ?? {
      overallScore: 100,
      wordScores: {},
    };

    playSfx("correct");
    const nextScores = { ...pagePronScores, [pageScoreKey]: parsed };
    setPagePronScores(nextScores);

    const nextSet = new Set(completedCheckpoints);
    nextSet.add(currentPage);
    setCompletedCheckpoints(nextSet);
    syncProgress(currentPage, nextSet, nextScores);
  }, [
    activePageContent,
    stopAudio,
    isRecording,
    recordingTarget,
    stopRecording,
    assessSpeech,
    selectedLang,
    pagePronScores,
    pageScoreKey,
    completedCheckpoints,
    currentPage,
    syncProgress,
  ]);

  const handleCheckpointSpeak = useCallback(async () => {
    if (!checkpointTargetPhrase) {
      const nextSet = new Set(completedCheckpoints);
      nextSet.add(currentPage);
      setCompletedCheckpoints(nextSet);
      syncProgress(currentPage, nextSet);
      return;
    }
    stopAudio();

    if (isRecording && recordingTarget === "checkpoint") {
      stopRecording();
      setRecordingTarget(null);
      return;
    }

    setRecordingTarget("checkpoint");
    const rawResult = await assessSpeech(checkpointTargetPhrase, selectedLang);
    setRecordingTarget(null);

    const parsed = parseAzurePronunciation(rawResult) ?? {
      overallScore: 100,
      wordScores: {},
    };

    setCheckpointPronResult(parsed);
    playSfx("correct");
    setEmojiBurstKey((prev) => prev + 1);

    const nextSet = new Set(completedCheckpoints);
    nextSet.add(currentPage);
    setCompletedCheckpoints(nextSet);
    syncProgress(currentPage, nextSet);
  }, [
    checkpointTargetPhrase,
    stopAudio,
    isRecording,
    recordingTarget,
    stopRecording,
    assessSpeech,
    selectedLang,
    completedCheckpoints,
    currentPage,
    syncProgress,
  ]);

  const runPageNarrationRef = useRef(runPageNarration);
  runPageNarrationRef.current = runPageNarration;

  const stopAudioRef = useRef(stopAudio);
  stopAudioRef.current = stopAudio;

  const cancelAssessmentRef = useRef(cancelAssessment);
  cancelAssessmentRef.current = cancelAssessment;

  const lastPageTriggerKeyRef = useRef<string>("");

  useEffect(() => {
    const pageKey = `${selectedLang}:${currentPage}:${readingMode}`;
    if (lastPageTriggerKeyRef.current === pageKey) {
      return;
    }
    lastPageTriggerKeyRef.current = pageKey;

    stopAudioRef.current();
    cancelAssessmentRef.current();
    setRecordingTarget(null);
    setCheckpointPronResult(null);
    setActiveVocab(null);
    setShowVocabPopover(false);
    setSelectedOption(null);
    setEmojiBurstKey(0);

    const sentences = latestPageContentRef.current?.sentences;
    if (
      readingMode === "listen" &&
      !isAudioMuted &&
      currentPage >= 1 &&
      currentPage <= totalPages &&
      sentences?.length
    ) {
      const timer = setTimeout(() => {
        void runPageNarrationRef.current(sentences);
      }, 480);
      return () => clearTimeout(timer);
    }
  }, [currentPage, selectedLang, readingMode, isAudioMuted, totalPages]);

  const openCheckpointDrawer = useCallback(() => {
    playSfx("tap");
    stopAudio();
    setIsCheckpointDrawerOpen(true);
  }, [stopAudio]);

  const handleTapSentence = useCallback(
    async (index: number, sentence: BookSentence) => {
      if (isPlayDisabled) return;
      stopAudio();
      sequenceCancelledRef.current = false;
      setActiveSentenceIdx(index);
      await playSentenceWithWordTracking(sentence, index);
      if (!sequenceCancelledRef.current) {
        setActiveSentenceIdx(null);
        setActiveWordIdx(null);
      }
    },
    [isPlayDisabled, playSentenceWithWordTracking, stopAudio],
  );

  const handleTapVocab = useCallback(
    (defn: PageDefinition) => {
      playSfx("tap");
      stopAudio();
      setActiveVocab(defn);
      playVocabAudio(defn.audioS3Key || defn.audioUrl);
    },
    [playVocabAudio, stopAudio],
  );

  const handleNextPage = () => {
    if (currentPage >= outroPage) return;

    if (isImmersiveCinema && !isNativeFullscreen) {
      void requestTrueBrowserFullscreen();
    }

    const nextPage = currentPage + 1;
    playSfx(nextPage === outroPage ? "victory" : "tap");

    if (isMusicEnabled && !isAudioMuted && ambientAudioRef.current?.paused) {
      ambientAudioRef.current.volume = AMBIENT_VOLUME;
      void ambientAudioRef.current.play().catch(() => {});
    }

    setCurrentPage(nextPage);
    setIsCheckpointDrawerOpen(false);
    setSelectedOption(null);
    setEmojiBurstKey(0);
    syncProgress(nextPage, completedCheckpoints);
  };

  const handlePrevPage = () => {
    if (currentPage <= 0) return;
    playSfx("tap");
    const prevPage = currentPage - 1;
    setCurrentPage(prevPage);
    setIsCheckpointDrawerOpen(false);
    setSelectedOption(null);
    setEmojiBurstKey(0);
    syncProgress(prevPage, completedCheckpoints);
  };

  const handleCompleteCurrentCheckpoint = () => {
    if (currentPage < 1 || currentPage > totalPages) return;
    const nextSet = new Set(completedCheckpoints);
    nextSet.add(currentPage);
    setCompletedCheckpoints(nextSet);
    syncProgress(currentPage, nextSet);
  };

  const handleExitBook = () => {
    ambientAudioRef.current?.pause();
    if (isImmersiveCinema) {
      navigatingKeepImmersiveRef.current = true;
      try {
        window.localStorage.setItem(IMMERSIVE_STORAGE_KEY, "1");
      } catch {}
    }
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    onBackToLibrary();
  };

  const handleJumpToBookInImmersive = (slug: string) => {
    playSfx("tap");
    ambientAudioRef.current?.pause();
    navigatingKeepImmersiveRef.current = true;
    try {
      window.localStorage.setItem(IMMERSIVE_STORAGE_KEY, "1");
    } catch {}
    void requestTrueBrowserFullscreen();
    if (onSelectBook) {
      onSelectBook(slug);
    } else {
      window.location.href = `/books/${slug}`;
    }
  };

  const scrollRail = (dir: "left" | "right") => {
    if (!railScrollRef.current) return;
    railScrollRef.current.scrollBy({
      left: dir === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  const isCurrentPageSolved = completedCheckpoints.has(currentPage);
  const isCurrentPageGated =
    currentPage >= 1 &&
    currentPage <= totalPages &&
    (readingMode === "read" ? !hasReadCurrentPageAloud : !isCurrentPageSolved);

  const pageVocabSet = useMemo(() => {
    const map = new Map<string, PageDefinition>();
    for (const d of activePageContent?.definitions || []) {
      map.set(d.word.toLowerCase().replace(/[.,!?'"«»]/g, ""), d);
    }
    return map;
  }, [activePageContent?.definitions]);

  const getWordPronClass = (wordToken: string, flatWordIdx: number) => {
    if (!currentPagePron) return null;
    const key = cleanTokenKey(wordToken);
    const entry =
      currentPagePron.wordScores[`idx:${flatWordIdx}`] ||
      currentPagePron.wordScores[key];
    if (!entry) return null;

    if (entry.accuracy >= 80 && entry.errorType !== "Omission") {
      return "bg-emerald-500/35 text-emerald-200 ring-1 ring-emerald-400/70";
    }
    if (entry.accuracy >= 60 && entry.errorType !== "Omission") {
      return "bg-amber-400/35 text-amber-100 ring-1 ring-amber-300/80";
    }
    return "bg-rose-500/40 text-rose-100 underline decoration-rose-400 decoration-wavy underline-offset-4 ring-1 ring-rose-400/80";
  };

  const upNextBook = relatedBooks[0] || null;

  // =========================================================================
  // IMMERSIVE FULL-VIEWPORT CINEMA RENDERER (STRICTLY LANDSCAPE ONLY)
  // =========================================================================
  if (isImmersiveCinema) {
    return (
      <div
        ref={wrapperRef}
        className="fixed inset-0 z-[60] flex h-dvh w-dvw flex-col overflow-hidden bg-slate-950 text-white select-none"
      >
        <AnimatePresence mode="wait">
          {currentPage === 0 ? (
            <BookCoverStage
              isCinema
              isMobileLandscape={isMobileLandscape}
              title={currentTranslation?.title}
              synopsis={currentTranslation?.synopsis}
              levelBand={book.levelBand}
              genre={book.genre}
              characterName={book.characterName}
              characterAvatarUrl={book.characterAvatarUrl}
              coverImageUrl={book.mediaUrls?.coverImageUrl}
              introVideoUrl={book.mediaUrls?.introVideoUrl}
              readingMode={readingMode}
              setReadingMode={setReadingMode}
              onStartBook={handleNextPage}
              onExitBook={handleExitBook}
              onToggleCinemaFullscreen={toggleCinemaFullscreen}
            />
          ) : currentPage >= 1 && currentPage <= totalPages ? (
            <motion.div
              key={`cinema-page-${currentPage}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="relative h-full w-full overflow-hidden"
            >
              <div
                onClick={() => setShowHudInCinema((prev) => !prev)}
                className="absolute inset-0 cursor-pointer"
              >
                <motion.img
                  key={`cinema-art-${currentPage}-${activePageImageUrl}`}
                  src={activePageImageUrl}
                  alt={`Page ${currentPage}`}
                  animate={cameraMotion}
                  transition={{
                    duration: 16,
                    repeat: Infinity,
                    repeatType: "reverse",
                    ease: "easeInOut",
                  }}
                  className="h-full w-full object-cover will-change-transform"
                />

                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/70 via-black/25 to-transparent transition-opacity duration-300 ${
                    showHudInCinema ? "opacity-100" : "opacity-0"
                  }`}
                />
                {/* Lower, cleaner bottom gradient so artwork isn't covered */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent" />
              </div>

              {/* FLOATING TOP CINEMA HUD */}
              <div
                className={`absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-2 transition-all duration-250 sm:px-5 sm:py-2.5 ${
                  showHudInCinema
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none -translate-y-full opacity-0"
                }`}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExitBook}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-black/55 px-2.5 py-1.5 text-[11px] font-black text-white backdrop-blur-md hover:bg-black/80"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Bookshelf</span>
                  </button>

                  <span className="rounded-xl border border-white/15 bg-black/55 px-2.5 py-1.5 text-[11px] font-black text-white backdrop-blur-md">
                    {currentPage}/{totalPages}
                  </span>

                  {currentPagePron && (
                    <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-950/80 px-2.5 py-1.5 text-[11px] font-black text-emerald-300 backdrop-blur-md">
                      <CheckCircle2 className="h-3 w-3" />
                      {currentPagePron.overallScore}%
                    </span>
                  )}
                </div>

                <div className="hidden items-center gap-1 sm:flex">
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pNum = idx + 1;
                    const isCurrent = currentPage === pNum;
                    const isDone = completedCheckpoints.has(pNum);
                    return (
                      <div
                        key={pNum}
                        className={`h-1.5 rounded-full transition-all ${
                          isCurrent
                            ? "w-6 bg-emerald-400"
                            : isDone
                              ? "w-2 bg-emerald-400/70"
                              : "w-1.5 bg-white/30"
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setReadingMode((m) => (m === "read" ? "listen" : "read"))
                    }
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-black text-white backdrop-blur-md ${
                      readingMode === "read"
                        ? "bg-emerald-500/90"
                        : "bg-blue-600/90"
                    }`}
                  >
                    {readingMode === "read" ? (
                      <>
                        <Mic className="h-3 w-3" />
                        <span>Read</span>
                      </>
                    ) : (
                      <>
                        <Headphones className="h-3 w-3" />
                        <span>Listen</span>
                      </>
                    )}
                  </button>

                  {(activePageContent?.definitions?.length ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("tap");
                        setShowVocabPopover((v) => !v);
                      }}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-black backdrop-blur-md transition ${
                        showVocabPopover
                          ? "border-emerald-400 bg-emerald-500 text-slate-950"
                          : "border-white/20 bg-black/55 text-emerald-300"
                      }`}
                    >
                      <BookOpenCheck className="h-3.5 w-3.5" />
                      <span>Words</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openCheckpointDrawer}
                    className={`inline-flex items-center gap-1 rounded-xl border-b-2 px-2.5 py-1.5 text-[11px] font-black shadow-md ${
                      isCurrentPageSolved
                        ? "border-emerald-700 bg-emerald-500 text-white"
                        : "border-orange-700 bg-amber-400 text-slate-950"
                    }`}
                  >
                    {isCurrentPageSolved ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>{isCurrentPageSolved ? "Solved" : "Quiz"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTranslations((prev) => !prev)}
                    className="rounded-xl border border-white/20 bg-black/55 px-2 py-1.5 text-[10px] font-black text-white/90 backdrop-blur-md"
                  >
                    {showTranslations ? "EN" : "EN off"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMusicEnabled((p) => !p)}
                    className={`rounded-xl border border-white/15 p-1.5 backdrop-blur-md ${
                      isMusicEnabled
                        ? "bg-indigo-500/70 text-white"
                        : "bg-black/55 text-white/45"
                    }`}
                  >
                    <Music className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAudioMuted((p) => !p)}
                    className="rounded-xl border border-white/15 bg-black/55 p-1.5 text-white backdrop-blur-md"
                  >
                    {isAudioMuted ? (
                      <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleCinemaFullscreen}
                    className={`inline-flex items-center gap-1 rounded-xl border p-1.5 text-white backdrop-blur-md ${
                      !isNativeFullscreen
                        ? "border-emerald-400/60 bg-emerald-500/80 px-2.5 text-[11px] font-black"
                        : "border-white/20 bg-black/55 hover:bg-black/80"
                    }`}
                    title={
                      !isNativeFullscreen
                        ? "Enter True Fullscreen (Hide Browser Bar)"
                        : "Exit Immersive Mode"
                    }
                  >
                    {!isNativeFullscreen ? (
                      <>
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span>Fullscreen</span>
                      </>
                    ) : (
                      <Minimize2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* OPTIONAL FLOATING VOCAB STRIP */}
              <AnimatePresence>
                {(showVocabPopover || activeVocab) &&
                  (activePageContent?.definitions?.length ?? 0) > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="absolute inset-x-3 top-12 z-20 flex items-center justify-center sm:top-14"
                    >
                      <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/20 bg-slate-950/85 px-2.5 py-1.5 shadow-xl backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {activePageContent?.definitions?.map((defn, idx) => {
                          const isSelected = activeVocab?.word === defn.word;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleTapVocab(defn)}
                              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-black transition ${
                                isSelected
                                  ? "bg-sky-500 text-white"
                                  : "bg-white/10 text-white hover:bg-white/20"
                              }`}
                            >
                              <Volume2 className="h-3 w-3 text-sky-300" />
                              <span>{defn.word}</span>
                              <span className="rounded bg-emerald-400/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                                {defn.translation}
                              </span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            setShowVocabPopover(false);
                            setActiveVocab(null);
                          }}
                          className="ml-1 rounded-full bg-white/10 p-1 text-white/70 hover:bg-white/20"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </motion.div>
                  )}
              </AnimatePresence>

              {/* BOTTOM CINEMA SUBTITLE + INLINE NAVIGATION DOCK (Compact & Left-Aligned) */}
              <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 px-3.5 pt-3 pb-2.5 sm:px-6 sm:pb-4">
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={handlePrevPage}
                    className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl border border-white/20 bg-black/55 text-white backdrop-blur-md transition active:scale-95"
                    title="Previous Page"
                  >
                    <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>

                  {readingMode === "read" && (
                    <button
                      type="button"
                      onClick={handleReadPageAloud}
                      className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl border-b-4 shadow-xl transition active:translate-y-0.5 active:border-b-0 ${
                        recordingTarget === "page" && pronStatus === "listening"
                          ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                          : recordingTarget === "page" &&
                              pronStatus === "analyzing"
                            ? "border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                            : "border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                      }`}
                      title="Tap and read out loud"
                    >
                      {recordingTarget === "page" &&
                      pronStatus === "analyzing" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handlePlayAllSentences}
                    disabled={isPlayDisabled}
                    className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl border-b-4 shadow-xl transition ${
                      isPlayDisabled
                        ? "cursor-not-allowed border-slate-700 bg-slate-800/80 text-slate-500"
                        : isPlayingPage
                          ? "border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                          : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white"
                    }`}
                    title={
                      isPlayDisabled
                        ? "Read aloud first to unlock narrator"
                        : "Play narrator"
                    }
                  >
                    {isPlayingPage ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    )}
                  </button>
                </div>

                {/* Compact Left-Aligned Bottom Subtitles (never covers center artwork) */}
                <div className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-slate-950/65 px-3 py-1.5 text-left backdrop-blur-md sm:px-4 sm:py-2">
                  {readingMode === "read" &&
                    !hasReadCurrentPageAloud &&
                    pronStatus === "idle" && (
                      <p className="mb-0.5 text-[9px] font-black tracking-wider text-emerald-300 uppercase">
                        🎙️ Tap Mic &amp; read out loud to continue
                      </p>
                    )}

                  {recordingTarget === "page" && pronStatus !== "idle" && (
                    <p className="mb-0.5 text-[9px] font-black tracking-wider text-amber-300 uppercase">
                      {pronStatus === "listening"
                        ? "🎙️ Listening... Tap mic when finished"
                        : "✨ Highlighting pronunciation..."}
                    </p>
                  )}

                  <div className="text-xs leading-snug font-extrabold tracking-tight text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] sm:text-sm lg:text-base [&_*]:!text-xs sm:[&_*]:!text-sm lg:[&_*]:!text-base">
                    <BookSentenceLine
                      sentences={activePageContent?.sentences || []}
                      isCinemaView={true}
                      isPlayDisabled={isPlayDisabled}
                      activeSentenceIdx={activeSentenceIdx}
                      activeWordIdx={activeWordIdx}
                      activeSfxSentenceIdx={activeSfxSentenceIdx}
                      pageVocabSet={pageVocabSet}
                      getWordPronClass={getWordPronClass}
                      onTapSentence={handleTapSentence}
                      onTapVocab={handleTapVocab}
                      onTapInlineSfx={(sfx, idx) =>
                        void playSentenceSfx(sfx, idx)
                      }
                    />
                  </div>

                  {showTranslations && (
                    <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-slate-300/95 sm:text-xs">
                      {activePageContent?.sentences
                        .map((s) => s.textNative)
                        .join(" ")}
                    </p>
                  )}
                </div>

                {/* Right Action: SFX Pills + Next Page / Gate */}
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <SfxPillBar
                    cues={pageSfxCues}
                    activeSfxSentenceIdx={activeSfxSentenceIdx}
                    onPlaySfx={(sfx, overrideUrl) =>
                      playSentenceSfx(sfx, undefined, overrideUrl)
                    }
                    onSfxUrlUpdated={(s3Key, newUrl) =>
                      setSfxUrlOverrides((prev) => ({
                        ...prev,
                        [s3Key]: newUrl,
                      }))
                    }
                  />

                  {isCurrentPageGated ? (
                    readingMode === "read" ? (
                      <button
                        type="button"
                        onClick={handleReadPageAloud}
                        className={`inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-2xl border-b-4 px-3.5 text-xs font-black shadow-xl active:translate-y-0.5 active:border-b-0 ${
                          recordingTarget === "page" &&
                          pronStatus === "listening"
                            ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                            : "border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                        }`}
                      >
                        <Mic className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {recordingTarget === "page" &&
                          pronStatus === "listening"
                            ? "Done"
                            : "Read"}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={openCheckpointDrawer}
                        className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-2xl border-b-4 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 px-3.5 text-xs font-black text-slate-950 shadow-xl active:translate-y-0.5 active:border-b-0"
                      >
                        <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>Quiz</span>
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextPage}
                      className="inline-flex h-9 sm:h-10 items-center gap-1 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-3.5 text-xs font-black text-white shadow-xl active:translate-y-0.5 active:border-b-0"
                    >
                      <span>
                        {currentPage === totalPages ? "Finish" : "Next"}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            /* ===============================================================
               NETFLIX-STYLE IMMERSIVE END SCREEN & SCROLLING BOOK RAIL
               =============================================================== */
            <motion.div
              key="cinema-netflix-outro"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-slate-950 p-4 sm:p-8"
            >
              {(upNextBook?.coverImageUrl || book.mediaUrls?.coverImageUrl) && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  <img
                    src={
                      upNextBook?.coverImageUrl || book.mediaUrls?.coverImageUrl
                    }
                    alt=""
                    className="h-full w-full scale-110 object-cover opacity-25 blur-2xl"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/60" />
                </div>
              )}

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-1 text-xs font-black tracking-wider text-emerald-300 uppercase backdrop-blur-md">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Finished: {currentTranslation?.title || book.slug}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      playSfx("tap");
                      setCurrentPage(1);
                      setCompletedCheckpoints(new Set());
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-black text-white backdrop-blur-md transition hover:bg-white/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Replay</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={exitImmersiveMode}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-black text-white backdrop-blur-md transition hover:bg-white/20"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>Exit Immersive</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExitBook}
                    className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-slate-700 bg-white px-4 py-1.5 text-xs font-black text-slate-950 shadow-md transition hover:bg-slate-100"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Bookshelf</span>
                  </button>
                </div>
              </div>

              {upNextBook && (
                <div className="relative z-10 my-auto flex flex-col justify-between gap-4 rounded-3xl border border-white/15 bg-slate-900/75 p-4 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div
                      onClick={() =>
                        handleJumpToBookInImmersive(upNextBook.slug)
                      }
                      className="group relative aspect-[16/9] w-44 shrink-0 cursor-pointer overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-slate-800 shadow-lg sm:w-56"
                    >
                      <img
                        src={upNextBook.coverImageUrl}
                        alt={upNextBook.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-emerald-400 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-slate-950 uppercase">
                          {upNextBook.isNextEpisode
                            ? "Up Next in Series"
                            : "Recommended Next"}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 py-0.5 pr-2.5 pl-1 text-[10px] font-bold text-white">
                          <img
                            src={upNextBook.characterAvatarUrl}
                            alt={upNextBook.characterName}
                            className="h-4 w-4 rounded-full object-cover"
                          />
                          {upNextBook.characterName}
                          {upNextBook.episodeNumber
                            ? ` • Ep. ${upNextBook.episodeNumber}`
                            : ""}
                        </span>
                        <span className="rounded-lg bg-sky-500/20 px-2 py-0.5 text-[10px] font-black text-sky-300 uppercase">
                          {upNextBook.levelBand}
                        </span>
                      </div>

                      <h3 className="text-lg font-black tracking-tight text-white sm:text-2xl">
                        {upNextBook.title}
                      </h3>

                      {upNextBook.synopsis && (
                        <p className="line-clamp-2 max-w-xl text-xs font-medium text-slate-300 sm:text-sm">
                          {upNextBook.synopsis}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleJumpToBookInImmersive(upNextBook.slug)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-3.5 text-xs font-black text-white shadow-xl shadow-emerald-500/30 transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:border-b-0 sm:text-sm"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Play Next Story</span>
                  </button>
                </div>
              )}

              {relatedBooks.length > 0 && (
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black tracking-wider text-slate-300 uppercase">
                      More Stories (Tap to read in Immersive Mode)
                    </h4>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollRail("left")}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollRail("right")}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    ref={railScrollRef}
                    className="flex items-stretch gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {relatedBooks.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleJumpToBookInImmersive(item.slug)}
                        className="group relative flex w-52 shrink-0 flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900/85 text-left transition duration-200 hover:-translate-y-1 hover:border-sky-400 hover:shadow-xl sm:w-60"
                      >
                        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-800">
                          <img
                            src={item.coverImageUrl}
                            alt={item.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/30" />

                          <div className="absolute top-2 left-2 flex items-center gap-1">
                            {item.episodeNumber && (
                              <span className="rounded-md bg-black/75 px-1.5 py-0.5 text-[9px] font-black text-sky-300 uppercase backdrop-blur-md">
                                Ep. {item.episodeNumber}
                              </span>
                            )}
                            <span className="rounded-md bg-emerald-400/90 px-1.5 py-0.5 text-[9px] font-black text-slate-950 uppercase">
                              {item.levelBand}
                            </span>
                          </div>

                          {item.isCompleted && (
                            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </span>
                          )}

                          <div className="absolute right-2 bottom-2 left-2 flex items-center gap-1.5">
                            <img
                              src={item.characterAvatarUrl}
                              alt={item.characterName}
                              className="h-4 w-4 shrink-0 rounded-full object-cover ring-1 ring-white/50"
                            />
                            <span className="truncate text-[10px] font-bold text-slate-200">
                              {item.characterName}
                            </span>
                          </div>
                        </div>

                        <div className="p-2.5">
                          <p className="truncate text-xs font-black text-white group-hover:text-sky-300">
                            {item.title}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <BookCheckpointDrawer
          isOpen={isCheckpointDrawerOpen}
          isCinema
          currentPage={currentPage}
          totalPages={totalPages}
          activePageContent={activePageContent}
          checkpointTargetPhrase={checkpointTargetPhrase}
          shuffledOptions={shuffledOptions}
          selectedOption={selectedOption}
          setSelectedOption={setSelectedOption}
          emojiBurstKey={emojiBurstKey}
          setEmojiBurstKey={setEmojiBurstKey}
          wrongShakeKey={wrongShakeKey}
          setWrongShakeKey={setWrongShakeKey}
          checkpointPronResult={checkpointPronResult}
          recordingTarget={recordingTarget}
          pronStatus={pronStatus}
          isCurrentPageSolved={isCurrentPageSolved}
          onClose={() => setIsCheckpointDrawerOpen(false)}
          onCompleteCheckpoint={handleCompleteCurrentCheckpoint}
          onCheckpointSpeak={handleCheckpointSpeak}
          onNextPage={handleNextPage}
        />
      </div>
    );
  }

  // =========================================================================
  // STANDARD PORTRAIT & DESKTOP VIEW (ZERO IMMERSIVE IN PORTRAIT)
  // =========================================================================
  return (
    <div
      ref={wrapperRef}
      className="relative flex min-h-[calc(100dvh-3rem)] w-full flex-col overflow-x-hidden text-slate-900 animate-bg md:min-h-dvh"
    >
      {ambientBackdropUrl && (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <img
            key={`amb-${currentPage}-${ambientBackdropUrl}`}
            src={ambientBackdropUrl}
            alt=""
            className="h-full w-full scale-125 object-cover opacity-30 blur-[90px] saturate-150 transition-all duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/50 via-transparent to-slate-100/80" />
        </div>
      )}

      {/* 1. 3D TACTILE HEADER BAR */}
      <header className="sticky top-0 z-20 flex h-12 w-full items-center justify-between gap-2 border-b border-slate-200/70 bg-white/90 px-2.5 backdrop-blur-md sm:h-14 sm:px-8">
        <button
          type="button"
          onClick={handleExitBook}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-b-[3px] border-slate-200 bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 transition hover:border-sky-300 active:translate-y-0.5 active:border-b-0 sm:px-3.5"
          title="Back to Bookshelf"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Bookshelf</span>
        </button>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <span className="max-w-full truncate text-[11px] font-black text-slate-900 sm:max-w-md sm:text-sm">
            {currentTranslation?.title || book.slug}
          </span>
          <div className="flex items-center gap-1 sm:gap-1.5">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const pNum = idx + 1;
              const isCurrent = currentPage === pNum;
              const isDone = completedCheckpoints.has(pNum);
              return (
                <div
                  key={pNum}
                  className={`h-1.5 rounded-full transition-all ${
                    isCurrent
                      ? "w-5 bg-gradient-to-r from-sky-500 to-emerald-500 sm:w-7"
                      : isDone
                        ? "w-2 bg-emerald-400 sm:w-2.5"
                        : "w-1.5 bg-slate-200 sm:w-2"
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() =>
              setReadingMode((m) => (m === "read" ? "listen" : "read"))
            }
            className={`inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[10px] font-black text-white md:hidden ${
              readingMode === "read" ? "bg-emerald-500" : "bg-blue-600"
            }`}
          >
            {readingMode === "read" ? (
              <Mic className="h-3.5 w-3.5" />
            ) : (
              <Headphones className="h-3.5 w-3.5" />
            )}
          </button>

          <div className="hidden items-center rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/70 md:flex">
            <button
              type="button"
              onClick={() => setReadingMode("read")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                readingMode === "read"
                  ? "bg-emerald-500 text-white shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Read Along</span>
            </button>
            <button
              type="button"
              onClick={() => setReadingMode("listen")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                readingMode === "listen"
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>Listen Along</span>
            </button>
          </div>

          <div className="hidden items-center gap-0.5 rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/70 sm:flex">
            <Gauge className="mx-1.5 h-3.5 w-3.5 text-blue-600" />
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPlaybackSpeed(opt.value)}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-black transition ${
                  playbackSpeed === opt.value
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {isMultiLangUnlocked ? (
            <select
              value={selectedLang}
              onChange={(e) => {
                setSelectedLang(e.target.value);
                setCurrentPage(0);
              }}
              className="rounded-xl bg-slate-100 px-2 py-1.5 text-[11px] font-black text-blue-700 uppercase focus:outline-none sm:px-3 sm:text-xs"
            >
              {availableLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang.split("-")[0].toUpperCase()}
                </option>
              ))}
            </select>
          ) : (
            <div
              className="hidden items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-600 sm:inline-flex"
              title="Multi-language editions unlocked on Unlimited+"
            >
              <Globe2 className="h-3.5 w-3.5 text-sky-500" />
              <span>{selectedLang.split("-")[0].toUpperCase()}</span>
              <Lock className="h-3 w-3 text-amber-500" />
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsMusicEnabled((prev) => !prev)}
            className={`rounded-xl p-1.5 transition sm:p-2 ${
              isMusicEnabled
                ? "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                : "bg-slate-100 text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Music className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsAudioMuted((prev) => !prev)}
            className="rounded-xl bg-slate-100 p-1.5 text-slate-700 transition hover:bg-slate-200 sm:p-2"
          >
            {isAudioMuted ? (
              <VolumeX className="h-4 w-4 text-rose-500" />
            ) : (
              <Volume2 className="h-4 w-4 text-blue-600" />
            )}
          </button>

          {/* STRICTLY HIDDEN IN PORTRAIT: Only rendered when screen is in landscape */}
          {isLandscape && (
            <button
              type="button"
              onClick={toggleCinemaFullscreen}
              className="rounded-xl bg-slate-100 p-1.5 text-slate-700 transition hover:bg-slate-200 sm:p-2"
              title="Immersive Landscape Mode"
            >
              <Maximize2 className="h-4 w-4 text-slate-700" />
            </button>
          )}
        </div>
      </header>

      {/* 2. MAIN STORYBOOK STAGE */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-3 py-3 sm:px-6">
        <AnimatePresence mode="wait">
          {currentPage === 0 ? (
            <BookCoverStage
              title={currentTranslation?.title}
              synopsis={currentTranslation?.synopsis}
              levelBand={book.levelBand}
              genre={book.genre}
              characterName={book.characterName}
              characterAvatarUrl={book.characterAvatarUrl}
              coverImageUrl={book.mediaUrls?.coverImageUrl}
              introVideoUrl={book.mediaUrls?.introVideoUrl}
              readingMode={readingMode}
              setReadingMode={setReadingMode}
              onStartBook={handleNextPage}
              onExitBook={handleExitBook}
              onToggleCinemaFullscreen={
                isLandscape ? toggleCinemaFullscreen : undefined
              }
            />
          ) : currentPage >= 1 && currentPage <= totalPages ? (
            <motion.div
              key={`page-${currentPage}`}
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.99 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="flex w-full flex-col gap-3"
            >
              <div className="relative w-full overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-900/90 bg-slate-950 shadow-2xl sm:aspect-[16/9] sm:rounded-[2.25rem]">
                <div className="relative aspect-[16/10] w-full overflow-hidden sm:absolute sm:inset-0 sm:aspect-auto">
                  <motion.img
                    key={`art-${currentPage}-${activePageImageUrl}`}
                    src={activePageImageUrl}
                    alt={`Page ${currentPage}`}
                    animate={cameraMotion}
                    transition={{
                      duration: 16,
                      repeat: Infinity,
                      repeatType: "reverse",
                      ease: "easeInOut",
                    }}
                    className="h-full w-full object-cover will-change-transform"
                  />

                  <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/50 to-transparent" />
                  <div
                    className={`pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-500 ${
                      isAudioActive || isRecording
                        ? "h-16 bg-gradient-to-t from-slate-950 to-transparent sm:h-60 sm:from-slate-950/95 sm:via-slate-950/80"
                        : "h-16 bg-gradient-to-t from-slate-950 to-transparent sm:h-48 sm:from-slate-950/90 sm:via-slate-950/55"
                    }`}
                  />

                  <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2 sm:inset-x-4 sm:top-4">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="rounded-xl border border-white/15 bg-slate-950/75 px-2.5 py-1 text-[11px] font-black text-white shadow-sm backdrop-blur-md sm:px-3.5 sm:text-xs">
                        Page {currentPage} of {totalPages}
                      </span>

                      {currentPagePron && (
                        <span className="hidden items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-950/80 px-3 py-1 text-xs font-black text-emerald-300 shadow-sm backdrop-blur-md sm:inline-flex">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            Read Aloud ({currentPagePron.overallScore}%) • Tap
                            any word to hear
                          </span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={openCheckpointDrawer}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-b-[3px] px-3 py-1.5 text-[11px] font-black shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 sm:px-4 sm:text-xs ${
                        isCurrentPageSolved
                          ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                          : "border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                      }`}
                    >
                      {isCurrentPageSolved ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Solved</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Checkpoint</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="relative z-10 flex flex-col gap-3 bg-slate-950 px-4 pt-2 pb-4 sm:absolute sm:inset-x-7 sm:bottom-5 sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:bg-transparent sm:p-0">
                  <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-start">
                      <div className="flex items-center gap-2">
                        {readingMode === "read" && (
                          <button
                            type="button"
                            onClick={handleReadPageAloud}
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-b-4 shadow-xl transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 sm:h-12 sm:w-12 ${
                              recordingTarget === "page" &&
                              pronStatus === "listening"
                                ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                                : recordingTarget === "page" &&
                                    pronStatus === "analyzing"
                                  ? "border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950"
                                  : "border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                            }`}
                          >
                            {recordingTarget === "page" &&
                            pronStatus === "analyzing" ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                              <Mic className="h-5 w-5" />
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handlePlayAllSentences}
                          disabled={isPlayDisabled}
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-b-4 shadow-xl transition-all sm:h-12 sm:w-12 ${
                            isPlayDisabled
                              ? "cursor-not-allowed border-slate-700 bg-slate-800/80 text-slate-500"
                              : isPlayingPage
                                ? "border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0"
                                : "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0"
                          }`}
                        >
                          {isPlayingPage ? (
                            <Square className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="ml-0.5 h-5 w-5 fill-current" />
                          )}
                        </button>

                        {currentPagePron && (
                          <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-950/80 px-2.5 py-1 text-[11px] font-black text-emerald-300 sm:hidden">
                            <CheckCircle2 className="h-3 w-3" />
                            {currentPagePron.overallScore}%
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowTranslations((prev) => !prev)}
                        className="shrink-0 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-black text-white/90 sm:hidden"
                      >
                        {showTranslations ? "Hide EN" : "Show EN"}
                      </button>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      {readingMode === "read" &&
                        !hasReadCurrentPageAloud &&
                        pronStatus === "idle" && (
                          <p className="text-[11px] font-black tracking-wide text-emerald-300 uppercase sm:text-xs">
                            🎙️ Tap the Mic &amp; read out loud to continue
                          </p>
                        )}

                      {recordingTarget === "page" && pronStatus !== "idle" && (
                        <p className="text-[11px] font-black tracking-wide text-amber-300 uppercase sm:text-xs">
                          {pronStatus === "listening"
                            ? "🎙️ Listening... Tap mic when finished"
                            : "✨ Highlighting your pronunciation..."}
                        </p>
                      )}

                      <div className="text-sm leading-snug font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-lg md:text-xl">
                        <BookSentenceLine
                          sentences={activePageContent?.sentences || []}
                          isCinemaView={true}
                          isPlayDisabled={isPlayDisabled}
                          activeSentenceIdx={activeSentenceIdx}
                          activeWordIdx={activeWordIdx}
                          activeSfxSentenceIdx={activeSfxSentenceIdx}
                          pageVocabSet={pageVocabSet}
                          getWordPronClass={getWordPronClass}
                          onTapSentence={handleTapSentence}
                          onTapVocab={handleTapVocab}
                          onTapInlineSfx={(sfx, idx) =>
                            void playSentenceSfx(sfx, idx)
                          }
                        />
                      </div>

                      {showTranslations && (
                        <p className="text-xs leading-relaxed font-semibold text-slate-300/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] sm:text-sm">
                          {activePageContent?.sentences
                            .map((s) => s.textNative)
                            .join(" ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowTranslations((prev) => !prev)}
                    className="hidden shrink-0 rounded-xl border border-white/20 bg-black/50 px-3 py-1.5 text-[10px] font-black text-white/90 backdrop-blur-md transition hover:bg-black/75 sm:inline-flex"
                  >
                    {showTranslations ? "Hide EN" : "Show EN"}
                  </button>
                </div>
              </div>

              {/* BOTTOM BAR: WORD SPOTLIGHT + SFX + PAGE NAVIGATION */}
              <div className="flex flex-col gap-3 rounded-2xl border-2 border-b-[5px] border-slate-200/90 border-b-slate-300 bg-white/95 px-3.5 py-3 shadow-md backdrop-blur-md sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:rounded-3xl sm:px-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-2.5 py-1 text-[10px] font-black tracking-wide text-emerald-800 uppercase sm:px-3 sm:py-1.5 sm:text-[11px]">
                    <BookOpenCheck className="h-3.5 w-3.5" />
                    Word Spotlight
                  </span>

                  {activePageContent?.definitions?.map((defn, idx) => {
                    const isSelected = activeVocab?.word === defn.word;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleTapVocab(defn)}
                        className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border-2 border-b-4 px-3 py-1.5 text-xs transition-all active:translate-y-0.5 active:border-b-2 sm:gap-2 sm:px-3.5 sm:text-sm ${
                          isSelected
                            ? "border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-sm"
                            : "border-slate-200 border-b-slate-300 bg-slate-50/90 text-slate-900 hover:-translate-y-0.5 hover:border-sky-300 hover:bg-white"
                        }`}
                      >
                        <Volume2
                          className={`h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${
                            isSelected ? "text-white" : "text-blue-600"
                          }`}
                        />
                        <span className="font-black">{defn.word}</span>
                        {defn.phonetic && (
                          <span
                            className={`text-[11px] font-semibold sm:text-xs ${
                              isSelected ? "text-sky-100" : "text-slate-400"
                            }`}
                          >
                            /{defn.phonetic}/
                          </span>
                        )}
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-black sm:text-xs ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {defn.translation}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
                  <SfxPillBar
                    cues={pageSfxCues}
                    activeSfxSentenceIdx={activeSfxSentenceIdx}
                    onPlaySfx={(sfx, overrideUrl) =>
                      playSentenceSfx(sfx, undefined, overrideUrl)
                    }
                    onSfxUrlUpdated={(s3Key, newUrl) =>
                      setSfxUrlOverrides((prev) => ({
                        ...prev,
                        [s3Key]: newUrl,
                      }))
                    }
                  />

                  <button
                    type="button"
                    onClick={handlePrevPage}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white px-4 py-2.5 text-xs font-black text-slate-700 transition-all hover:-translate-y-0.5 hover:bg-slate-50 active:translate-y-0.5 active:border-b-2 sm:flex-initial"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>

                  {isCurrentPageGated ? (
                    readingMode === "read" ? (
                      <button
                        type="button"
                        onClick={handleReadPageAloud}
                        className={`inline-flex flex-[1.5] items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-2.5 text-xs font-black shadow-md transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 sm:flex-initial sm:px-5 ${
                          recordingTarget === "page" &&
                          pronStatus === "listening"
                            ? "animate-pulse border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                            : "border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 shadow-amber-500/20"
                        }`}
                      >
                        <Mic className="h-4 w-4 shrink-0" />
                        <span className="truncate">
                          {recordingTarget === "page" &&
                          pronStatus === "listening"
                            ? "Tap When Done"
                            : "Read Aloud to Continue"}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={openCheckpointDrawer}
                        className="inline-flex flex-[1.5] items-center justify-center gap-2 rounded-2xl border-b-4 border-orange-700 bg-gradient-to-b from-amber-300 to-orange-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-md shadow-amber-500/20 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:flex-initial sm:px-5"
                      >
                        <HelpCircle className="h-4 w-4 shrink-0" />
                        <span>Answer Checkpoint</span>
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextPage}
                      className="inline-flex flex-[1.5] items-center justify-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 text-xs font-black text-white shadow-md shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:flex-initial sm:px-6"
                    >
                      <span>
                        {currentPage === totalPages
                          ? "Finish Story"
                          : "Next Page"}
                      </span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <BookOutroStage
              totalPages={totalPages}
              title={currentTranslation?.title}
              onRestart={() => {
                playSfx("tap");
                setCurrentPage(1);
                setCompletedCheckpoints(new Set());
              }}
              onExitBook={handleExitBook}
            />
          )}
        </AnimatePresence>
      </main>

      <BookCheckpointDrawer
        isOpen={isCheckpointDrawerOpen}
        currentPage={currentPage}
        totalPages={totalPages}
        activePageContent={activePageContent}
        checkpointTargetPhrase={checkpointTargetPhrase}
        shuffledOptions={shuffledOptions}
        selectedOption={selectedOption}
        setSelectedOption={setSelectedOption}
        emojiBurstKey={emojiBurstKey}
        setEmojiBurstKey={setEmojiBurstKey}
        wrongShakeKey={wrongShakeKey}
        setWrongShakeKey={setWrongShakeKey}
        checkpointPronResult={checkpointPronResult}
        recordingTarget={recordingTarget}
        pronStatus={pronStatus}
        isCurrentPageSolved={isCurrentPageSolved}
        onClose={() => setIsCheckpointDrawerOpen(false)}
        onCompleteCheckpoint={handleCompleteCurrentCheckpoint}
        onCheckpointSpeak={handleCheckpointSpeak}
        onNextPage={handleNextPage}
      />
    </div>
  );
}