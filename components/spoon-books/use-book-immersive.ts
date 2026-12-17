// components/spoon-books/use-book-immersive.ts
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { playSfx } from "@/lib/sfx";
import { useIsMobileLandscape } from "./book-types";

const IMMERSIVE_NEXT_BOOK_KEY = "spoon_books_keep_immersive";

export function useBookImmersive() {
  const isMobileLandscape = useIsMobileLandscape();
  const [isLandscape, setIsLandscape] = useState<boolean>(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [supportsNativeFullscreen, setSupportsNativeFullscreen] =
    useState<boolean>(false);
  const [manualCinemaMode, setManualCinemaMode] = useState<boolean>(false);
  const [dismissedAutoLandscape, setDismissedAutoLandscape] =
    useState<boolean>(false);
  const [showHudInCinema, setShowHudInCinema] = useState<boolean>(true);
  const navigatingKeepImmersiveRef = useRef<boolean>(false);

  useEffect(() => {
    const rootEl = document.documentElement as any;
    setSupportsNativeFullscreen(
      Boolean(
        document.fullscreenEnabled ||
          (document as any).webkitFullscreenEnabled ||
          rootEl?.requestFullscreen ||
          rootEl?.webkitRequestFullscreen,
      ),
    );

    const checkLandscape = () => {
      const nextLandscape = window.innerWidth > window.innerHeight;
      setIsLandscape(nextLandscape);
      // Reset dismiss flag when rotating back to portrait so rotating sideways again re-enters cinema
      if (!nextLandscape) {
        setDismissedAutoLandscape(false);
      }
    };

    const syncFs = () => {
      const fsActive = Boolean(
        document.fullscreenElement ||
          (document as any).webkitFullscreenElement,
      );
      setIsNativeFullscreen(fsActive);
      if (fsActive) {
        setManualCinemaMode(true);
        setDismissedAutoLandscape(false);
      } else if (!navigatingKeepImmersiveRef.current) {
        setManualCinemaMode(false);
      }
    };

    checkLandscape();
    syncFs();

    // Only auto-resume Cinema Mode if user clicked "Play Next Story" from inside Cinema Mode
    try {
      if (window.sessionStorage.getItem(IMMERSIVE_NEXT_BOOK_KEY) === "1") {
        window.sessionStorage.removeItem(IMMERSIVE_NEXT_BOOK_KEY);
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

  // Cinema renders when: native fullscreen, manually toggled (works on iPhone portrait too!),
  // OR mobile rotated to landscape (unless explicitly exited)
  const isImmersiveCinema =
    isNativeFullscreen ||
    manualCinemaMode ||
    (isMobileLandscape && !dismissedAutoLandscape);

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
      if ((screen.orientation as any)?.lock) {
        await (screen.orientation as any).lock("landscape").catch(() => {});
      }
    } catch {
      // iOS Safari / blocked fullscreen: CSS full-viewport cinema mode still works cleanly
    }
  }, []);

  const enterImmersiveMode = useCallback(async () => {
    playSfx("tap");
    setDismissedAutoLandscape(false);
    setManualCinemaMode(true);
    setShowHudInCinema(true);
    await requestTrueBrowserFullscreen();
  }, [requestTrueBrowserFullscreen]);

  const exitImmersiveMode = useCallback(async () => {
    playSfx("tap");
    setManualCinemaMode(false);
    if (isMobileLandscape) {
      setDismissedAutoLandscape(true);
    }
    try {
      window.sessionStorage.removeItem(IMMERSIVE_NEXT_BOOK_KEY);
    } catch {}
    try {
      if ((screen.orientation as any)?.unlock) {
        (screen.orientation as any).unlock();
      }
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if ((document as any).webkitFullscreenElement) {
        await (document as any).webkitExitFullscreen?.();
      }
    } catch {}
  }, [isMobileLandscape]);

  const toggleCinemaFullscreen = useCallback(async () => {
    if (isImmersiveCinema) {
      await exitImmersiveMode();
    } else {
      await enterImmersiveMode();
    }
  }, [isImmersiveCinema, enterImmersiveMode, exitImmersiveMode]);

  /** Unlocks orientation & exits fullscreen cleanly when returning to Bookshelf. */
  const prepareExitToLibrary = useCallback(async () => {
    setManualCinemaMode(false);
    try {
      window.sessionStorage.removeItem(IMMERSIVE_NEXT_BOOK_KEY);
    } catch {}
    try {
      if ((screen.orientation as any)?.unlock) {
        (screen.orientation as any).unlock();
      }
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if ((document as any).webkitFullscreenElement) {
        await (document as any).webkitExitFullscreen?.();
      }
    } catch {}
  }, []);

  /** Keeps immersive cinema active when jumping straight to the next story from the Outro rail. */
  const prepareJumpToNextBook = useCallback(() => {
    navigatingKeepImmersiveRef.current = true;
    try {
      window.sessionStorage.setItem(IMMERSIVE_NEXT_BOOK_KEY, "1");
    } catch {}
    void requestTrueBrowserFullscreen();
  }, [requestTrueBrowserFullscreen]);

  return {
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
    toggleCinemaFullscreen,
    prepareExitToLibrary,
    prepareJumpToNextBook,
  };
}