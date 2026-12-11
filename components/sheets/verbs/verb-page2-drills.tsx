// components/sheets/verbs/verb-page2-drills.tsx
"use client";

import React, { useMemo } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  HelpCircle,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useSheet, foldAccents } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";

export function VerbPage2Drills() {
  const {
    sheet,
    verbIntros,
    verbIntroImageUrls,
    tables,
    questions,
    setActiveTab,
    answers,
    setAnswer,
    answeredCount,
    focusedQuestionId,
    setFocusedQuestionId,
    askCoachQuestion,
    checkAnswersAndUnlockAi,
    speakText,
  } = useSheet();

  const activeQuestion = useMemo(() => {
    if (focusedQuestionId) {
      const found = questions.find((q) => q.id === focusedQuestionId);
      if (found) return found;
    }
    return questions[0] || null;
  }, [questions, focusedQuestionId]);

  const activeQuestionIdx = useMemo(() => {
    if (!activeQuestion) return 0;
    const idx = questions.findIndex((q) => q.id === activeQuestion.id);
    return idx >= 0 ? idx : 0;
  }, [questions, activeQuestion]);

  // Which verb section is active (0 = Verb 1, 1 = Verb 2)
  const activeSectionIdx = useMemo(() => {
    if (!activeQuestion) return 0;
    return activeQuestion.tableId === "t2" ||
      (activeQuestion.id || "").startsWith("s2")
      ? 1
      : 0;
  }, [activeQuestion]);

  // The ONE specific example sentence & image for this verb
  const activeSceneData = useMemo(() => {
    const tbl = tables[activeSectionIdx] || tables[0];
    const verb =
      tbl?.verb ||
      sheet.targets?.[activeSectionIdx] ||
      sheet.targets?.[0] ||
      "avoir";
    const intro =
      verbIntros.find((i) => i.verb.toLowerCase() === verb.toLowerCase()) ||
      verbIntros[activeSectionIdx] ||
      verbIntros[0];

    const imageUrl =
      verbIntroImageUrls[verb.toLowerCase()] ||
      Object.values(verbIntroImageUrls)[activeSectionIdx] ||
      Object.values(verbIntroImageUrls)[0];

    const sentence =
      intro?.exampleTarget ||
      `${tbl?.rows?.[0]?.subject || ""} ${tbl?.rows?.[0]?.conjugation || ""}`;
    const translation =
      intro?.exampleNative || tbl?.rows?.[0]?.translation || "";

    return { verb, imageUrl, sentence, translation };
  }, [activeSectionIdx, tables, sheet.targets, verbIntros, verbIntroImageUrls]);

  const advanceToNextQuestion = () => {
    if (questions.length === 0) return;
    const nextQ = questions[(activeQuestionIdx + 1) % questions.length];
    if (nextQ) setFocusedQuestionId(nextQ.id);
  };

  const sectionGroups = useMemo(() => {
    const s1 = questions.filter((q) => (q.tableId || "t1") === "t1");
    const s2 = questions.filter((q) => q.tableId === "t2");
    if (s1.length > 0 && s2.length > 0) {
      return [
        {
          title:
            s1[0]?.sectionTitle ||
            `SECTION 1 — ${tables[0]?.verb?.toUpperCase() || "VERB 1"}`,
          items: s1,
        },
        {
          title:
            s2[0]?.sectionTitle ||
            `SECTION 2 — ${tables[1]?.verb?.toUpperCase() || "VERB 2"}`,
          items: s2,
        },
      ];
    }
    const half = Math.ceil(questions.length / 2);
    return [
      { title: "SECTION 1", items: questions.slice(0, half) },
      { title: "SECTION 2", items: questions.slice(half) },
    ];
  }, [questions, tables]);

  const splitPrompt = activeQuestion
    ? (activeQuestion.prompt || "").split(/_{2,}/)
    : ["", ""];

  return (
    <div className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6">
      <div className="space-y-4">
        {/* 1. SINGLE-ROW TOP HEADER (No wrapping onto a second line) */}
        <Reveal
          y={16}
          delay={0.05}
          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3"
        >
          <div className="flex items-center gap-2.5">
            <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-[11px] font-black tracking-wider text-indigo-700 uppercase">
              Page 2 • Drills ({answeredCount}/{questions.length})
            </span>
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              Fill in the Blanks Below
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void checkAnswersAndUnlockAi()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Re-Check &amp; Open AI</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("SUBMIT")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Upload Paper Photo</span>
            </button>
          </div>
        </Reveal>

        {/* 2. TOP EDITORIAL STRIP: Active Question Input Left | Single Visual Scene + Its Exact Sentence Right */}
        {activeQuestion && (
          <Reveal
            key={`spotlight-q-${activeQuestion.id}`}
            y={18}
            delay={0.1}
            className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 px-5 py-4 lg:grid-cols-12 lg:gap-6"
          >
            {/* Left 7 Cols: Active Drill Input */}
            <div className="flex flex-col justify-between gap-2.5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider text-indigo-600 uppercase">
                  Question {activeQuestionIdx + 1} of {questions.length} ·{" "}
                  {activeQuestion.sectionTitle || "Drill"} #
                  {activeQuestion.number}
                </span>

                <button
                  type="button"
                  onClick={() => askCoachQuestion(activeQuestion)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 transition hover:text-indigo-600"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>2-Choice Hint</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-lg sm:text-xl font-black text-slate-900">
                    <span>{splitPrompt[0]}</span>
                    <input
                      type="text"
                      value={answers[activeQuestion.id] || ""}
                      onChange={(e) =>
                        setAnswer(activeQuestion.id, e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          advanceToNextQuestion();
                        }
                      }}
                      placeholder="verb..."
                      className="w-28 rounded-xl border-2 border-indigo-400 bg-white px-2.5 py-1 text-center text-base font-black text-indigo-700 focus:border-blue-600 focus:outline-none"
                    />
                    <span>{splitPrompt[1]}</span>
                  </div>
                  {activeQuestion.translation && (
                    <p className="text-xs font-medium italic text-slate-400">
                      &ldquo;{activeQuestion.translation}&rdquo;
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={advanceToNextQuestion}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-black text-white transition hover:bg-blue-700"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Right 5 Cols: Hairline Divider + ONE Visual Scene Paired With the EXACT Sentence It Illustrates */}
            <div className="flex items-center gap-3.5 lg:col-span-5 lg:border-l lg:border-slate-200/80 lg:pl-6">
              {activeSceneData.imageUrl && (
                <img
                  src={activeSceneData.imageUrl}
                  alt={activeSceneData.verb}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover shadow-2xs"
                />
              )}

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                    Pictured: {activeSceneData.verb}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(activeSceneData.sentence)}
                    className="text-blue-600 hover:text-blue-800"
                    title="Hear Pictured Sentence"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="truncate text-xs sm:text-sm font-black text-slate-900">
                  &ldquo;{activeSceneData.sentence}&rdquo;
                </p>
                <p className="truncate text-[11px] font-medium italic text-slate-400">
                  {activeSceneData.translation}
                </p>
              </div>
            </div>
          </Reveal>
        )}

        {/* 3. TWO COLUMNS OF 6 QUESTIONS */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {sectionGroups.map((group, gIdx) => (
            <Reveal
              key={group.title}
              y={22}
              delay={0.16 + gIdx * 0.1}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2 text-[11px] font-black tracking-wider text-slate-700 uppercase">
                {group.title}
              </div>

              <div className="divide-y divide-slate-100">
                {group.items.map((q, qIdx) => {
                  const isFocused = activeQuestion?.id === q.id;
                  const val = (answers[q.id] || "").trim();
                  const isMatch =
                    val &&
                    foldAccents(val) === foldAccents(q.correctAnswer || "");
                  const parts = (q.prompt || "").split(/_{2,}/);

                  return (
                    <Reveal
                      key={q.id}
                      y={10}
                      delay={0.2 + gIdx * 0.08 + qIdx * 0.03}
                      className={`flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-xs transition ${
                        isFocused
                          ? "bg-indigo-50/70 ring-1 ring-inset ring-indigo-400"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div
                        onClick={() => setFocusedQuestionId(q.id)}
                        className="flex flex-1 flex-wrap items-center gap-1.5 font-bold text-slate-800"
                      >
                        <span className="w-4 text-slate-400">{q.number}.</span>
                        <span>{parts[0]}</span>
                        <input
                          type="text"
                          value={answers[q.id] || ""}
                          onFocus={() => setFocusedQuestionId(q.id)}
                          onChange={(e) => setAnswer(q.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              advanceToNextQuestion();
                            }
                          }}
                          className={`w-24 rounded-full border px-2.5 py-0.5 text-center text-xs font-black transition focus:outline-none ${
                            isMatch
                              ? "border-emerald-400 bg-emerald-100/80 text-emerald-900"
                              : val
                                ? "border-amber-400 bg-amber-50 text-amber-900"
                                : "border-slate-300 bg-slate-50 text-slate-700"
                          }`}
                        />
                        <span>{parts[1]}</span>
                      </div>

                      {isMatch && (
                        <Check className="h-4 w-4 shrink-0 stroke-[3] text-emerald-600" />
                      )}
                    </Reveal>
                  );
                })}
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Page 2 Footer */}
      <Reveal
        y={12}
        delay={0.35}
        className="flex items-center justify-between border-t border-slate-100 pt-3"
      >
        <button
          type="button"
          onClick={() => setActiveTab("PAGE_1")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-black text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Page 1: Tables</span>
        </button>

        <span className="text-xs font-bold text-slate-400">
          Click any row or press Enter to advance
        </span>
      </Reveal>
    </div>
  );
}