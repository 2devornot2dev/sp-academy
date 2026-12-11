// components/sheets/verb-intro.tsx
"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Volume2,
  Sparkles,
  CheckCircle2,
  Lightbulb,
  Zap,
  Lock,
  ArrowRight,
  XCircle,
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
 * Page 1: ONE Large Editorial Verb Intro Showcase with a [Verb 1] <-> [Verb 2] Switcher!
 */
export function VerbIntroBanner() {
  const { sheet, tables, questions, speakText } = useSheet();
  const [activeIdx, setActiveIdx] = useState(0);
  const [heardVerbs, setHeardVerbs] = useState<Set<string>>(new Set());

  const introCards: VerbIntroMeta[] = useMemo(() => {
    const contentObj = (sheet.content ?? {}) as Record<string, any>;
    if (
      Array.isArray(contentObj.verbIntros) &&
      contentObj.verbIntros.length > 0
    ) {
      return contentObj.verbIntros;
    }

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
          ? "Used for ownership, stating your age, and physical sensations like hunger or thirst."
          : vLow === "être"
            ? "Used to describe identity, professions, personality traits, feelings, and locations."
            : idx === 0
              ? `Core everyday actions and states using "${t.verb}" (${t.meaning}).`
              : `Essential expressions and descriptions with "${t.verb}" (${t.meaning}).`;

      const proTip =
        vLow === "avoir"
          ? "In French you 'have' age and hunger with avoir ('J'ai faim') — never être!"
          : vLow === "être"
            ? "Drop 'un/une' before professions after être ('Je suis étudiant')!"
            : t.rows[0]?.pronunciationTip ||
              `Notice how the verb stem sounds across ${t.tense}.`;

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

  if (introCards.length === 0) return null;

  const safeIdx = activeIdx % introCards.length;
  const active = introCards[safeIdx];
  const isPrimary = safeIdx === 0;

  const handlePlayExample = () => {
    speakText(active.exampleTarget);
    if (!heardVerbs.has(active.verb)) {
      playSfx("spark");
      setHeardVerbs((prev) => new Set(prev).add(active.verb));
    }
  };

  return (
    <div
      className={`mb-4 overflow-hidden rounded-3xl border-2 p-4 sm:p-5 transition-colors ${
        isPrimary
          ? "border-sky-200/90 bg-gradient-to-br from-sky-50/80 via-white to-indigo-50/30"
          : "border-indigo-200/90 bg-gradient-to-br from-indigo-50/80 via-white to-purple-50/30"
      }`}
    >
      {/* Top Row: Verb Switcher Pills + Next Verb Button */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
            Verb Spotlight
          </span>
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {introCards.map((c, i) => {
              const isSelected = i === safeIdx;
              const isDone = heardVerbs.has(c.verb);
              return (
                <button
                  key={c.verb}
                  type="button"
                  onClick={() => {
                    playSfx("tap");
                    setActiveIdx(i);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-black transition ${
                    isSelected
                      ? i === 0
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "bg-indigo-600 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>
                    {i + 1}. {c.verb}
                  </span>
                  {isDone && <CheckCircle2 className="h-3 w-3 text-emerald-300" />}
                </button>
              );
            })}
          </div>
        </div>

        {introCards.length > 1 && (
          <button
            type="button"
            onClick={() => {
              playSfx("tap");
              setActiveIdx((i) => (i + 1) % introCards.length);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-black text-slate-700 transition hover:border-sky-300 hover:text-blue-600"
          >
            <span>
              Swap to &ldquo;
              {introCards[(safeIdx + 1) % introCards.length].verb}&rdquo;
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Main Editorial Hero Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active.verb}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12"
        >
          {/* Left 7 Cols: Large Cursive/Serif Verb Display + Usage + Pro Tip */}
          <div className="space-y-2 lg:col-span-7">
            <div className="flex flex-wrap items-baseline gap-3">
              <button
                type="button"
                onClick={() => speakText(active.verb)}
                className={`font-serif text-4xl font-black italic tracking-tight transition hover:opacity-80 sm:text-5xl ${
                  isPrimary ? "text-blue-600" : "text-indigo-600"
                }`}
                title={`Hear "${active.verb}"`}
              >
                {active.verb}
              </button>

              <span className="text-base font-bold italic text-slate-400 sm:text-lg">
                — &ldquo;{active.meaning}&rdquo;
              </span>
            </div>

            <p className="text-xs font-bold leading-relaxed text-slate-700 sm:text-sm">
              {active.whenToUse}
            </p>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-1.5 text-xs font-extrabold text-amber-900">
              <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span>{active.proTip}</span>
            </div>
          </div>

          {/* Right 5 Cols: Large Interactive Audio Example Card */}
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={handlePlayExample}
              className={`group flex w-full flex-col justify-between rounded-2xl border-2 p-4 text-left shadow-2xs transition hover:-translate-y-0.5 active:translate-y-0 ${
                isPrimary
                  ? "border-sky-200 bg-white hover:border-sky-400"
                  : "border-indigo-200 bg-white hover:border-indigo-400"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
                  Real-World Example • Tap to Hear
                </span>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-xl transition ${
                    isPrimary
                      ? "bg-sky-100 text-blue-600 group-hover:bg-blue-600 group-hover:text-white"
                      : "bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white"
                  }`}
                >
                  <Volume2 className="h-4 w-4" />
                </span>
              </div>

              <p className="mt-2 text-base font-black leading-snug text-slate-900 sm:text-lg">
                &ldquo;{active.exampleTarget}&rdquo;
              </p>
              <p className="mt-1 text-xs font-medium italic text-slate-400 sm:text-sm">
                {active.exampleNative}
              </p>
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/**
 * Page 2: Locked until all 12 fill-in-the-blanks are answered, then opens a large 4-round matching game!
 * (Automatically collapses into a compact badge once `isAiUnlocked` is true so corrections stay clear.)
 */
export function VerbContrastMiniChallenge() {
  const { questions, answeredCount, isAiUnlocked, speakText } = useSheet();
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [completedRounds, setCompletedRounds] = useState(0);

  const miniPool = useMemo(() => {
    return questions
      .filter((q) => q.correctAnswer && q.distractorOption)
      .slice(0, 4);
  }, [questions]);

  if (miniPool.length === 0) return null;

  const totalQuestions = questions.length || 12;
  const isMiniGameUnlocked = answeredCount >= totalQuestions;

  // 1. LOCKED STATE (While user is still filling in the 12 blanks)
  if (!isMiniGameUnlocked && !isAiUnlocked) {
    return (
      <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200/80 text-slate-500">
            <Lock className="h-4 w-4" />
          </span>
          <div>
            <p className="font-black text-slate-700">
              Bonus 4-Round Verb Reflex Game (Locked)
            </p>
            <p className="text-[11px] font-semibold text-slate-400">
              Finish filling in all {totalQuestions} blanks above to unlock the
              rapid-fire matching game!
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-xl bg-slate-200/80 px-3 py-1 font-black text-slate-600">
          {answeredCount} / {totalQuestions} Filled
        </span>
      </div>
    );
  }

  // 2. COMPACT DONE STATE (Once AI Review is unlocked or all 4 rounds finished, don't crowd corrections!)
  if (completedRounds >= miniPool.length) {
    return (
      <div className="mt-3 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-black text-emerald-800">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          4/4 Bonus Verb Reflex Rounds Complete!
        </span>
        <button
          type="button"
          onClick={() => {
            setCompletedRounds(0);
            setQIdx(0);
            setPicked(null);
          }}
          className="text-[11px] font-extrabold text-emerald-700 underline hover:text-emerald-900"
        >
          Play Again
        </button>
      </div>
    );
  }

  // 3. UNLOCKED LARGE 4-ROUND MINI-GAME
  const active = miniPool[qIdx % miniPool.length];
  const correct = active.correctAnswer.trim();
  const distractor = (active.distractorOption || "suis").trim();
  const options =
    qIdx % 2 === 0 ? [correct, distractor] : [distractor, correct];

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
    setCompletedRounds((c) => c + 1);
    setQIdx((i) => (i + 1) % miniPool.length);
  };

  return (
    <div className="mt-3 rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/80 p-4 shadow-2xs animate-in fade-in duration-200">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 shadow-2xs">
            <Zap className="h-5 w-5 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-black tracking-wider text-indigo-700 uppercase">
                Bonus Reflex Game • Round {qIdx + 1} of {miniPool.length}
              </span>
              {active.translation && (
                <span className="text-xs font-medium italic text-slate-400">
                  &ldquo;{active.translation}&rdquo;
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-black text-slate-900 sm:text-base">
              {active.prompt.replace(/_{2,}/g, "________")}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {options.map((opt) => {
            const isThis = picked === opt;
            const isCorrectOpt = opt.toLowerCase() === correct.toLowerCase();

            let style =
              "border-slate-200 border-b-slate-300 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50";
            if (picked) {
              if (isCorrectOpt) {
                style =
                  "border-emerald-700 bg-emerald-500 text-white shadow-xs";
              } else if (isThis) {
                style = "border-rose-300 bg-rose-50 text-rose-700";
              } else {
                style =
                  "border-slate-200 bg-slate-50 text-slate-400 opacity-50";
              }
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={Boolean(picked)}
                onClick={() => handlePick(opt)}
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-b-4 px-4 py-2 text-xs sm:text-sm font-black transition ${style}`}
              >
                <span>{opt}</span>
                {picked && isCorrectOpt && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                {picked && isThis && !isCorrectOpt && (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
              </button>
            );
          })}

          {picked && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 rounded-xl border-b-4 border-indigo-800 bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-black text-white hover:bg-indigo-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {completedRounds + 1 >= miniPool.length ? "Finish" : "Next →"}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}