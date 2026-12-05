// components/spoon-books/use-book-immersive.ts
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { playSfx } from "@/lib/sfx";
import { useIsMobileLandscape } from "./book-types";

const IMMERSIVE_STORAGE_KEY = "spoon_books_immersive";

export function useBookImmersive() {
  const isMobileLandscape = useIsMobileLandscape();
  const [isLandscape, setIsLandscape] = useState<boolean>(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [manualCinemaMode, setManualCinemaMode] = useState<boolean>(false);
  const [showHudInCinema, setShowHudInCinema] = useState<boolean>(true);
  const navigatingKeepImmersiveRef = useRef<boolean>(false);

  useEffect(() => {
    const checkLandscape = () => {
      setIsLandscape(window.innerWidth > window.innerHeight);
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

  // Immersive layout ONLY renders when in native fullscreen OR when viewport is in landscape
  const isImmersiveCinema =
    isNativeFullscreen ||
    (isLandscape && (isMobileLandscape || manualCinemaMode));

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
      // Fallback if browser blocks
    }
  }, []);

  const enterImmersiveMode = useCallback(async () => {
    playSfx("tap");
    setManualCinemaMode(true);
    setShowHudInCinema(true);
    try {
      window.localStorage.setItem(IMMERSIVE_STORAGE_KEY, "1");
    } catch {}
    await requestTrueBrowserFullscreen();
  }, [requestTrueBrowserFullscreen]);

  const exitImmersiveMode = useCallback(async () => {
    playSfx("tap");
    setManualCinemaMode(false);
    try {
      window.localStorage.removeItem(IMMERSIVE_STORAGE_KEY);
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

  const toggleCinemaFullscreen = useCallback(async () => {
    if (!isNativeFullscreen) {
      await enterImmersiveMode();
    } else {
      await exitImmersiveMode();
    }
  }, [isNativeFullscreen, enterImmersiveMode, exitImmersiveMode]);

  /** Unlocks orientation & exits native fullscreen before going to /books, while keeping immersive memory. */
  const prepareExitToLibrary = useCallback(async () => {
    if (isImmersiveCinema) {
      navigatingKeepImmersiveRef.current = true;
      try {
        window.localStorage.setItem(IMMERSIVE_STORAGE_KEY, "1");
      } catch {}
    }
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
  }, [isImmersiveCinema]);

  /** Keeps immersive memory & fullscreen active when jumping directly to the next book. */
  const prepareJumpToNextBook = useCallback(() => {
    navigatingKeepImmersiveRef.current = true;
    try {
      window.localStorage.setItem(IMMERSIVE_STORAGE_KEY, "1");
    } catch {}
    void requestTrueBrowserFullscreen();
  }, [requestTrueBrowserFullscreen]);

  return {
    isMobileLandscape,
    isLandscape,
    isNativeFullscreen,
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