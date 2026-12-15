// components/sheets/verbs/verb-page1-tables.tsx
"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Ear,
  Mic,
  PencilLine,
  Volume2,
} from "lucide-react";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { getPresignedUrls } from "@/app/actions/s3";
import { resolveEndingPattern } from "./verb-ending-patterns";

// "avoir (Singulier)" -> "avoir" + "Singulier"
const baseName = (s = "") => s.replace(/\s*\([^)]*\)\s*$/, "");
const groupName = (s = "") => s.match(/\(([^)]*)\)\s*$/)?.[1];
// No space after elisions: J'ai
const joinPhrase = (subject = "", conjugation = "") =>
  `${subject}${/['’]$/.test(subject) ? "" : " "}${conjugation}`.trim();

const THEMES = [
  {
    text: "text-blue-600",
    soft: "bg-blue-50 text-blue-600 hover:bg-blue-100",
    panel: "border-sky-200",
    head: "bg-sky-50/70",
    highlight: "bg-sky-50",
    cta: "border-blue-800 from-sky-400 to-blue-600",
  },
  {
    text: "text-purple-600",
    soft: "bg-purple-50 text-purple-600 hover:bg-purple-100",
    panel: "border-purple-200",
    head: "bg-purple-50/70",
    highlight: "bg-purple-50",
    cta: "border-purple-900 from-violet-500 to-purple-600",
  },
] as const;

