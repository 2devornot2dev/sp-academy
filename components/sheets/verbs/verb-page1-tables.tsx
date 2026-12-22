// components/sheets/verbs/verb-page1-tables.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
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
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { getPresignedUrls } from "@/app/actions/s3";
import { resolveEndingPattern } from "./verb-ending-patterns";
import { VerbHeroMedia, type HeroMediaSlide } from "./verb-hero-media";

// "avoir (Singulier)" -> "avoir" + "Singulier"
const baseName = (s = "") => s.replace(/\s*\([^)]*\)\s*$/, "");
const groupName = (s = "") => s.match(/\(([^)]*)\)\s*$/)?.[1];
// No space after elisions: J'ai
const joinPhrase = (subject = "", conjugation = "") =>
  `${subject}${/['’]$/.test(subject) ? "" : " "}${conjugation}`.trim();

const HERO_ART_MASK =
  "sm:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.8)_16%,black_32%)] sm:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.8)_16%,black_32%)]";

const THEMES = [
  {
    text: "text-blue-600",
    soft: "bg-blue-50 text-blue-600 hover:bg-blue-100",
    pill: "bg-sky-100 text-blue-700",
    accentBar: "bg-sky-400",
    accentText: "text-sky-200",
    heroCard:
      "border-sky-200/90 border-b-sky-300 bg-gradient-to-br from-sky-50/90 via-white to-blue-50/40",
    heroEdgeFade: "from-sky-50/90 via-sky-50/20 to-transparent",
    panel: "border-sky-200",
    head: "bg-sky-50/70",
    highlight: "bg-sky-50",
    cta: "border-blue-800 from-sky-400 to-blue-600",
  },
  {
    text: "text-purple-600",
    soft: "bg-purple-50 text-purple-600 hover:bg-purple-100",
    pill: "bg-purple-100 text-purple-700",
    accentBar: "bg-purple-400",
    accentText: "text-purple-200",
    heroCard:
      "border-purple-200/90 border-b-purple-300 bg-gradient-to-br from-purple-50/90 via-white to-violet-50/40",
    heroEdgeFade: "from-purple-50/90 via-purple-50/20 to-transparent",
    panel: "border-purple-200",
    head: "bg-purple-50/70",
    highlight: "bg-purple-50",
    cta: "border-purple-900 from-violet-500 to-purple-600",
  },
] as const;

const KEY_BITS =
  /((?<!\p{L})'(?=\S).+?(?<=\S)'(?!\p{L})|(?<!\p{L})-\p{L}+|\([^)]*\))/gu;

type Tip = { kind: "spelling" | "sound"; label: string; text: string };

