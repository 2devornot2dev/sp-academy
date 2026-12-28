// components/sheets/verbs/verb-page1-tables.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Ear,
  Lock,
  Mic,
  PencilLine,
  Volume2,
} from "lucide-react";
import {
  useSheet,
  useSheetHeardRows,
  markSheetRowHeard,
} from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { getPresignedUrls } from "@/app/actions/s3";
import { resolveEndingPattern } from "./verb-ending-patterns";
import { VerbHeroMedia, type HeroMediaSlide } from "./verb-hero-media";
import { buildSentenceSegments, findMatchingRowIdx } from "./hero-media/utils";

const baseName = (s = "") => s.replace(/\s*\([^)]*\)\s*$/, "");
const groupName = (s = "") => s.match(/\(([^)]*)\)\s*$/)?.[1];
const joinPhrase = (subject = "", conjugation = "") =>
  `${subject}${/['’]$/.test(subject) ? "" : " "}${conjugation}`.trim();

function extractEndingsPills(
  verb: string,
  rows: Array<{ subject: string; conjugation: string }>,
  targetLangCode: string = "fr",
): Array<{ subject: string; badge: string }> {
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

const THEMES = [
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

type Theme = (typeof THEMES)[number];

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

function renderFormattedCopy(
  text: string,
  theme: Theme,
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

const KEY_BITS =
  /((?<!\p{L})'(?=\S).+?(?<=\S)'(?!\p{L})|(?<!\p{L})-\p{L}+|\([^)]*\))/gu;

type Tip = { kind: "spelling" | "sound"; label: string; text: string };

function TipStrip({ tips, theme }: { tips: Tip[]; theme: Theme }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);

  const count = tips.length;
  if (count === 0) return null;

  const current = index % count;
  const go = (i: number) => setIndex((i + count) % count);
  const arrow =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 shadow-2xs transition hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:text-white";

  return (
    <div
      aria-roledescription="carousel"
      aria-label="Verb endings and sound tips"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touchX ?? 0);
        if (touchX !== null && Math.abs(dx) > 40)
          go(current + (dx < 0 ? 1 : -1));
        setTouchX(null);
      }}
      className={`border-t border-slate-100 px-3.5 py-2.5 sm:px-4 dark:border-zinc-800 ${theme.head}`}
    >
      <style>{`@keyframes tip-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>

      <div className="flex items-center gap-2 sm:gap-3">
        {count > 1 && (
          <button
            type="button"
            onClick={() => go(current - 1)}
            className={arrow}
            aria-label="Previous tip"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        <div className="grid min-w-0 flex-1">
          {tips.map((tip, i) => {
            const Icon = tip.kind === "sound" ? Ear : PencilLine;
            const active = i === current;
            return (
              <div
                key={i}
                aria-hidden={!active}
                className={`col-start-1 row-start-1 flex min-h-[38px] flex-col justify-center gap-0.5 text-center transition duration-300 ${
                  active ? "opacity-100" : "invisible translate-x-3 opacity-0"
                }`}
              >
                <span
                  className={`flex items-center justify-center gap-1 text-[10px] font-black tracking-widest uppercase ${theme.text}`}
                >
                  <Icon className="h-3 w-3" />
                  {tip.label}
                </span>
                <p className="text-balance text-xs font-bold leading-snug text-slate-800 sm:text-[13px] dark:text-zinc-200">
                  {tip.text.split(KEY_BITS).map((part, j) =>
                    j % 2 ? (
                      <span key={j} className={`font-black ${theme.text}`}>
                        {part}
                      </span>
                    ) : (
                      part
                    ),
                  )}
                </p>
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <button
            type="button"
            onClick={() => go(current + 1)}
            className={arrow}
            aria-label="Next tip"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {count > 1 && (
        <div className="mt-1 flex justify-center gap-1.5">
          {tips.map((tip, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              className="py-0.5"
              aria-label={`Show ${tip.label}`}
              aria-current={i === current}
            >
              <span
                className={`block h-1.5 overflow-hidden rounded-full bg-slate-300/60 transition-all dark:bg-zinc-700 ${
                  i === current ? "w-8" : "w-3.5"
                } ${theme.text}`}
              >
                {i === current && (
                  <span
                    onAnimationEnd={() => go(current + 1)}
                    style={{
                      animationPlayState: paused ? "paused" : "running",
                    }}
                    className="block h-full origin-left rounded-full bg-current motion-safe:animate-[tip-fill_7s_linear_forwards]"
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function VerbPage1Tables() {
  const {
    sheet,
    targetLangCode,
    verbIntros,
    activeTouch,
    isTouch1Only,
    isTouch2Only,
    tables,
    setActiveTab,
    highlightedRowId,
    rowScores,
    openTryModal,
    playRowAudio,
    speakText,
  } = useSheet();

  const isPartialTouch = isTouch1Only || isTouch2Only;
  const [viewIdx, setViewIdx] = useState(activeTouch === 2 ? 1 : 0);
  const [lastTappedRowId, setLastTappedRowId] = useState<string | null>(null);
  const clickedRowIds = useSheetHeardRows(sheet.id);
  const conjugationsRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const scrollRowIntoView = (rowId: string) => {
    rowRefs.current[rowId]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  };

  const scrollConjugationsIntoView = () => {
    conjugationsRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const markRowClicked = (rowId: string) => {
    setLastTappedRowId(rowId);
    markSheetRowHeard(sheet.id, rowId);
    scrollRowIntoView(rowId);
  };

  useEffect(() => {
    if (!highlightedRowId) return;
    scrollRowIntoView(highlightedRowId);
  }, [highlightedRowId]);

  const isTableHeard = (t: (typeof tables)[number]) => {
    const tRows = t.rows || [];
    return (
      tRows.length === 0 ||
      tRows.every((r) =>
        Boolean(clickedRowIds[r.id] || typeof rowScores[r.id] === "number"),
      )
    );
  };

  const effectiveViewIdx = isTouch1Only
    ? 0
    : isTouch2Only
      ? Math.min(1, Math.max(0, tables.length - 1))
      : viewIdx;

  useEffect(() => {
    setLastTappedRowId(null);
  }, [effectiveViewIdx]);

  const [seenHighlight, setSeenHighlight] = useState<typeof highlightedRowId>();
  if (!isPartialTouch && highlightedRowId !== seenHighlight) {
    setSeenHighlight(highlightedRowId);
    const i = tables.findIndex((t) =>
      t.rows?.some((r) => r.id === highlightedRowId),
    );
    if (i >= 0) setViewIdx(i);
  }

  const verbImages = ((sheet.content as any)?.verbImages ?? {}) as Record<
    string,
    string
  >;
  const verbVideos = ((sheet.content as any)?.verbVideos ?? {}) as Record<
    string,
    string
  >;
  const mediaKeys = [
    ...verbIntros.map((i) => (i as any).imageKey),
    ...verbIntros.map((i) => (i as any).videoKey),
    ...Object.values(verbImages),
    ...Object.values(verbVideos),
  ].filter((k): k is string => typeof k === "string" && k !== "");
  const mediaKeyList = Array.from(new Set(mediaKeys)).join("\n");

  const [signed, setSigned] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    const keys = mediaKeyList
      .split("\n")
      .filter((k) => k && !/^https?:/.test(k));
    if (keys.length === 0) return;
    let cancelled = false;
    getPresignedUrls(keys)
      .then((res) => {
        if (!cancelled) setSigned(res || {});
      })
      .catch((err) => {
        console.error("Could not sign verb media", err);
        if (!cancelled) setSigned({});
      });
    return () => {
      cancelled = true;
    };
  }, [mediaKeyList]);

  const resolveUrl = (key?: string): string | undefined =>
    !key ? undefined : /^https?:/.test(key) ? key : signed?.[key];

  const visibleTables = useMemo(() => {
    if (isTouch1Only) return [tables[0]].filter(Boolean);
    if (isTouch2Only)
      return [tables[Math.min(1, Math.max(0, tables.length - 1))]].filter(
        Boolean,
      );
    return tables;
  }, [isTouch1Only, isTouch2Only, tables]);

  const heroSlides: HeroMediaSlide[] = useMemo(() => {
    return visibleTables.map((tbl, localIdx) => {
      const globalIdx = tables.findIndex((t) => t.id === tbl.id);
      const tIdx = globalIdx >= 0 ? globalIdx : localIdx;
      const th = THEMES[tIdx % THEMES.length];
      const vBase = baseName(tbl.verb);
      const exactIdx = verbIntros.findIndex(
        (i) => i.verb.toLowerCase() === tbl.verb.toLowerCase(),
      );
      const introIdx = exactIdx >= 0 ? exactIdx : verbIntros[tIdx] ? tIdx : 0;
      const intro = verbIntros[introIdx];

      const imgKey: string | undefined =
        (intro as any)?.imageKey ||
        verbImages[tbl.verb] ||
        verbImages[intro?.verb ?? ""] ||
        Object.values(verbImages)[tIdx];

      const vidKey: string | undefined =
        (intro as any)?.videoKey ||
        verbVideos[tbl.verb] ||
        verbVideos[intro?.verb ?? ""] ||
        Object.values(verbVideos)[tIdx];

      const exTarget =
        intro?.exampleTarget ||
        (tbl as any).exampleSentence ||
        joinPhrase(tbl.rows?.[0]?.subject, tbl.rows?.[0]?.conjugation);
      const exNative =
        intro?.exampleNative ||
        (tbl as any).exampleTranslation ||
        tbl.rows?.[0]?.translation ||
        "";

      const grp = groupName(tbl.verb);
      const label = grp || (tIdx === 0 ? "Singulier" : "Pluriel");

      return {
        id: tbl.id,
        label,
        tense: tbl.tense || "Présent",
        verbBase: vBase,
        meaning: baseName(tbl.meaning || intro?.meaning || ""),
        exampleTarget: exTarget,
        exampleNative: exNative,
        imageUrl: resolveUrl(imgKey),
        videoUrl: resolveUrl(vidKey),
        isLoadingImage: Boolean(imgKey && signed === null),
        rows: (tbl.rows || []).map((r) => ({
          id: r.id,
          subject: r.subject,
          conjugation: r.conjugation,
        })),
        accentClass: th.mediaAccent,
        accentTextClass: th.text,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleTables, tables, verbIntros, verbImages, verbVideos, signed]);

  const table = tables[effectiveViewIdx] || tables[0];
  const rows = table?.rows || [];

  const targetTokens = useMemo(() => {
    const tokens = new Set<string>();
    if (table) {
      const v = baseName(table.verb).toLowerCase().replace(/’/g, "'");
      if (v) tokens.add(v);
    }
    for (const r of rows) {
      const conj = (r.conjugation || "").toLowerCase().replace(/’/g, "'");
      if (conj) tokens.add(conj);
      for (const s of (r.subject || "").split("/")) {
        const subj = s.trim().toLowerCase().replace(/’/g, "'");
        if (!subj) continue;
        tokens.add(subj);
        if (conj)
          tokens.add(subj.endsWith("'") ? `${subj}${conj}` : `${subj} ${conj}`);
      }
    }
    return tokens;
  }, [table, rows]);

  if (!table) return null;

  const activeSlideIdx = Math.max(
    0,
    heroSlides.findIndex((s) => s.id === table.id),
  );
  const activeSlide = heroSlides[activeSlideIdx];
  const hasMedia = Boolean(
    activeSlide?.imageUrl ||
      activeSlide?.videoUrl ||
      activeSlide?.isLoadingImage,
  );

  const theme = THEMES[effectiveViewIdx % THEMES.length];
  const verb = baseName(table.verb);
  const meaning = baseName(
    table.meaning ||
      verbIntros.find((i) => baseName(i.verb) === verb)?.meaning ||
      "",
  );
  const exactIdx = verbIntros.findIndex(
    (i) => i.verb.toLowerCase() === table.verb.toLowerCase(),
  );
  const introIdx =
    exactIdx >= 0
      ? exactIdx
      : verbIntros[effectiveViewIdx]
        ? effectiveViewIdx
        : 0;
  const intro = verbIntros[introIdx];

  const endingsPills = extractEndingsPills(verb, rows, targetLangCode);

  const pattern = resolveEndingPattern(table, intro, targetLangCode);
  const rules = pattern?.rules.slice(0, 3) ?? [];
  const tips: Tip[] = [
    ...rules.map((text, i) => ({
      kind: "spelling" as const,
      label: `Verb Endings • ${i + 1} of ${rules.length}`,
      text,
    })),
    ...(pattern?.earTrick
      ? [
          {
            kind: "sound" as const,
            label: "Sound Shortcut",
            text: pattern.earTrick,
          },
        ]
      : []),
  ];

  const example = activeSlide?.exampleTarget || "";
  const exampleNative = activeSlide?.exampleNative || "";
  const exampleMatchIdx = findMatchingRowIdx(rows, example);
  const exampleSegments = buildSentenceSegments(example, rows[exampleMatchIdx]);
  const syncedRowId = highlightedRowId || lastTappedRowId;

  const whenToUseText =
    intro?.whenToUse ||
    `Use “${verb}”${meaning ? ` (“${meaning}”)` : ""} to build core everyday sentences in ${sheet.targetLanguage}.`;

  const heardRowCount = rows.filter((r) =>
    Boolean(clickedRowIds[r.id] || typeof rowScores[r.id] === "number"),
  ).length;
  const remainingCount = Math.max(0, rows.length - heardRowCount);
  const allRowsClicked = rows.length === 0 || heardRowCount >= rows.length;

  const isLast = effectiveViewIdx >= tables.length - 1;
  const tabLabel = (t: (typeof tables)[number]) =>
    tables.every((x) => baseName(x.verb) === baseName(t.verb))
      ? (groupName(t.verb) ?? t.verb)
      : t.verb;

  return (
    <div className="flex flex-col gap-3 p-3 sm:gap-4 sm:p-5 md:h-full">
      {/* SINGULAR / PLURAL SWITCH (Complete Sheet only) */}
      {!isPartialTouch && tables.length > 1 && (
        <div
          role="tablist"
          className="flex shrink-0 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-zinc-950"
        >
          {tables.map((t, i) => {
            const active = i === effectiveViewIdx;
            const completed = isTableHeard(t);
            const unlocked =
              i <= effectiveViewIdx || tables.slice(0, i).every(isTableHeard);

            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                disabled={!unlocked}
                aria-selected={active}
                title={
                  unlocked
                    ? undefined
                    : `Listen to all words in ${tabLabel(tables[i - 1])} first`
                }
                onClick={() => {
                  if (unlocked) setViewIdx(i);
                }}
                className={`flex flex-1 flex-wrap items-center justify-center gap-x-2 rounded-xl px-2.5 py-1.5 transition sm:px-3 ${
                  active
                    ? "bg-white shadow-sm dark:bg-zinc-800"
                    : unlocked
                      ? "hover:bg-white/60 dark:hover:bg-zinc-800/60"
                      : "cursor-not-allowed opacity-55"
                }`}
              >
                {!unlocked ? (
                  <Lock className="h-3 w-3 shrink-0 text-slate-400 dark:text-zinc-500" />
                ) : completed ? (
                  <Check className="h-3.5 w-3.5 shrink-0 stroke-[3] text-emerald-600 dark:text-emerald-400" />
                ) : null}
                <span
                  className={`text-xs font-black capitalize sm:text-sm ${
                    active
                      ? THEMES[i % THEMES.length].text
                      : "text-slate-600 dark:text-zinc-300"
                  }`}
                >
                  {tabLabel(t)}
                </span>
                <span className="hidden text-[11px] font-semibold text-slate-400 sm:inline dark:text-zinc-500">
                  {t.rows?.map((r) => r.subject).join(" · ")}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <Reveal
        key={table.id}
        y={10}
        delay={0.04}
        className="flex min-h-0 flex-1 flex-col gap-3 sm:gap-4"
      >
        {/* HERO: Clean Left (Verb + Endings Pills + 1 Example) | Video Right */}
        <div
          className={`grid shrink-0 overflow-hidden rounded-3xl border-2 border-b-[4px] shadow-xs sm:min-h-[280px] sm:grid-cols-12 ${theme.heroCard}`}
        >
          <div
            className={`flex min-h-0 min-w-0 flex-col justify-between p-3.5 sm:p-5 ${
              hasMedia ? "sm:col-span-6" : "sm:col-span-12"
            } ${theme.heroLeftBg}`}
          >
            <div className="space-y-2.5 sm:space-y-3">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h2
                  className={`font-serif text-3xl font-black italic tracking-tight sm:text-4xl sm:leading-none ${theme.text}`}
                >
                  {verb}
                </h2>
                {meaning && (
                  <span className="text-sm font-semibold italic text-slate-400 sm:text-base dark:text-zinc-400">
                    {meaning}
                  </span>
                )}
                <span
                  className={`self-center rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase ${theme.pill}`}
                >
                  {isTouch1Only
                    ? "Singulars"
                    : isTouch2Only
                      ? "Plurals"
                      : table.tense || "Présent"}
                </span>
              </div>

              {/* Concise 2-line max usage summary */}
              <p className="line-clamp-2 text-sm font-medium leading-relaxed text-slate-600 dark:text-zinc-300">
                {renderFormattedCopy(whenToUseText, theme, targetTokens)}
              </p>

              {/* Scannable Endings Pills (wraps cleanly on mobile instead of clipping) */}
              {endingsPills.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 sm:gap-2">
                  {endingsPills.map((ep, i) => (
                    <div
                      key={i}
                      className={`inline-flex shrink-0 items-baseline gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1 shadow-2xs sm:px-3 sm:py-1.5 ${theme.endingPill}`}
                    >
                      <span className="font-serif text-xs font-bold text-slate-500 sm:text-base dark:text-zinc-400">
                        {ep.subject}
                      </span>
                      <span
                        className={`font-mono text-sm font-black sm:text-lg ${theme.text}`}
                      >
                        {ep.badge}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => speakText(example)}
              className="group/ex mt-2.5 flex w-full items-center gap-3 border-t border-slate-200/80 pt-2.5 text-left transition sm:mt-3 sm:pt-3 dark:border-zinc-800"
              title="Hear example"
              aria-label="Hear example"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition group-hover/ex:scale-105 ${theme.soft}`}
              >
                <Volume2 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-serif text-base font-bold leading-snug text-slate-900 sm:text-lg dark:text-zinc-100">
                  “
                  {exampleSegments.map((seg, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && " "}
                      {seg.highlight ? (
                        <span className={`font-black italic ${theme.text}`}>
                          {seg.text}
                        </span>
                      ) : (
                        seg.text
                      )}
                      {seg.trailingPunct}
                    </React.Fragment>
                  ))}
                  ”
                </p>
                <p className="truncate text-xs font-medium text-slate-500 sm:text-sm dark:text-zinc-400">
                  {exampleNative}
                </p>
              </div>
            </button>
          </div>

          {hasMedia && (
            <div className="relative min-h-0 min-w-0 overflow-hidden border-t border-slate-200/80 sm:col-span-6 sm:border-t-0 sm:border-l dark:border-zinc-800">
             <VerbHeroMedia
                slides={heroSlides}
                activeSlideIdx={activeSlideIdx}
                syncedRowId={syncedRowId}
                onSpeakText={speakText}
                onMediaEnded={() => {
                  if (
                    typeof window !== "undefined" &&
                    window.innerWidth < 768 &&
                    !allRowsClicked
                  ) {
                    window.setTimeout(() => {
                      conjugationsRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "end",
                      });
                    }, 250);
                  }
                }}
              />
            </div>
          )}
        </div>

        {/* UNIFIED CONJUGATIONS + VERB ENDINGS CARD */}
        <div
          ref={conjugationsRef}
          className={`flex min-h-0 flex-1 scroll-mt-3 scroll-mb-28 flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-2xs sm:rounded-3xl dark:bg-zinc-900 ${theme.panel}`}
        >
          <div
            onClick={scrollConjugationsIntoView}
            className={`flex shrink-0 cursor-pointer flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 md:cursor-default dark:border-zinc-800 ${theme.head}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black tracking-wider text-slate-700 uppercase sm:text-[11px] dark:text-zinc-200">
                {allRowsClicked ? (
                  <>
                    <span className="md:hidden">
                      {isPartialTouch || isLast
                        ? "All words heard — tap Drills below!"
                        : "All words heard — ready for Plurals!"}
                    </span>
                    <span className="hidden md:inline">
                      All words heard — ready to continue!
                    </span>
                  </>
                ) : (
                  <>
                    <span className="md:hidden">
                      {isPartialTouch || isLast
                        ? "Tap each word below to listen"
                        : "Tap each word below to unlock Plurals"}
                    </span>
                    <span className="hidden md:inline">
                      Tap each word below to unlock Next
                    </span>
                  </>
                )}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black transition ${
                  allRowsClicked
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                }`}
              >
                {allRowsClicked ? (
                  <Check className="h-3 w-3 stroke-[3]" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
                <span>
                  {heardRowCount}/{rows.length} heard
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                scrollConjugationsIntoView();
                speakText(
                  rows.map((r) => `${r.subject} ${r.conjugation}`).join(". "),
                );
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black transition ${theme.soft}`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              Play all
            </button>
          </div>

          <div className="flex flex-1 flex-col divide-y divide-slate-100 dark:divide-zinc-800">
            {rows.map((row) => {
              const score = rowScores[row.id];
              const phrase = joinPhrase(row.subject, row.conjugation);
              const passed = typeof score === "number" && score >= 80;
              const isHeard = Boolean(
                clickedRowIds[row.id] || typeof score === "number",
              );
              const isSelected = syncedRowId === row.id;

              return (
                <div
                  key={row.id}
                  ref={(el) => {
                    rowRefs.current[row.id] = el;
                  }}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    markRowClicked(row.id);
                    void playRowAudio(row, phrase);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      markRowClicked(row.id);
                      void playRowAudio(row, phrase);
                    }
                  }}
                  className={`grid min-h-[54px] flex-1 scroll-mb-28 cursor-pointer grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 transition sm:grid-cols-[84px_112px_1fr_auto] sm:gap-4 sm:py-0 ${
                    isSelected
                      ? theme.highlight
                      : isHeard
                        ? "bg-emerald-50/25 hover:bg-emerald-50/45 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/35"
                        : "hover:bg-slate-50/80 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <div className="min-w-0 sm:hidden">
                    <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                      <span className="font-serif text-sm font-medium text-slate-500 dark:text-zinc-400">
                        {row.subject}
                      </span>
                      <span
                        className={`font-serif text-lg font-black italic ${theme.text}`}
                      >
                        {row.conjugation}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-400 dark:text-zinc-500">
                      {row.translation}
                    </p>
                  </div>

                  <span className="hidden text-right font-serif text-lg font-medium text-slate-500 sm:block dark:text-zinc-400">
                    {row.subject}
                  </span>
                  <span
                    className={`hidden font-serif text-2xl font-black italic sm:block ${theme.text}`}
                  >
                    {row.conjugation}
                  </span>
                  <span className="hidden truncate border-l border-slate-200/80 pl-4 text-sm font-semibold text-slate-500 sm:block dark:border-zinc-800 dark:text-zinc-400">
                    {row.translation}
                  </span>

                  <div className="flex shrink-0 items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markRowClicked(row.id);
                        void playRowAudio(row, phrase);
                      }}
                      className={`relative flex h-9 w-9 items-center justify-center rounded-full transition ${
                        isHeard
                          ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:hover:bg-emerald-500/30"
                          : `${theme.soft} ring-2 ring-amber-300/70 dark:ring-amber-500/50`
                      }`}
                      title={`Hear "${phrase}"`}
                      aria-label={`Hear ${phrase}`}
                    >
                      <Volume2 className="h-4 w-4" />
                      {isHeard ? (
                        <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-zinc-900">
                          <Check className="h-2 w-2 stroke-[4]" />
                        </span>
                      ) : (
                        <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 animate-pulse rounded-full bg-amber-400 ring-2 ring-white dark:ring-zinc-900" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markRowClicked(row.id);
                        openTryModal(row, table.verb, table.tense || "Présent");
                      }}
                      className={`inline-flex h-9 w-[72px] items-center justify-center gap-1 rounded-full border text-xs font-black transition ${
                        passed
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-700"
                      }`}
                    >
                      <Mic className="h-3.5 w-3.5" />
                      {typeof score === "number" ? `${score}%` : "Try"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <TipStrip tips={tips} theme={theme} />
        </div>
      </Reveal>

      {/* FOOTER (Hidden on mobile when it's just Next: Drills — handled by bottom dock) */}
      <div
        className={`${
          isPartialTouch || isLast ? "hidden md:flex" : "flex"
        } shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3`}
      >
        <div className="flex items-center justify-between gap-2 sm:justify-start">
          {!isPartialTouch && effectiveViewIdx > 0 && (
            <button
              type="button"
              onClick={() => setViewIdx(effectiveViewIdx - 1)}
              className="inline-flex items-center gap-1.5 text-xs font-black text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="capitalize">
                {tabLabel(tables[effectiveViewIdx - 1])}
              </span>
            </button>
          )}

          {!allRowsClicked && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Tap {remainingCount} more word
                {remainingCount === 1 ? "" : "s"} to continue
              </span>
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!allRowsClicked}
          onClick={() => {
            if (!allRowsClicked) return;
            if (isPartialTouch || isLast) {
              setActiveTab("PAGE_2");
            } else {
              setViewIdx(effectiveViewIdx + 1);
            }
          }}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-6 py-2.5 text-xs font-black whitespace-nowrap shadow-sm transition sm:w-auto ${
            allRowsClicked
              ? `bg-gradient-to-b text-white hover:brightness-105 active:translate-y-0.5 active:border-b-0 ${theme.cta}`
              : "cursor-not-allowed border-slate-300 bg-slate-200 text-slate-400 shadow-none dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-500"
          }`}
        >
          {!allRowsClicked && <Lock className="h-3.5 w-3.5" />}
          <span>
            {isPartialTouch || isLast ? (
              "Next: Drills"
            ) : (
              <>
                Next:{" "}
                <span className="capitalize">
                  {tabLabel(tables[effectiveViewIdx + 1])}
                </span>
              </>
            )}
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}