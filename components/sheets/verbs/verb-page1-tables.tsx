// components/sheets/verbs/verb-page1-tables.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSheet } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";
import { getPresignedUrls } from "@/app/actions/s3";
import { resolveEndingPattern } from "./verb-ending-patterns";
import type { HeroMediaSlide } from "./verb-hero-media";
import { buildSentenceSegments, findMatchingRowIdx } from "./hero-media/utils";
import {
  TABLE_THEMES,
  baseName,
  extractEndingsPills,
  groupName,
  joinPhrase,
} from "./tables/table-utils";
import type { VerbTip } from "./tables/tip-strip";
import { TableGroupTabs, VerbTableFooter } from "./tables/table-nav";
import { VerbHeroCard } from "./tables/verb-hero-card";
import { VerbConjugationCard } from "./tables/verb-conjugation-card";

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
    heardRows,
    markRowHeard,
    openTryModal,
    playRowAudio,
    speakText,
  } = useSheet();

  const isPartialTouch = isTouch1Only || isTouch2Only;
  const [viewIdx, setViewIdx] = useState(activeTouch === 2 ? 1 : 0);
  const [lastTappedRowId, setLastTappedRowId] = useState<string | null>(null);
  const conjugationsRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setViewIdx(activeTouch === 2 ? 1 : 0);
  }, [sheet.id, activeTouch]);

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
    markRowHeard(rowId);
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
        Boolean(heardRows[r.id] || typeof rowScores[r.id] === "number"),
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
    if (isTouch2Only) {
      return [tables[Math.min(1, Math.max(0, tables.length - 1))]].filter(
        Boolean,
      );
    }
    return tables;
  }, [isTouch1Only, isTouch2Only, tables]);

  const heroSlides: HeroMediaSlide[] = useMemo(() => {
    return visibleTables.map((tbl, localIdx) => {
      const globalIdx = tables.findIndex((t) => t.id === tbl.id);
      const tIdx = globalIdx >= 0 ? globalIdx : localIdx;
      const th = TABLE_THEMES[tIdx % TABLE_THEMES.length];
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
        if (conj) {
          tokens.add(
            subj.endsWith("'") ? `${subj}${conj}` : `${subj} ${conj}`,
          );
        }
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

  const theme = TABLE_THEMES[effectiveViewIdx % TABLE_THEMES.length];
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
  const tips: VerbTip[] = [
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
    Boolean(heardRows[r.id] || typeof rowScores[r.id] === "number"),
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
      {!isPartialTouch && tables.length > 1 && (
        <TableGroupTabs
          tables={tables}
          effectiveViewIdx={effectiveViewIdx}
          isTableHeard={isTableHeard}
          tabLabel={tabLabel}
          onSelectView={setViewIdx}
        />
      )}

      <Reveal
        key={table.id}
        y={10}
        delay={0.04}
        className="flex min-h-0 flex-1 flex-col gap-3 sm:gap-4"
      >
        <VerbHeroCard
          theme={theme}
          verb={verb}
          meaning={meaning}
          badgeLabel={
            isTouch1Only
              ? "Singulars"
              : isTouch2Only
                ? "Plurals"
                : table.tense || "Présent"
          }
          whenToUseText={whenToUseText}
          targetTokens={targetTokens}
          endingsPills={endingsPills}
          example={example}
          exampleNative={exampleNative}
          exampleSegments={exampleSegments}
          hasMedia={hasMedia}
          heroSlides={heroSlides}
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

        <VerbConjugationCard
          cardRef={conjugationsRef}
          setRowRef={(rowId, el) => {
            rowRefs.current[rowId] = el;
          }}
          table={table}
          rows={rows}
          theme={theme}
          tips={tips}
          clickedRowIds={heardRows}
          rowScores={rowScores}
          syncedRowId={syncedRowId}
          heardRowCount={heardRowCount}
          allRowsClicked={allRowsClicked}
          isPartialTouch={isPartialTouch}
          isLast={isLast}
          onScrollHeader={scrollConjugationsIntoView}
          onRowActivate={(row, phrase) => {
            markRowClicked(row.id);
            void playRowAudio(row, phrase);
          }}
          onOpenTry={(row) => {
            markRowClicked(row.id);
            openTryModal(row, table.verb, table.tense || "Présent");
          }}
          onPlayAll={() => {
            scrollConjugationsIntoView();
            speakText(
              rows.map((r) => `${r.subject} ${r.conjugation}`).join(". "),
            );
          }}
        />
      </Reveal>

      <VerbTableFooter
        tables={tables}
        effectiveViewIdx={effectiveViewIdx}
        isPartialTouch={isPartialTouch}
        isLast={isLast}
        allRowsClicked={allRowsClicked}
        remainingCount={remainingCount}
        theme={theme}
        tabLabel={tabLabel}
        onPrev={() => setViewIdx(effectiveViewIdx - 1)}
        onNext={() => {
          if (!allRowsClicked) return;
          if (isPartialTouch || isLast) {
            setActiveTab("PAGE_2");
          } else {
            setViewIdx(effectiveViewIdx + 1);
          }
        }}
      />
    </div>
  );
}