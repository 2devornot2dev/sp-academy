// lib/sfx.ts
export type SfxName =
  | "tap"
  | "correct"
  | "wrong"
  | "spark"
  | "round-clear"
  | "victory"
  | "heart-lost"
  | "notify"
  | "like"
  | "graduation";

const SFX_CONFIG: Record<
  SfxName,
  { src: string; volume: number; loop?: boolean }
> = {
  tap: { src: "/sfx/tap.mp3", volume: 0.25 },
  correct: { src: "/sfx/correct.mp3", volume: 0.4 },
  wrong: { src: "/sfx/wrong.mp3", volume: 0.35 },
  spark: { src: "/sfx/spark.mp3", volume: 0.4 },
  "round-clear": { src: "/sfx/round-clear.mp3", volume: 0.45 },
  victory: { src: "/sfx/victory.mp3", volume: 0.5 },
  "heart-lost": { src: "/sfx/heart-lost.mp3", volume: 0.4 },
  notify: { src: "/sfx/notify.mp3", volume: 0.35 },
  like: { src: "/sfx/like.mp3", volume: 0.4 },
  graduation: { src: "/sfx/graduation.mp3", volume: 0.45, loop: true },
};

const MUTE_STORAGE_KEY = "spoon-sfx-muted";
const audioCache = new Map<SfxName, HTMLAudioElement>();
let preloaded = false;
let pendingLoopUnlockCleanup: (() => void) | null = null;

export function isSfxMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setSfxMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? "1" : "0");
    if (muted) {
      audioCache.forEach((audio) => audio.pause());
    }
  } catch {
    // Ignore storage errors
  }
}

function getOrCreateAudio(name: SfxName): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  const existing = audioCache.get(name);
  if (existing) return existing;

  const cfg = SFX_CONFIG[name];
  const audio = new Audio(cfg.src);
  audio.preload = "auto";
  audio.volume = cfg.volume;
  audio.loop = Boolean(cfg.loop);
  audioCache.set(name, audio);
  return audio;
}

/**
 * Call once on mount in your layout or top-level provider to warm all MP3s in memory.
 */
export function preloadSfx(): void {
  if (typeof window === "undefined" || preloaded) return;
  preloaded = true;
  (Object.keys(SFX_CONFIG) as SfxName[]).forEach((name) => {
    const audio = getOrCreateAudio(name);
    audio?.load();
  });
}

/**
 * Plays a sound effect with 0ms delay. Independent of word/TTS audio.
 * For looping tracks like "graduation", automatically retries on first user gesture if autoplay was blocked.
 */
export function playSfx(
  name: SfxName,
  options?: { loop?: boolean; volume?: number }
): HTMLAudioElement | null {
  if (typeof window === "undefined" || isSfxMuted()) return null;

  try {
    const base = getOrCreateAudio(name);
    if (!base) return null;

    const shouldLoop = options?.loop ?? Boolean(SFX_CONFIG[name].loop);
    const targetVolume = options?.volume ?? SFX_CONFIG[name].volume;

    // Allow rapid overlapping pops on fast taps without cutting off previous tap
    if (name === "tap" && !base.paused) {
      const clone = base.cloneNode() as HTMLAudioElement;
      clone.volume = targetVolume;
      void clone.play().catch(() => {});
      return clone;
    }

    base.loop = shouldLoop;
    base.volume = targetVolume;

    // If it's a looping track and already playing, don't reset currentTime to 0
    if (!shouldLoop || base.paused) {
      base.currentTime = 0;
    }

    const playPromise = base.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Browser blocked autoplay on mount — unlock on first touch/click if looping track
        if (shouldLoop && !pendingLoopUnlockCleanup) {
          const unlock = () => {
            if (!isSfxMuted() && base.paused) {
              base.loop = true;
              void base.play().catch(() => {});
            }
            cleanup();
          };
          const cleanup = () => {
            window.removeEventListener("pointerdown", unlock);
            window.removeEventListener("keydown", unlock);
            pendingLoopUnlockCleanup = null;
          };
          pendingLoopUnlockCleanup = cleanup;
          window.addEventListener("pointerdown", unlock, { once: true });
          window.addEventListener("keydown", unlock, { once: true });
        }
      });
    }

    return base;
  } catch {
    return null;
  }
}

/**
 * Stops a currently playing sound effect or background loop (like "graduation").
 */
export function stopSfx(name: SfxName): void {
  if (typeof window === "undefined") return;
  if (name === "graduation" && pendingLoopUnlockCleanup) {
    pendingLoopUnlockCleanup();
  }
  const audio = audioCache.get(name);
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
}

/**
 * Adjusts volume of an active track (great for ducking background music while TTS/video plays).
 */
export function setSfxVolume(name: SfxName, volume: number): void {
  if (typeof window === "undefined") return;
  const audio = audioCache.get(name);
  if (audio) {
    audio.volume = Math.max(0, Math.min(1, volume));
  }
}