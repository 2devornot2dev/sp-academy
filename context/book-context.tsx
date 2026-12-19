// context/book-context.tsx
"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
import {
  buildBookReaderHref,
  shortLangCode,
  type BookPairMode,
} from "@/lib/books/reading-pair";
import { useBookImmersive } from "@/components/spoon-books/use-book-immersive";
import {
  CAMERA_MOTIONS,
  cleanTokenKey,
  parseAzurePronunciation,
  resolveCheckpointTargetPhrase,
  type ReadingMode,
  type PagePronResult,
  type BookWrapperProps,
} from "@/components/spoon-books/book-types";
import type { RelatedBookItem } from "@/components/spoon-books/book-netflix-outro";

export type BookProviderProps = BookWrapperProps & {
  relatedBooks?: RelatedBookItem[];
  onSelectBook?: (slug: string) => void;
  children: React.ReactNode;
};

type PronStatus = ReturnType<typeof usePronunciation>["status"];

export interface BookContextValue {
  book: BookWrapperProps["book"];
  relatedBooks: RelatedBookItem[];

  // Immersive / Cinema
  isMobileLandscape: boolean;
  isLandscape: boolean;
  isNativeFullscreen: boolean;
  supportsNativeFullscreen: boolean;
  isImmersiveCinema: boolean;
  showHudInCinema: boolean;
  setShowHudInCinema: React.Dispatch<React.SetStateAction<boolean>>;
  requestTrueBrowserFullscreen: () => Promise<void>;
  enterImmersiveMode: () => Promise<void>;
  exitImmersiveMode: () => Promise<void>;

  // Language, Pair Mode & Edition
  pairMode: BookPairMode;
  isStoryOnly: boolean;
  pairBadgeLabel: string;
  helperLangCode: string;
  selectedLang: string;
  availableLanguages: string[];
  isMultiLangUnlocked: boolean;
  handleChangeLanguage: (lang: string) => void;
  currentTranslation: BookWrapperProps["book"]["translations"][string];
  totalPages: number;
  outroPage: number;

  // Reading Mode & Navigation
  readingMode: ReadingMode;
  setReadingMode: React.Dispatch<React.SetStateAction<ReadingMode>>;
  currentPage: number;
  completedCheckpoints: Set<number>;
  currentPagePron: PagePronResult | null;
  hasReadCurrentPageAloud: boolean;
  isCurrentPageSolved: boolean;
  isCurrentPageGated: boolean;
  handleNextPage: () => void;
  handlePrevPage: () => void;
  handleStartInCinema: () => Promise<void>;
  handleRestartBook: () => void;
  handleExitBook: () => Promise<void>;
  handleJumpToBookInImmersive: (slug: string) => void;

  // Active Page Data & Media
  activePageContent: LocalizedPage | undefined;
  activePageImageUrl: string;
  ambientBackdropUrl: string;
  cameraMotion: (typeof CAMERA_MOTIONS)[number];
  checkpointTargetPhrase: string;
  pageVocabSet: Map<string, PageDefinition>;
  pageSfxCues: Array<{ sentenceIdx: number; sfx: SentenceSfxCue }>;

  // Audio, Music & Word Tracking
  playbackSpeed: number;
  setPlaybackSpeed: React.Dispatch<React.SetStateAction<number>>;
  activeSentenceIdx: number | null;
  activeWordIdx: number | null;
  isPlayingPage: boolean;
  isAudioActive: boolean;
  isPlayDisabled: boolean;
  activeVocab: PageDefinition | null;
  setActiveVocab: React.Dispatch<React.SetStateAction<PageDefinition | null>>;
  showVocabPopover: boolean;
  setShowVocabPopover: React.Dispatch<React.SetStateAction<boolean>>;
  showTranslations: boolean;
  setShowTranslations: React.Dispatch<React.SetStateAction<boolean>>;
  isAudioMuted: boolean;
  setIsAudioMuted: React.Dispatch<React.SetStateAction<boolean>>;
  isMusicEnabled: boolean;
  setIsMusicEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  activeSfxSentenceIdx: number | null;
  handlePlayAllSentences: () => Promise<void>;
  handleTapSentence: (index: number, sentence: BookSentence) => Promise<void>;
  handleTapVocab: (defn: PageDefinition) => void;
  playSentenceSfx: (
    sfx?: SentenceSfxCue | null,
    idx?: number,
    overrideUrl?: string,
  ) => Promise<void>;
  setSfxUrlOverride: (s3Key: string, newUrl: string) => void;