// Colour the bits to remember: 'quoted words', -endings and (examples)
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
                className={`col-start-1 row-start-1 flex min-h-[54px] flex-col justify-center gap-1 text-center transition duration-300 sm:min-h-[76px] sm:gap-1.5 ${
                  active ? "opacity-100" : "invisible translate-x-3 opacity-0"
                }`}
              >
                <span
                  className={`flex items-center justify-center gap-1 text-[10px] font-black tracking-widest uppercase sm:gap-1.5 sm:text-[11px] ${theme.text}`}
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {tip.label}
                </span>
                <p className="text-balance text-xs font-bold leading-snug text-slate-800 sm:text-base">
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

  // Strictly lock to pathed table on Part 1 (Singulars) or Part 2 (Plurals)
  const effectiveViewIdx = isTouch1Only
    ? 0
    : isTouch2Only
      ? Math.min(1, Math.max(0, tables.length - 1))
      : viewIdx;

  // Follow highlighted row only when full sheet is unlocked
  const [seenHighlight, setSeenHighlight] = useState<typeof highlightedRowId>();
  if (!isPartialTouch && highlightedRowId !== seenHighlight) {
    setSeenHighlight(highlightedRowId);
    const i = tables.findIndex((t) =>
      t.rows?.some((r) => r.id === highlightedRowId),
    );
    if (i >= 0) setViewIdx(i);
  }

  // Sign picture keys: intro.imageKey, else content.verbImages
  const verbImages = ((sheet.content as any)?.verbImages ?? {}) as Record<
    string,
    string
  >;
  const imageKeys = [
    ...verbIntros.map((i) => (i as any).imageKey),
    ...Object.values(verbImages),
  ].filter((k): k is string => typeof k === "string" && k !== "");
  const imageKeyList = Array.from(new Set(imageKeys)).join("\n");

  const [signed, setSigned] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    const keys = imageKeyList
      .split("\n")
      .filter((k) => k && !/^https?:/.test(k));
    if (keys.length === 0) return;
    let cancelled = false;
    getPresignedUrls(keys)
      .then((res) => {
        if (!cancelled) setSigned(res || {});
      })
      .catch((err) => {
        console.error("Could not sign verb images", err);
        if (!cancelled) setSigned({});
      });
    return () => {
      cancelled = true;
    };
  }, [imageKeyList]);

  const table = tables[effectiveViewIdx] || tables[0];
  if (!table) return null;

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

  const imageKey: string | undefined =
    (intro as any)?.imageKey ||
    verbImages[table.verb] ||
    verbImages[intro?.verb ?? ""] ||
    Object.values(verbImages)[effectiveViewIdx];
  const imageUrl = !imageKey
    ? undefined
    : /^https?:/.test(imageKey)
      ? imageKey
      : signed?.[imageKey];
  const hasImage = Boolean(imageUrl || (imageKey && signed === null));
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

  const example =
    intro?.exampleTarget ||
    (table as any).exampleSentence ||
    joinPhrase(table.rows?.[0]?.subject, table.rows?.[0]?.conjugation);
  const exampleNative =
    intro?.exampleNative ||
    (table as any).exampleTranslation ||
    table.rows?.[0]?.translation ||
    "";

  const isLast = effectiveViewIdx >= tables.length - 1;
  const tabLabel = (t: (typeof tables)[number]) =>
    tables.every((x) => baseName(x.verb) === baseName(t.verb))
      ? (groupName(t.verb) ?? t.verb)
      : t.verb;

  return (
    <div className="flex flex-col gap-3 p-3.5 sm:p-6 md:h-full">
      {/* SINGULAR / PLURAL SWITCH (Hidden on Part 1 & Part 2) */}
      {!isPartialTouch && tables.length > 1 && (
        <div
          role="tablist"
          className="flex shrink-0 gap-1 rounded-2xl bg-slate-100 p-1"
        >
          {tables.map((t, i) => {
            const active = i === effectiveViewIdx;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewIdx(i)}
                className={`flex flex-1 flex-wrap items-baseline justify-center gap-x-2 rounded-xl px-2.5 py-1.5 transition sm:px-3 sm:py-2 ${
                  active ? "bg-white shadow-sm" : "hover:bg-white/60"
                }`}
              >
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
        className="flex flex-1 flex-col gap-3"
      >
        {/* PICTURE + STORY */}
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-4">
          {hasImage && (
            <div
              className={`relative h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-slate-100 sm:h-auto sm:min-h-44 sm:w-52 sm:rounded-3xl [@media(min-height:860px)]:sm:min-h-56 [@media(min-height:860px)]:sm:w-60 ${
                imageUrl ? "" : "animate-pulse"
              }`}
            >
              {imageUrl && (
                <img
                  src={imageUrl}
                  alt={example}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
            </div>
          )}

          <div className="relative isolate flex min-w-0 flex-1 flex-col justify-between gap-2 overflow-hidden">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-7 left-0 -z-10 select-none whitespace-nowrap font-serif text-[7rem] leading-none font-black italic tracking-tighter text-slate-200 sm:text-[11rem]"
            >
              {verb}
            </span>

            <div className="space-y-1 sm:space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:gap-x-3">
                <h2
                  className={`font-serif text-2xl font-black italic tracking-tight sm:text-4xl ${theme.text}`}
                >
                  {verb}
                </h2>
                {meaning && (
                  <span className="text-xs font-medium italic text-slate-400 sm:text-base">
                    {meaning}
                  </span>
                )}
                <span className="self-center rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-black tracking-wider text-slate-500 uppercase sm:px-2.5 sm:text-[10px]">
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

            <div className="flex items-center gap-2.5 rounded-2xl bg-white/70 px-3 py-2 ring-1 ring-slate-200/70 sm:gap-3">
              <button
                type="button"
                onClick={() => speakText(example)}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition sm:h-9 sm:w-9 ${theme.soft}`}
                title="Hear example"
                aria-label="Hear example"
              >
                <Volume2 className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="font-serif text-sm font-bold leading-snug text-slate-900 sm:text-lg">
                  “{example}”
                </p>
                <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
                  {exampleNative}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* CONJUGATIONS (Clean 2-part flowing rows on mobile, aligned columns on sm+) */}
        <div
          className={`flex flex-1 flex-col overflow-hidden rounded-2xl border-2 bg-white sm:rounded-3xl md:max-h-[340px] ${theme.panel}`}
        >
          <div
            className={`flex shrink-0 items-center justify-between px-3.5 py-2 sm:px-4 ${theme.head}`}
          >
            <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase sm:text-[11px]">
              Listen, then say it
            </span>
            <button
              type="button"
              onClick={() =>
                speakText(
                  (table.rows || [])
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
            {(table.rows || []).map((row) => {
              const score = rowScores[row.id];
              const phrase = joinPhrase(row.subject, row.conjugation);
              const passed = typeof score === "number" && score >= 80;

              return (
                <div
                  key={row.id}
                  className={`flex min-h-[54px] flex-1 items-center justify-between gap-2.5 px-3.5 py-2 transition sm:gap-5 sm:px-4 sm:py-0 ${
                    highlightedRowId === row.id
                      ? theme.highlight
                      : "hover:bg-slate-50/70"
                  }`}
                >
                  {/* MOBILE: natural inline "Nous avons" + full translation below */}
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

                  {/* DESKTOP (sm+): aligned Subject | Conjugation | Translation */}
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
                      onClick={() => void playRowAudio(row, phrase)}
                      className={`flex h-8 w-8 items-center justify-center rounded-full transition sm:h-9 sm:w-9 ${theme.soft}`}
                      title={`Hear "${phrase}"`}
                      aria-label={`Hear ${phrase}`}
                    >
                      <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openTryModal(row, table.verb, table.tense || "Présent")
                      }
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

        {/* SPELLING + SOUND, one compact tile at a time */}
        <TipCarousel tips={tips} theme={theme} />
      </Reveal>

      {/* FOOTER */}
      <div className="flex shrink-0 items-center justify-between gap-3">
        {!isPartialTouch && effectiveViewIdx > 0 ? (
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
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={() =>
            isPartialTouch || isLast
              ? setActiveTab("PAGE_2")
              : setViewIdx(effectiveViewIdx + 1)
          }
          className={`inline-flex items-center gap-2 rounded-2xl border-b-4 bg-gradient-to-b px-5 py-2.5 text-xs font-black whitespace-nowrap text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5 active:border-b-0 sm:px-6 ${theme.cta}`}
        >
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