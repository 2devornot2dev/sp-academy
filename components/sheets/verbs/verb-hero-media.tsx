"use client";

import React, { useMemo, useState } from "react";
import { MotionConfig } from "motion/react";
import { HeroMediaStage } from "./hero-media/stage";
import { HeroTheaterModal } from "./hero-media/theater-modal";
import {
  findMatchingRowIdx,
  type HeroMediaSlide,
} from "./hero-media/utils";

export type { HeroMediaSlide };

interface VerbHeroMediaProps {
  slides: HeroMediaSlide[];
  activeSlideIdx: number;
  syncedRowId?: string | null;
  onSpeakText: (text: string) => void;
  onMediaEnded?: () => void;
}

export function VerbHeroMedia({
  slides,
  activeSlideIdx,
  onSpeakText,
  onMediaEnded,
}: VerbHeroMediaProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const previewSlide = slides[activeSlideIdx] || slides[0];
  const previewRows = useMemo(
    () => previewSlide?.rows.slice(0, 3) ?? [],
    [previewSlide],
  );

  const spotlightIdx = useMemo(
    () =>
      previewSlide
        ? findMatchingRowIdx(previewRows, previewSlide.exampleTarget)
        : 0,
    [previewSlide, previewRows],
  );

  if (!previewSlide) return null;

  return (
    <MotionConfig reducedMotion="user">
      <HeroMediaStage
        slide={previewSlide}
        spotlightIdx={spotlightIdx}
        isActive={!modalOpen}
        compact
        onExpand={() => setModalOpen(true)}
        onComplete={onMediaEnded}
      />

      <HeroTheaterModal
        open={modalOpen}
        slides={slides}
        initialSlideIdx={activeSlideIdx}
        onClose={() => setModalOpen(false)}
        onSpeakText={onSpeakText}
      />
    </MotionConfig>
  );
}