  // Pronunciation & Checkpoints
  pronStatus: PronStatus;
  isRecording: boolean;
  recordingTarget: "page" | "checkpoint" | null;
  checkpointPronResult: PagePronResult | null;
  isCheckpointDrawerOpen: boolean;
  setIsCheckpointDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  openCheckpointDrawer: () => void;
  shuffledOptions: CheckpointOption[];
  selectedOption: CheckpointOption | null;
  setSelectedOption: React.Dispatch<
    React.SetStateAction<CheckpointOption | null>
  >;
  emojiBurstKey: number;
  setEmojiBurstKey: React.Dispatch<React.SetStateAction<number>>;
  wrongShakeKey: number;
  setWrongShakeKey: React.Dispatch<React.SetStateAction<number>>;
  handleReadPageAloud: () => Promise<void>;
  handleCheckpointSpeak: () => Promise<void>;
  handleCompleteCurrentCheckpoint: () => void;
  getWordPronClass: (wordToken: string, flatWordIdx: number) => string | null;
}

const BookContext = createContext<BookContextValue | null>(null);

const AMBIENT_VOLUME = 0.56;
const AMBIENT_VOLUME_DUCKED = 0.28;
const SFX_VOLUME = 0.32;

export function BookProvider({
  book,
  relatedBooks = [],
  userPlan = "founder",
  initialPairMode = "target-native",
  nativeLang: nativeLangProp,
  targetLang: targetLangProp,
  initialPage = 0,
  initialCompletedCheckpoints = [],
  initialPronunciationScores = {},
  onBackToLibrary,
  onSelectBook,
  onSaveProgress,
  children,
}: BookProviderProps) {
  const { profile } = useSprite();
  const {
    status: pronStatus,
    isRecording,
    assessSpeech,
    stopRecording,
    cancelAssessment,
  } = usePronunciation();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const sfxAudioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const sequenceCancelledRef = useRef<boolean>(false);

  const [activeSfxSentenceIdx, setActiveSfxSentenceIdx] = useState<
    number | null
  >(null);
  const [sfxUrlOverrides, setSfxUrlOverrides] = useState<
    Record<string, string>
  >({});
  const [showVocabPopover, setShowVocabPopover] = useState(false);

  const {
    isMobileLandscape,
    isLandscape,
    isNativeFullscreen,
    supportsNativeFullscreen,
    isImmersiveCinema,
    showHudInCinema,
    setShowHudInCinema,
    requestTrueBrowserFullscreen,
    enterImmersiveMode,
    exitImmersiveMode,
    prepareExitToLibrary,
    prepareJumpToNextBook,
  } = useBookImmersive();

  // 1. LANGUAGE, PAIR MODE & EDITION (locked for the whole book run)
  const targetLang = targetLangProp || profile?.targetLanguage || "fr-FR";
  const nativeLang = nativeLangProp || profile?.nativeLanguage || "en-US";
  const pairMode: BookPairMode = initialPairMode;
  const isStoryOnly = pairMode === "native-native";

  const targetCode = shortLangCode(targetLang);
  const nativeCode = shortLangCode(nativeLang);
  const helperLangCode = pairMode === "native-target" ? targetCode : nativeCode;
  const pairBadgeLabel =
    pairMode === "target-native"
      ? `${targetCode}→${nativeCode}`
      : pairMode === "native-target"
        ? `${nativeCode}→${targetCode}`
        : `${nativeCode} • Story`;

  const availableLanguages = useMemo(
    () => Object.keys(book.translations || {}),
    [book.translations],
  );
  const initialEditionLang =
    pairMode === "target-native" ? targetLang : nativeLang;

  const [selectedLang, setSelectedLang] = useState<string>(
    book.translations[initialEditionLang]
      ? initialEditionLang
      : availableLanguages[0] || targetLang,
  );
  const isMultiLangUnlocked =
    userPlan === "unlimited" || userPlan === "enterprise";

  const currentTranslation = useMemo(() => {
    return (
      book.translations[selectedLang] ||
      book.translations[targetLang] ||
      book.translations[availableLanguages[0]]
    );
  }, [book.translations, selectedLang, targetLang, availableLanguages]);

  const totalPages =
    currentTranslation?.pages?.length || book.pageImageS3Keys?.length || 5;
  const outroPage = totalPages + 1;

  // 2. MODE & PROGRESS STATE
  const [readingMode, setReadingMode] = useState<ReadingMode>(
    isStoryOnly ? "listen" : "read",
  );
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [completedCheckpoints, setCompletedCheckpoints] = useState<Set<number>>(
    new Set(isStoryOnly ? [] : initialCompletedCheckpoints),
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

  // 3. AUDIO & WORD-TRACKING STATE
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(0.85);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(
    null,
  );
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);
  const [isPlayingPage, setIsPlayingPage] = useState<boolean>(false);
  const [activeVocab, setActiveVocab] = useState<PageDefinition | null>(null);
  const [showTranslations, setShowTranslations] = useState<boolean>(
    !isStoryOnly,
  );
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isMusicEnabled, setIsMusicEnabled] = useState(true);

  const pageScoreKey = `${selectedLang}:p${currentPage}`;
  const currentPagePron = pagePronScores[pageScoreKey] || null;
  const hasReadCurrentPageAloud = Boolean(currentPagePron);
  const isPlayDisabled =
    isRecording ||
    (!isStoryOnly && readingMode === "read" && !hasReadCurrentPageAloud);

  // Zip target helper line when in native-target mode ($0 extra generation)
  const activePageContent: LocalizedPage | undefined = useMemo(() => {
    if (currentPage < 1 || currentPage > totalPages) return undefined;
    const basePage = currentTranslation?.pages?.[currentPage - 1];
    if (!basePage || pairMode !== "native-target") return basePage;

    const targetPage = book.translations[targetLang]?.pages?.[currentPage - 1];
    if (!targetPage) return basePage;

    return {
      ...basePage,
      sentences: basePage.sentences.map((sent, idx) => ({
        ...sent,
        textNative: targetPage.sentences[idx]?.textTarget || sent.textNative,
      })),
    };
  }, [
    currentPage,
    totalPages,
    currentTranslation,
    pairMode,
    book.translations,
    targetLang,
  ]);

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

  // Ambient music lifecycle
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

  const setSfxUrlOverride = useCallback((s3Key: string, newUrl: string) => {
    setSfxUrlOverrides((prev) => ({ ...prev, [s3Key]: newUrl }));
  }, []);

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
      if (!onSaveProgress || isStoryOnly) return;
      void onSaveProgress({
        bookId: book.id,
        targetLanguage: selectedLang,
        currentPage: page,
        completedCheckpoints: Array.from(checkpoints),
        isFinished: page === outroPage,
        pronunciationScores: scores,
      });
    },
    [
      book.id,
      selectedLang,
      onSaveProgress,
      outroPage,
      pagePronScores,
      isStoryOnly,
    ],
  );

  const handleReadPageAloud = useCallback(async () => {
    if (isStoryOnly || !activePageContent?.sentences?.length) return;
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
    isStoryOnly,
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
    if (isStoryOnly) return;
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
    isStoryOnly,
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
    if (lastPageTriggerKeyRef.current === pageKey) return;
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

  const handleChangeLanguage = useCallback((lang: string) => {
    setSelectedLang(lang);
    setCurrentPage(0);
  }, []);

  const openCheckpointDrawer = useCallback(() => {
    if (isStoryOnly) return;
    playSfx("tap");
    stopAudio();
    setIsCheckpointDrawerOpen(true);
  }, [isStoryOnly, stopAudio]);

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

  const handleNextPage = useCallback(() => {
    if (currentPage >= outroPage) return;
    if (isImmersiveCinema && supportsNativeFullscreen && !isNativeFullscreen) {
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
  }, [
    currentPage,
    outroPage,
    isImmersiveCinema,
    supportsNativeFullscreen,
    isNativeFullscreen,
    requestTrueBrowserFullscreen,
    isMusicEnabled,
    isAudioMuted,
    syncProgress,
    completedCheckpoints,
  ]);

  const handleStartInCinema = useCallback(async () => {
    await enterImmersiveMode();

    if (isMusicEnabled && !isAudioMuted && ambientAudioRef.current?.paused) {
      ambientAudioRef.current.volume = AMBIENT_VOLUME;
      void ambientAudioRef.current.play().catch(() => {});
    }

    setCurrentPage(1);
    setIsCheckpointDrawerOpen(false);
    setSelectedOption(null);
    setEmojiBurstKey(0);
    syncProgress(1, completedCheckpoints);
  }, [
    enterImmersiveMode,
    isMusicEnabled,
    isAudioMuted,
    syncProgress,
    completedCheckpoints,
  ]);

  const handlePrevPage = useCallback(() => {
    if (currentPage <= 0) return;
    playSfx("tap");
    const prevPage = currentPage - 1;
    setCurrentPage(prevPage);
    setIsCheckpointDrawerOpen(false);
    setSelectedOption(null);
    setEmojiBurstKey(0);
    syncProgress(prevPage, completedCheckpoints);
  }, [currentPage, syncProgress, completedCheckpoints]);

  const handleRestartBook = useCallback(() => {
    playSfx("tap");
    setCurrentPage(1);
    setCompletedCheckpoints(new Set());
  }, []);

  const handleCompleteCurrentCheckpoint = useCallback(() => {
    if (isStoryOnly || currentPage < 1 || currentPage > totalPages) return;
    const nextSet = new Set(completedCheckpoints);
    nextSet.add(currentPage);
    setCompletedCheckpoints(nextSet);
    syncProgress(currentPage, nextSet);
  }, [isStoryOnly, currentPage, totalPages, completedCheckpoints, syncProgress]);

  const handleExitBook = useCallback(async () => {
    ambientAudioRef.current?.pause();
    await prepareExitToLibrary();
    onBackToLibrary();
  }, [prepareExitToLibrary, onBackToLibrary]);

  const handleJumpToBookInImmersive = useCallback(
    (slug: string) => {
      playSfx("tap");
      ambientAudioRef.current?.pause();
      prepareJumpToNextBook();
      if (onSelectBook) {
        onSelectBook(slug);
      } else {
        window.location.href = buildBookReaderHref(slug, pairMode);
      }
    },
    [prepareJumpToNextBook, onSelectBook, pairMode],
  );

  const isCurrentPageSolved = completedCheckpoints.has(currentPage);
  const isCurrentPageGated =
    !isStoryOnly &&
    currentPage >= 1 &&
    currentPage <= totalPages &&
    (readingMode === "read" ? !hasReadCurrentPageAloud : !isCurrentPageSolved);

  const pageVocabSet = useMemo(() => {
    const map = new Map<string, PageDefinition>();
    if (isStoryOnly) return map;
    for (const d of activePageContent?.definitions || []) {
      map.set(d.word.toLowerCase().replace(/[.,!?'"«»]/g, ""), d);
    }
    return map;
  }, [activePageContent?.definitions, isStoryOnly]);

  const getWordPronClass = useCallback(
    (wordToken: string, flatWordIdx: number) => {
      if (!currentPagePron || isStoryOnly) return null;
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
    },
    [currentPagePron, isStoryOnly],
  );

  const value = useMemo<BookContextValue>(
    () => ({
      book,
      relatedBooks,
      isMobileLandscape,
      isLandscape,
      isNativeFullscreen,
      supportsNativeFullscreen,
      isImmersiveCinema,
      showHudInCinema,
      setShowHudInCinema,
      requestTrueBrowserFullscreen,
      enterImmersiveMode,
      exitImmersiveMode,
      pairMode,
      isStoryOnly,
      pairBadgeLabel,
      helperLangCode,
      selectedLang,
      availableLanguages,
      isMultiLangUnlocked,
      handleChangeLanguage,
      currentTranslation,
      totalPages,
      outroPage,
      readingMode,
      setReadingMode,
      currentPage,
      completedCheckpoints,
      currentPagePron,
      hasReadCurrentPageAloud,
      isCurrentPageSolved,
      isCurrentPageGated,
      handleNextPage,
      handlePrevPage,
      handleStartInCinema,
      handleRestartBook,
      handleExitBook,
      handleJumpToBookInImmersive,
      activePageContent,
      activePageImageUrl,
      ambientBackdropUrl,
      cameraMotion,
      checkpointTargetPhrase,
      pageVocabSet,
      pageSfxCues,
      playbackSpeed,
      setPlaybackSpeed,
      activeSentenceIdx,
      activeWordIdx,
      isPlayingPage,
      isAudioActive,
      isPlayDisabled,
      activeVocab,
      setActiveVocab,
      showVocabPopover,
      setShowVocabPopover,
      showTranslations,
      setShowTranslations,
      isAudioMuted,
      setIsAudioMuted,
      isMusicEnabled,
      setIsMusicEnabled,
      activeSfxSentenceIdx,
      handlePlayAllSentences,
      handleTapSentence,
      handleTapVocab,
      playSentenceSfx,
      setSfxUrlOverride,
      pronStatus,
      isRecording,
      recordingTarget,
      checkpointPronResult,
      isCheckpointDrawerOpen,
      setIsCheckpointDrawerOpen,
      openCheckpointDrawer,
      shuffledOptions,
      selectedOption,
      setSelectedOption,
      emojiBurstKey,
      setEmojiBurstKey,
      wrongShakeKey,
      setWrongShakeKey,
      handleReadPageAloud,
      handleCheckpointSpeak,
      handleCompleteCurrentCheckpoint,
      getWordPronClass,
    }),
    [
      book,
      relatedBooks,
      isMobileLandscape,
      isLandscape,
      isNativeFullscreen,
      supportsNativeFullscreen,
      isImmersiveCinema,
      showHudInCinema,
      setShowHudInCinema,
      requestTrueBrowserFullscreen,
      enterImmersiveMode,
      exitImmersiveMode,
      pairMode,
      isStoryOnly,
      pairBadgeLabel,
      helperLangCode,
      selectedLang,
      availableLanguages,
      isMultiLangUnlocked,
      handleChangeLanguage,
      currentTranslation,
      totalPages,
      outroPage,
      readingMode,
      currentPage,
      completedCheckpoints,
      currentPagePron,
      hasReadCurrentPageAloud,
      isCurrentPageSolved,
      isCurrentPageGated,
      handleNextPage,
      handlePrevPage,
      handleStartInCinema,
      handleRestartBook,
      handleExitBook,
      handleJumpToBookInImmersive,
      activePageContent,
      activePageImageUrl,
      ambientBackdropUrl,
      cameraMotion,
      checkpointTargetPhrase,
      pageVocabSet,
      pageSfxCues,
      playbackSpeed,
      activeSentenceIdx,
      activeWordIdx,
      isPlayingPage,
      isAudioActive,
      isPlayDisabled,
      activeVocab,
      showVocabPopover,
      showTranslations,
      isAudioMuted,
      isMusicEnabled,
      activeSfxSentenceIdx,
      handlePlayAllSentences,
      handleTapSentence,
      handleTapVocab,
      playSentenceSfx,
      setSfxUrlOverride,
      pronStatus,
      isRecording,
      recordingTarget,
      checkpointPronResult,
      isCheckpointDrawerOpen,
      openCheckpointDrawer,
      shuffledOptions,
      selectedOption,
      emojiBurstKey,
      wrongShakeKey,
      handleReadPageAloud,
      handleCheckpointSpeak,
      handleCompleteCurrentCheckpoint,
      getWordPronClass,
    ],
  );

  return <BookContext.Provider value={value}>{children}</BookContext.Provider>;
}

export function useBook() {
  const ctx = useContext(BookContext);
  if (!ctx) {
    throw new Error("useBook must be used inside a BookProvider");
  }
  return ctx;
}