import React from "react";

export const baseName = (s = "") => s.replace(/\s*\([^)]*\)\s*$/, "");
export const groupName = (s = "") => s.match(/\(([^)]*)\)\s*$/)?.[1];
export const joinPhrase = (subject = "", conjugation = "") =>
  `${subject}${/['’]$/.test(subject) ? "" : " "}${conjugation}`.trim();

export const TABLE_THEMES = [
  {
    text: "text-blue-600 dark:text-sky-400",
    soft: "bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25",
    pill: "bg-sky-100 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300",
    chip: "bg-sky-100/85 text-blue-700 ring-1 ring-sky-200/80 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/30",
    endingPill:
      "border-sky-200 bg-white text-slate-900 dark:border-sky-500/30 dark:bg-zinc-950 dark:text-zinc-100",
    mediaAccent: "bg-blue-600",
    heroCard:
      "border-sky-200 border-b-sky-300 bg-white dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900",
    heroLeftBg:
      "bg-gradient-to-br from-sky-50/55 via-white to-white dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950",
    panel: "border-sky-200 dark:border-zinc-800",
    head: "bg-sky-50/75 dark:bg-zinc-950/70",
    highlight: "bg-sky-50 dark:bg-sky-950/40",
    cta: "border-blue-800 from-sky-400 to-blue-600",
  },
  {
    text: "text-purple-600 dark:text-purple-400",
    soft: "bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-500/15 dark:text-purple-300 dark:hover:bg-purple-500/25",
    pill: "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
    chip: "bg-purple-100/85 text-purple-700 ring-1 ring-purple-200/80 dark:bg-purple-500/20 dark:text-purple-300 dark:ring-purple-500/30",
    endingPill:
      "border-purple-200 bg-white text-slate-900 dark:border-purple-500/30 dark:bg-zinc-950 dark:text-zinc-100",
    mediaAccent: "bg-purple-600",
    heroCard:
      "border-purple-200 border-b-purple-300 bg-white dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900",
    heroLeftBg:
      "bg-gradient-to-br from-purple-50/55 via-white to-white dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950",
    panel: "border-purple-200 dark:border-zinc-800",
    head: "bg-purple-50/75 dark:bg-zinc-950/70",
    highlight: "bg-purple-50 dark:bg-purple-950/40",
    cta: "border-purple-900 from-violet-500 to-purple-600",
  },
] as const;

export type TableTheme = (typeof TABLE_THEMES)[number];

export interface EndingPill {
  subject: string;
  badge: string;
}

export function extractEndingsPills(
  verb: string,
  rows: Array<{ subject: string; conjugation: string }>,
  targetLangCode: string = "fr",
): EndingPill[] {
  const lang = (targetLangCode || "").slice(0, 2).toLowerCase();
  const cleanVerb = baseName(verb)
    .trim()
    .toLowerCase()
    .replace(/^to\s+/, "");

  // 1. ENGLISH target (fr->en, es->en)
  if (lang === "en") {
    return rows.slice(0, 3).map((r) => {
      const subj = (r.subject || "").trim();
      const conj = (r.conjugation || "").trim();
      const conjLow = conj.toLowerCase();
      if (
        cleanVerb.length >= 2 &&
        !conj.includes(" ") &&
        conjLow !== cleanVerb &&
        conjLow.startsWith(cleanVerb)
      ) {
        return { subject: subj, badge: `-${conj.slice(cleanVerb.length)}` };
      }
      return { subject: subj, badge: conj };
    });
  }

  // 2. FRENCH & SPANISH targets (en->fr, es->fr, en->es, fr->es)
  const infinitiveRegex = lang === "es" ? /(ar|er|ir)$/i : /(er|ir|re)$/i;

  const baseStem =
    cleanVerb.length > 3 && infinitiveRegex.test(cleanVerb)
      ? cleanVerb.slice(0, -2)
      : "";

  const matchesStem =
    baseStem.length >= 2 &&
    rows.length > 0 &&
    rows.every((r) => {
      const conj = (r.conjugation || "").trim();
      return (
        conj &&
        !conj.includes(" ") &&
        !/['’]/.test(conj) &&
        conj.toLowerCase().startsWith(baseStem)
      );
    });

  return rows.slice(0, 3).map((r) => {
    const subj = (r.subject || "").trim();
    const conj = (r.conjugation || "").trim();
    if (matchesStem && conj.length > baseStem.length) {
      return { subject: subj, badge: `-${conj.slice(baseStem.length)}` };
    }
    return { subject: subj, badge: conj };
  });
}

const COMMON_PRONOUNS = new Set([
  "je",
  "j'",
  "tu",
  "il",
  "elle",
  "on",
  "nous",
  "vous",
  "ils",
  "elles",
]);

export function renderFormattedCopy(
  text: string,
  theme: TableTheme,
  targetTokens: Set<string>,
): React.ReactNode {
  const rx = /([“"«])([^”"»]+)([”"»])/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = rx.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const inner = match[2];
    const before = text.slice(Math.max(0, match.index - 28), match.index);
    const trimmedInner = inner.replace(/[.,!?;:]+$/, "");
    const trailingPunct = inner.slice(trimmedInner.length);
    const keepPunctInside = trailingPunct === "?" || trailingPunct === "!";
    const chipText = keepPunctInside ? inner : trimmedInner;
    const afterPunct = keepPunctInside ? "" : trailingPunct;

    const normWords = trimmedInner
      .toLowerCase()
      .replace(/’/g, "'")
      .split(/\s+/)
      .filter(Boolean);

    const looksEnglish =
      /\(\s*$/.test(before) ||
      /(?:for|means?|meaning|asks?(?:\s+a\s+friend)?|translation)\s+$/i.test(
        before,
      );

    const hasTargetCue =
      /[àâäéèêëîïôöùûüçñáíóú¿¡]/i.test(trimmedInner) ||
      normWords.some((w) => targetTokens.has(w) || COMMON_PRONOUNS.has(w)) ||
      /(?:say|write|use|becomes?|try|with|hear|pronounce)\s+$/i.test(before);

    if (!looksEnglish && hasTargetCue) {
      nodes.push(
        <React.Fragment key={`q-${key++}`}>
          <span
            className={`mx-0.5 inline-block rounded-md px-1.5 py-[0.5px] font-serif font-bold italic leading-snug ${theme.chip}`}
          >
            {chipText}
          </span>
          {afterPunct}
        </React.Fragment>,
      );
    } else {
      nodes.push(
        <span
          key={`g-${key++}`}
          className="font-normal italic text-slate-500 dark:text-zinc-400"
        >
          “{inner}”
        </span>,
      );
    }

    lastIndex = rx.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}