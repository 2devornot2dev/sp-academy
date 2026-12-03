

// lib/sfx/resolve-sfx-url.ts
export function getCdnBaseUrl(): string {
  let raw = (
    process.env.NEXT_PUBLIC_SFX_CDN_URL ||
    process.env.SFX_CDN_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");

  if (raw && !raw.startsWith("http://") && !raw.startsWith("https://")) {
    raw = `https://${raw}`;
  }
  return raw;
}

/**
 * Resolves a cached SFX S3 key to your CDN URL if configured,
 * otherwise returns null so the server can fall back to S3 presigning.
 */
export function getCdnSfxUrl(s3Key?: string | null): string | null {
  if (!s3Key) return null;
  if (s3Key.startsWith("http")) return s3Key;

  const cdnBase = getCdnBaseUrl();
  if (cdnBase && s3Key.startsWith("books/sfx/")) {
    return `${cdnBase}/${s3Key}`;
  }
  return null;
}

export function buildCharacterSfxPrompt(
  baseActionPrompt: string,
  characterSfxPrompt?: string | null,
): string {
  const styleTag = characterSfxPrompt?.trim()
    ? `${characterSfxPrompt.trim().replace(/[.,]+$/, "")}, `
    : "";
  return `${styleTag}${baseActionPrompt.trim().replace(/[.,]+$/, "")}, crisp one-shot sound effect, no speech, no voices, no music.`;
}

export function getCharacterSfxS3Key(
  characterSlug: string,
  category: string,
  slug: string,
): string {
  const safeChar = characterSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");
  return `books/sfx/characters/${safeChar || "default"}/${category}/${slug}.mp3`;
}