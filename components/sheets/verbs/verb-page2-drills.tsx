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
} from "lucide-react";
import { useSheet, foldAccents } from "@/context/sheet-context";
import { Reveal } from "@/components/ui/misc/reveal";

export function VerbPage2Drills() {
  const {
    sheet,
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

  const activeQuestionVerb = useMemo(() => {
    if (!activeQuestion) return tables[0]?.verb || sheet.targets?.[0] || "";
    const isT2 =
      activeQuestion.tableId === "t2" ||
      (activeQuestion.id || "").startsWith("s2");
    const tbl = isT2 ? tables[1] || tables[0] : tables[0];
    return (
      tbl?.verb ||
      sheet.targets?.[isT2 ? 1 : 0] ||
      sheet.targets?.[0] ||
      ""
    );
  }, [activeQuestion, tables, sheet.targets]);

  const activePage2ImageUrl = activeQuestionVerb
    ? verbIntroImageUrls[activeQuestionVerb.toLowerCase()]
    : Object.values(verbIntroImageUrls)[0];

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
    <div className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6">
      <div className="space-y-4">
        {/* Page 2 Header */}
        <Reveal
          y={18}
          delay={0.05}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-black tracking-wider text-indigo-800 uppercase">
              Page 2 of 2 • Drills ({answeredCount}/{questions.length})
            </span>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Type in the Spotlight Below (Auto-Fills Your Sheet!)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void checkAnswersAndUnlockAi()}
              className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-indigo-900 bg-gradient-to-b from-indigo-500 to-purple-600 px-3.5 py-2 text-xs font-black text-white shadow-2xs transition hover:brightness-105"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Re-Check Answers &amp; Open AI</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("SUBMIT")}
              className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-800 bg-gradient-to-b from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-black text-white shadow-2xs transition hover:brightness-105"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Upload Paper Photo</span>
            </button>
          </div>
        </Reveal>

        {/* Top Spotlight Bar (With ONE clean dynamic image on the left) */}
        {activeQuestion && (
          <Reveal
            key={`spotlight-q-${activeQuestion.id}`}
            y={22}
            delay={0.12}
            className="flex flex-col gap-4 rounded-3xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/50 via-white to-sky-50/40 p-5 shadow-2xs sm:flex-row sm:items-center"
          >
            {activePage2ImageUrl && (
              <img
                src={activePage2ImageUrl}
                alt={activeQuestionVerb}
                className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-xs sm:h-28 sm:w-28"
              />
            )}

            <div className="flex flex-1 flex-col justify-between gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-indigo-600 px-3 py-1 text-[10px] font-black tracking-wider text-white uppercase">
                  Active Question {activeQuestionIdx + 1} of {questions.length}{" "}
                  • {activeQuestion.sectionTitle || "Drill"} #
                  {activeQuestion.number}
                </span>

                <button
                  type="button"
                  onClick={() => askCoachQuestion(activeQuestion)}
                  className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-black text-indigo-700 transition hover:bg-indigo-50"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>2-Choice Hint</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xl sm:text-2xl font-black text-slate-900">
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
                      placeholder="type verb..."
                      className="w-36 rounded-2xl border-2 border-indigo-400 bg-white px-3 py-1.5 text-center text-lg font-black text-indigo-700 shadow-inner focus:border-blue-600 focus:outline-none"
                    />
                    <span>{splitPrompt[1]}</span>
                  </div>
                  {activeQuestion.translation && (
                    <p className="text-xs font-semibold italic text-slate-400">
                      &ldquo;{activeQuestion.translation}&rdquo;
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={advanceToNextQuestion}
                  className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-blue-800 bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-3 text-xs sm:text-sm font-black text-white shadow-sm transition hover:brightness-105"
                >
                  <span>Next Question</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </Reveal>
        )}

        {/* 2 Columns of 6 Questions */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {sectionGroups.map((group, gIdx) => (
            <Reveal
              key={group.title}
              y={26}
              delay={0.18 + gIdx * 0.12}
              className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xs"
            >
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] font-black tracking-wider text-indigo-900 uppercase">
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
                      y={12}
                      delay={0.24 + gIdx * 0.1 + qIdx * 0.04}
                      className={`flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-xs transition ${
                        isFocused
                          ? "bg-indigo-50/90 ring-2 ring-inset ring-indigo-500"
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
        y={14}
        delay={0.4}
        className="flex items-center justify-between border-t border-slate-100 pt-4"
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