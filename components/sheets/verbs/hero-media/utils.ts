export interface HeroMediaSlide {
  id: string;
  label: string;
  tense: string;
  verbBase: string;
  meaning: string;
  exampleTarget: string;
  exampleNative: string;
  imageUrl?: string;
  videoUrl?: string;
  isLoadingImage?: boolean;
  rows: Array<{ id: string; subject: string; conjugation: string }>;
  accentClass: string;
  accentTextClass: string;
}

export type StagePhase = "intro" | "playing" | "ended";
export type CaptionBeat = "all" | "focus" | "sentence";

export interface SentenceSegment {
  text: string;
  trailingPunct?: string;
  highlight: boolean;
}

export const MOTION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const INTRO_DURATION_MS = 1850;
export const IMAGE_PLAY_DURATION_MS = 5400;

export const primarySubject = (subject = "") => subject.split("/")[0].trim();

export const allSubjects = (subject = "") =>
  subject
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);

export const joinPhrase = (subject = "", conjugation = "") => {
  const primary = primarySubject(subject);
  if (!primary) return conjugation.trim();
  return `${primary}${/['’]$/.test(primary) ? "" : " "}${conjugation.trim()}`;
};

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Keeps apostrophes intact so "J'" + "ai" matches "J'ai". */
function cleanToken(str: string) {
  return str
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/^[«»“”".,!?;:()]+|[«»“”".,!?;:()]+$/g, "");
}

export function findMatchingRowIdx(
  rows: HeroMediaSlide["rows"],
  exampleTarget: string,
): number {
  const normExample = (exampleTarget || "").toLowerCase().replace(/’/g, "'");
  if (!normExample || rows.length === 0) return 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const conj = (r.conjugation || "").trim().toLowerCase().replace(/’/g, "'");
    if (!conj) continue;

    for (const rawSubj of allSubjects(r.subject)) {
      const subj = rawSubj.toLowerCase().replace(/’/g, "'");
      const joined = subj.endsWith("'") ? `${subj}${conj}` : `${subj} ${conj}`;
      const rx = new RegExp(
        `(?<![\\p{L}\\p{N}])${escapeRegExp(joined)}(?![\\p{L}\\p{N}])`,
        "iu",
      );
      if (rx.test(normExample)) return i;
    }
  }

  for (let i = 0; i < rows.length; i++) {
    const conj = (rows[i].conjugation || "").trim().toLowerCase().replace(/’/g, "'");
    if (!conj) continue;
    const rx = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(conj)}(?![\\p{L}\\p{N}])`,
      "iu",
    );
    if (rx.test(normExample)) return i;
  }

  return 0;
}

export function buildSentenceSegments(
  sentence: string,
  row?: HeroMediaSlide["rows"][number],
): SentenceSegment[] {
  const words = (sentence || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  if (!row) return words.map((w) => ({ text: w, highlight: false }));

  const normWords = words.map(cleanToken);
  const conj = cleanToken(row.conjugation || "");
  const subjects = allSubjects(row.subject).map(cleanToken).filter(Boolean);

  let start = -1;
  let len = 0;

  // 1. Exact subject + conjugation match ("J'ai", "Tu as", "Elle a", "Nous avons")
  for (const subj of subjects) {
    const joined = subj.endsWith("'") ? `${subj}${conj}` : `${subj} ${conj}`;
    const parts = joined.split(/\s+/).filter(Boolean);
    for (let i = 0; i <= normWords.length - parts.length; i++) {
      if (parts.every((p, offset) => normWords[i + offset] === p)) {
        start = i;
        len = parts.length;
        break;
      }
    }
    if (start >= 0) break;
  }

  // 2. Fallback: conjugated verb alone
  if (start < 0 && conj) {
    for (let i = 0; i < normWords.length; i++) {
      if (normWords[i] === conj) {
        start = i;
        len = 1;
        break;
      }
    }
  }

  if (start < 0) return words.map((w) => ({ text: w, highlight: false }));

  const segments: SentenceSegment[] = [];
  for (let i = 0; i < words.length; i++) {
    if (i === start) {
      const phraseWords = words.slice(start, start + len);
      const last = phraseWords[phraseWords.length - 1];
      const punctMatch = last.match(/^(.+?)([.,!?;:»”"…]+)$/);
      if (punctMatch && punctMatch[1] && punctMatch[2]) {
        phraseWords[phraseWords.length - 1] = punctMatch[1];
        segments.push({
          text: phraseWords.join(" "),
          trailingPunct: punctMatch[2],
          highlight: true,
        });
      } else {
        segments.push({ text: phraseWords.join(" "), highlight: true });
      }
      i += len - 1;
    } else {
      segments.push({ text: words[i], highlight: false });
    }
  }

  return segments;
}

export function beatFromProgress(progress: number): CaptionBeat {
  if (progress < 0.28) return "all";
  if (progress < 0.52) return "focus";
  return "sentence";
}