function TipCarousel({
  tips,
  theme,
}: {
  tips: Tip[];
  theme: (typeof THEMES)[number];
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);

  const count = tips.length;
  if (count === 0) return null;

  const current = index % count;
  const go = (i: number) => setIndex((i + count) % count);
  const arrow =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm transition hover:text-slate-900 sm:h-9 sm:w-9";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Spelling and sound tips"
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
      className={`shrink-0 rounded-2xl px-2.5 pt-2.5 pb-2 sm:rounded-3xl sm:px-4 sm:pt-3 sm:pb-2.5 ${theme.head}`}
    >
      <style>{`@keyframes tip-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>

      <div className="flex items-center gap-1.5 sm:gap-3">
        {count > 1 && (
          <button
            type="button"
            onClick={() => go(current - 1)}
            className={arrow}
            aria-label="Previous tip"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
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
                className={`col-start-1 row-start-1 flex min-h-[54px] flex-col justify-center gap-1 text-center transition duration-300 sm:min-h-[68px] sm:gap-1.5 ${
                  active ? "opacity-100" : "invisible translate-x-3 opacity-0"
                }`}
              >
                <span
                  className={`flex items-center justify-center gap-1 text-[10px] font-black tracking-widest uppercase sm:gap-1.5 sm:text-[11px] ${theme.text}`}
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {tip.label}
                </span>
                <p className="text-balance text-xs font-bold leading-snug text-slate-800 sm:text-sm">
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
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}
      </div>

      {count > 1 && (
        <div className="mt-1 flex justify-center gap-1.5 sm:mt-1.5">
          {tips.map((tip, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              className="py-1"
              aria-label={`Show ${tip.label}`}
              aria-current={i === current}
            >
              <span
                className={`block h-1.5 overflow-hidden rounded-full bg-slate-300/60 transition-all ${
                  i === current ? "w-8 sm:w-10" : "w-3.5 sm:w-4"
                } ${theme.text}`}
              >
                {i === current && (
                  <span
                    onAnimationEnd={() => go(current + 1)}
                    style={{ animationPlayState: paused ? "paused" : "running" }}
                    className="block h-full origin-left rounded-full bg-current motion-safe:animate-[tip-fill_7s_linear_forwards]"
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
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

  const [clickedRowIds, setClickedRowIds] = useState<Record<string, boolean>>(
    {},
  );
  const markRowClicked = (rowId: string) => {
    setClickedRowIds((prev) =>
      prev[rowId] ? prev : { ...prev, [rowId]: true },
    );
  };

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

  const [seenHighlight, setSeenHighlight] = useState<typeof highlightedRowId>();
  if (!isPartialTouch && highlightedRowId !== seenHighlight) {
    setSeenHighlight(highlightedRowId);
    const i = tables.findIndex((t) =>
      t.rows?.some((r) => r.id === highlightedRowId),
    );
    if (i >= 0) setViewIdx(i);
  }

  // Collect BOTH imageKeys and videoKeys so S3 presigns all of them in 1 batch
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

  // Build hero media slides for all visible tables (1 slide on Touch 1/2, 2 slides on full sheet)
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
      const introIdx =
        exactIdx >= 0 ? exactIdx : verbIntros[tIdx] ? tIdx : 0;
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
        accentClass: th.accentBar,
        accentTextClass: th.accentText,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleTables, tables, verbIntros, verbImages, verbVideos, signed]);

  const table = tables[effectiveViewIdx] || tables[0];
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

  const pattern = resolveEndingPattern(table, intro, targetLangCode);
  const rules = pattern?.rules.slice(0, 3) ?? [];
  const tips: Tip[] = [
    ...rules.map((text, i) => ({
      kind: "spelling" as const,
      label: `Spelling ${i + 1} of ${rules.length}`,
      text,
    })),
    ...(pattern?.earTrick
      ? [
          {
            kind: "sound" as const,
            label: "Sound shortcut",
            text: pattern.earTrick,
          },
        ]
      : []),
  ];

  const example = activeSlide?.exampleTarget || "";
  const exampleNative = activeSlide?.exampleNative || "";

  const rows = table.rows || [];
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
    <div className="flex flex-col gap-4 p-3.5 sm:gap-5 sm:p-6 md:h-full">
      {/* SINGULAR / PLURAL SWITCH */}
      {!isPartialTouch && tables.length > 1 && (
        <div
          role="tablist"
          className="flex shrink-0 gap-1 rounded-2xl bg-slate-100 p-1"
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
                className={`flex flex-1 flex-wrap items-center justify-center gap-x-2 rounded-xl px-2.5 py-1.5 transition sm:px-3 sm:py-2 ${
                  active
                    ? "bg-white shadow-sm"
                    : unlocked
                      ? "hover:bg-white/60"
                      : "cursor-not-allowed opacity-55"
                }`}
              >
                {!unlocked ? (
                  <Lock className="h-3 w-3 shrink-0 text-slate-400" />
                ) : completed ? (
                  <Check className="h-3.5 w-3.5 shrink-0 stroke-[3] text-emerald-600" />
                ) : null}
                <span
                  className={`text-xs font-black capitalize sm:text-sm ${
                    active ? THEMES[i % THEMES.length].text : "text-slate-600"
                  }`}
                >
                  {tabLabel(t)}
                </span>
                <span className="hidden text-[11px] font-semibold text-slate-400 sm:inline">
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
        delay={0.05}
        className="flex flex-1 flex-col gap-5 sm:gap-6"
      >
        {/* INTEGRATED ANIMATED HERO BANNER (Contained inside its normal space) */}
        <div
          className={`group relative shrink-0 overflow-hidden rounded-3xl border-2 border-b-[4px] shadow-xs ${theme.heroCard}`}
        >
          {hasMedia && (
            <VerbHeroMedia
              slides={heroSlides}
              activeSlideIdx={activeSlideIdx}
              maskClassName={HERO_ART_MASK}
              edgeFadeClassName={theme.heroEdgeFade}
              onSpeakText={speakText}
            />
          )}

          <div
            className={`relative z-10 flex flex-col justify-between gap-3 p-4 sm:min-h-[208px] sm:p-5 ${
              hasMedia ? "sm:max-w-[58%]" : ""
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h2
                  className={`font-serif text-3xl font-black italic tracking-tight sm:text-4xl ${theme.text}`}
                >
                  {verb}
                </h2>
                {meaning && (
                  <span className="text-xs font-semibold italic text-slate-400 sm:text-base">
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

              <p className="text-xs font-medium leading-relaxed text-slate-600 sm:text-sm">
                {intro?.whenToUse ||
                  `Use ${verb}${meaning ? ` (${meaning})` : ""} to build core everyday sentences in ${sheet.targetLanguage}.`}
              </p>

              {intro?.proTip && (
                <p className="text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                  <span className={`mr-1.5 font-black uppercase ${theme.text}`}>
                    Tip
                  </span>
                  {intro.proTip}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => speakText(example)}
              className="flex w-full items-center gap-2.5 rounded-2xl border border-white/90 bg-white/90 px-3 py-2 text-left shadow-xs ring-1 ring-slate-200/70 backdrop-blur-md transition hover:bg-white sm:gap-3"
              title="Hear example"
              aria-label="Hear example"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition sm:h-9 sm:w-9 ${theme.soft}`}
              >
                <Volume2 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="font-serif text-sm font-bold leading-snug text-slate-900 sm:text-base">
                  “{example}”
                </p>
                <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
                  {exampleNative}
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* CONJUGATIONS */}
        <div
          className={`flex flex-1 flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-2xs sm:rounded-3xl md:max-h-[340px] ${theme.panel}`}
        >
          <div
            className={`flex shrink-0 flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 ${theme.head}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black tracking-wider text-slate-700 uppercase sm:text-[11px]">
                {allRowsClicked
                  ? "All words heard — ready to continue!"
                  : "Click each word below to unlock Next"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black transition ${
                  allRowsClicked
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {allRowsClicked ? (
                  <Check className="h-3 w-3 stroke-[3]" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
                <span>
                  {allRowsClicked
                    ? `${rows.length}/${rows.length} heard`
                    : `${heardRowCount}/${rows.length} heard`}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                speakText(
                  rows
                    .map((r) => `${r.subject} ${r.conjugation}`)
                    .join(". "),
                )
              }
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black transition sm:gap-1.5 sm:px-3 sm:text-[11px] ${theme.soft}`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              Play all
            </button>
          </div>

          <div className="flex flex-1 flex-col divide-y divide-slate-100">
            {rows.map((row) => {
              const score = rowScores[row.id];
              const phrase = joinPhrase(row.subject, row.conjugation);
              const passed = typeof score === "number" && score >= 80;
              const isHeard = Boolean(
                clickedRowIds[row.id] || typeof score === "number",
              );

              return (
                <div
                  key={row.id}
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
                  className={`flex min-h-[58px] flex-1 cursor-pointer items-center justify-between gap-2.5 px-3.5 py-2.5 transition sm:gap-5 sm:px-4 sm:py-0 ${
                    highlightedRowId === row.id
                      ? theme.highlight
                      : isHeard
                        ? "bg-emerald-50/25 hover:bg-emerald-50/45"
                        : "hover:bg-slate-50/80"
                  }`}
                >
                  {/* MOBILE */}
                  <div className="min-w-0 flex-1 sm:hidden">
                    <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                      <span className="font-serif text-sm font-medium text-slate-500">
                        {row.subject}
                      </span>
                      <span
                        className={`font-serif text-lg font-black italic ${theme.text}`}
                      >
                        {row.conjugation}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-400">
                      {row.translation}
                    </p>
                  </div>

                  {/* DESKTOP */}
                  <span className="hidden w-32 shrink-0 text-right font-serif text-2xl text-slate-500 sm:inline">
                    {row.subject}
                  </span>
                  <div className="hidden min-w-0 flex-1 items-center gap-5 sm:flex">
                    <span
                      className={`w-36 shrink-0 font-serif text-3xl font-black italic ${theme.text}`}
                    >
                      {row.conjugation}
                    </span>
                    <span className="truncate text-sm font-medium text-slate-400">
                      {row.translation}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markRowClicked(row.id);
                        void playRowAudio(row, phrase);
                      }}
                      className={`relative flex h-8 w-8 items-center justify-center rounded-full transition sm:h-9 sm:w-9 ${
                        isHeard
                          ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                          : `${theme.soft} ring-2 ring-amber-300/70`
                      }`}
                      title={`Hear "${phrase}"`}
                      aria-label={`Hear ${phrase}`}
                    >
                      <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      {isHeard ? (
                        <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white">
                          <Check className="h-2 w-2 stroke-[4]" />
                        </span>
                      ) : (
                        <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white animate-pulse" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markRowClicked(row.id);
                        openTryModal(row, table.verb, table.tense || "Présent");
                      }}
                      className={`inline-flex h-8 w-[60px] items-center justify-center gap-1 rounded-full border text-[11px] font-black transition sm:h-9 sm:w-[72px] sm:text-xs ${
                        passed
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <Mic className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      {typeof score === "number" ? `${score}%` : "Try"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SPELLING + SOUND */}
        <TipCarousel tips={tips} theme={theme} />
      </Reveal>

      {/* FOOTER */}
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="flex items-center justify-between gap-2 sm:justify-start">
          {!isPartialTouch && effectiveViewIdx > 0 && (
            <button
              type="button"
              onClick={() => setViewIdx(effectiveViewIdx - 1)}
              className="inline-flex items-center gap-1.5 text-xs font-black text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="capitalize">
                {tabLabel(tables[effectiveViewIdx - 1])}
              </span>
            </button>
          )}

          {!allRowsClicked && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-black text-amber-800 ring-1 ring-amber-200/80 sm:text-xs">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                Click {remainingCount} more word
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
          className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-2.5 text-xs font-black whitespace-nowrap shadow-sm transition sm:w-auto sm:px-6 ${
            allRowsClicked
              ? `bg-gradient-to-b text-white hover:brightness-105 active:translate-y-0.5 active:border-b-0 ${theme.cta}`
              : "cursor-not-allowed border-slate-300 bg-slate-200 text-slate-400 shadow-none"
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