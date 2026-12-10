// components/sheets/verb-intro.tsx
"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Volume2,
  Sparkles,
  CheckCircle2,
  Lightbulb,
  Zap,
} from "lucide-react";
import { playSfx } from "@/lib/sfx";
import { useSheet } from "@/context/sheet-context";

export interface VerbIntroMeta {
  verb: string;
  meaning: string;
  whenToUse: string;
  exampleTarget: string;
  exampleNative: string;
  proTip: string;
}

/**
 * Page 1 Top Interactive Verb Breakdown (5–10s read + tap-to-hear examples + dopamine check)
 */
export function VerbIntroBanner() {
  const { sheet, tables, questions, speakText } = useSheet();
  const [exploredVerbs, setExploredVerbs] = useState<Set<string>>(new Set());

  const introCards: VerbIntroMeta[] = useMemo(() => {
    const contentObj = (sheet.content ?? {}) as Record<string, any>;
    if (Array.isArray(contentObj.verbIntros) && contentObj.verbIntros.length > 0) {
      return contentObj.verbIntros;
    }

    // Smart auto-derivation from existing tables & questions (works immediately on already-seeded sheets!)
    return tables.map((t, idx) => {
      const matchingQ = questions.find(
        (q) =>
          q.tableId === t.id ||
          (q.sectionTitle || "").toLowerCase().includes(t.verb.toLowerCase()),
      );

      const exTarget =
        matchingQ?.fullAnswerSentence ||
        (matchingQ
          ? matchingQ.prompt.replace(/_{2,}/, matchingQ.correctAnswer)
          : `${t.rows[0]?.subject || ""} ${t.rows[0]?.conjugation || ""}`.trim());

      const exNative =
        matchingQ?.translation || t.rows[0]?.translation || t.meaning;

      const vLow = t.verb.toLowerCase();
      const whenToUse =
        vLow === "avoir"
          ? "Ownership, age, and physical sensations (like hunger or thirst)."
          : vLow === "être"
            ? "Identity, professions, personality traits, and locations."
            : idx === 0
              ? `Core everyday actions and states using "${t.verb}" (${t.meaning}).`
              : `Essential expressions and descriptions with "${t.verb}" (${t.meaning}).`;

      const proTip =
        vLow === "avoir"
          ? "Natives use AVOIR for age & hunger ('J'ai faim' = I have hunger)!"
          : vLow === "être"
            ? "No 'a/an' before professions ('Je suis étudiant', not 'un étudiant')!"
            : t.rows[0]?.pronunciationTip ||
              `Listen to how the stem shifts across ${t.tense}.`;

      return {
        verb: t.verb,
        meaning: t.meaning,
        whenToUse,
        exampleTarget: exTarget,
        exampleNative: exNative,
        proTip,
      };
    });
  }, [sheet.content, tables, questions]);

  const handleTapExample = (card: VerbIntroMeta) => {
    speakText(card.exampleTarget);
    if (!exploredVerbs.has(card.verb)) {
      playSfx("spark");
      setExploredVerbs((prev) => new Set(prev).add(card.verb));
    }
  };

  if (introCards.length === 0) return null;

  return (
    <div className="mb-4 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
      {introCards.map((card, idx) => {
        const isPrimary = idx === 0;
        const isExplored = exploredVerbs.has(card.verb);

        return (
          <motion.div
            key={card.verb}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.08 }}
            className={`relative flex flex-col justify-between rounded-2xl border p-3.5 transition-all ${
              isPrimary
                ? "border-sky-200/90 bg-gradient-to-br from-sky-50/70 via-white to-white"
                : "border-indigo-200/90 bg-gradient-to-br from-indigo-50/70 via-white to-white"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-xs font-black tracking-wide uppercase ${
                      isPrimary
                        ? "bg-sky-100 text-blue-700"
                        : "bg-indigo-100 text-indigo-700"
                    }`}
                  >
                    {card.verb}
                  </span>
                  <span className="text-xs font-bold italic text-slate-500">
                    &ldquo;{card.meaning}&rdquo;
                  </span>
                </div>

                {isExplored ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Heard
                  </span>
                ) : (
                  <span className="text-[10px] font-extrabold text-slate-400">
                    When to use
                  </span>
                )}
              </div>

              <p className="mt-1.5 text-xs font-semibold leading-snug text-slate-700">
                {card.whenToUse}
              </p>
            </div>

            {/* Interactive Tap-to-Hear Real-World Example Pill */}
            <button
              type="button"
              onClick={() => handleTapExample(card)}
              className={`mt-2.5 flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition active:scale-[0.99] ${
                isPrimary
                  ? "border-sky-200/80 bg-white hover:border-sky-400 hover:bg-sky-50/50"
                  : "border-indigo-200/80 bg-white hover:border-indigo-400 hover:bg-indigo-50/50"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-black text-slate-900 sm:text-sm">
                  &ldquo;{card.exampleTarget}&rdquo;
                </p>
                <p className="truncate text-[11px] font-medium italic text-slate-400">
                  {card.exampleNative}
                </p>
              </div>

              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  isPrimary
                    ? "bg-sky-100 text-blue-600"
                    : "bg-indigo-100 text-indigo-600"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
              </span>
            </button>

            <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <Lightbulb className="h-3 w-3 shrink-0 text-amber-500" />
              <span className="truncate">{card.proTip}</span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

/**
 * Page 2 Bottom Mini-Exercise ("Quick Verb Reflex") to use the extra space with a dopamine hit!
 */
export function VerbContrastMiniChallenge() {
  const { questions, speakText } = useSheet();
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const miniPool = useMemo(() => {
    return questions
      .filter((q) => q.correctAnswer && q.distractorOption)
      .slice(0, 4);
  }, [questions]);

  if (miniPool.length === 0) return null;

  const active = miniPool[qIdx % miniPool.length];
  const correct = active.correctAnswer.trim();
  const distractor = (active.distractorOption || "suis").trim();
  const options =
    qIdx % 2 === 0 ? [correct, distractor] : [distractor, correct];

  const isRight =
    picked !== null && picked.toLowerCase() === correct.toLowerCase();

  const handlePick = (opt: string) => {
    if (picked) return;
    setPicked(opt);
    const right = opt.toLowerCase() === correct.toLowerCase();
    playSfx(right ? "correct" : "wrong");
    if (right) {
      speakText(
        active.fullAnswerSentence ||
          active.prompt.replace(/_{2,}/, active.correctAnswer),
      );
    }
  };

  const handleNext = () => {
    playSfx("tap");
    setPicked(null);
    setQIdx((i) => (i + 1) % miniPool.length);
  };

  return (
    <div className="mt-3 flex flex-col justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/70 via-white to-sky-50/70 px-4 py-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
          <Zap className="h-4 w-4 fill-current" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black tracking-wider text-indigo-600 uppercase">
              Quick Reflex Warm-Up ({(qIdx % miniPool.length) + 1}/
              {miniPool.length})
            </span>
            {active.translation && (
              <span className="text-[11px] font-medium italic text-slate-400">
                • &ldquo;{active.translation}&rdquo;
              </span>
            )}
          </div>
          <p className="text-xs font-black text-slate-900 sm:text-sm">
            {active.prompt.replace(/_{2,}/g, "______")}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {options.map((opt) => {
          const isThis = picked === opt;
          const isCorrectOpt = opt.toLowerCase() === correct.toLowerCase();

          let style =
            "border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50";
          if (picked) {
            if (isCorrectOpt) {
              style = "border-emerald-600 bg-emerald-500 text-white";
            } else if (isThis) {
              style = "border-rose-300 bg-rose-50 text-rose-700";
            } else {
              style = "border-slate-200 bg-slate-50 text-slate-400 opacity-60";
            }
          }

          return (
            <button
              key={opt}
              type="button"
              disabled={Boolean(picked)}
              onClick={() => handlePick(opt)}
              className={`rounded-xl border border-b-2 px-3.5 py-1.5 text-xs font-black transition ${style}`}
            >
              {opt}
            </button>
          );
        })}

        {picked && (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-black text-white hover:bg-indigo-500"
          >
            <Sparkles className="h-3 w-3" />
            <span>{isRight ? "Nice! Next →" : "Next →"}</span>
          </button>
        )}
      </div>
    </div>
  );
}