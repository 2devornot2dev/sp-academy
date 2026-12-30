// context/sheet-context-config.ts
import type { UserSheet } from "@/app/actions/spoon-sheet-actions";
import type {
  SheetQuestionItem,
  UploadedSheetFile,
} from "@/components/sheets/sheet-types";
import type {
  VerbIntroItem,
  VerbTable,
  VerbRow,
  SheetQuestionV2,
} from "@/lib/schema/sheet-generation";

export const MAX_VOICE_SECONDS = 600; // Hard 10-minute cap per sheet session

export type ActiveSlideTab = "PAGE_1" | "PAGE_2" | "WHITEBOARD" | "SUBMIT";

export interface WhiteboardCoachCardData {
  targetPhrase: string;
  pronunciationTip?: string;
  meaning?: string;
  emoji?: string;
}

export interface TwoChoiceHintCardData {
  questionId: string;
  number?: number;
  sectionTitle?: string;
  promptCue: string;
  options: [string, string];
  correctAnswer: string;
  fullAnswerSentence?: string;
  emoji: string;
  pickedOption?: string | null;
}

export interface PendingSheetCommand {
  id: number;
  payload: Record<string, unknown>;
}

export interface GradedSheetItem {
  questionId: string;
  written: string;
  expected: string;
  isCorrect: boolean;
  note?: string;
}

// 1) Add `options` to GuidedReviewStep
export interface GuidedReviewStep {
  id: string;
  stepType: "MISTAKE_ENDING" | "PRACTICE_VERB";
  verbLabel: string;
  questionId: string;
  rowId?: string | null;
  number: number;
  sectionTitle: string;
  prompt: string;
  userTyped?: string;
  correctAnswer: string;
  distractorOption: string;
  options: [string, string]; // <-- ADD THIS
  fullSentence: string;
  translation: string;
  coachSpeech: string;
  endingTip: string;
}

export interface TryModalTarget {
  row: VerbRow;
  verb: string;
  tense: string;
}

export interface SheetContentPayload {
  verbIntros?: VerbIntroItem[];
  tables?: VerbTable[];
  questions?: Array<SheetQuestionV2 & SheetQuestionItem>;
  wordAudio?: Record<string, Record<string, string>>;
  verbImages?: Record<string, string>;
}

export interface SheetContextValue {
  sheet: NonNullable<UserSheet>;
  targetLangCode: string;
  verbIntros: VerbIntroItem[];
  verbIntroImageUrls: Record<string, string>;
  tables: VerbTable[];
  questions: Array<SheetQuestionV2 & SheetQuestionItem>;
  isJsonSheet: boolean;
  pageUrls: string[];

  activeTab: ActiveSlideTab;
  setActiveTab: (tab: ActiveSlideTab) => void;
  voiceGender: "male" | "female";
  setVoiceGender: (g: "male" | "female") => void;

  // 3-Touch Learning Hub Integration & Strict Touch Isolation
  activeTouch: 1 | 2 | 3 | null;
  isFromHub: boolean;
  isPathLocked: boolean;
  maxUnlockedTouch: 0 | 1 | 2 | 3;
  isFullSheetUnlocked: boolean;
  isTouch1Only: boolean;
  isTouch2Only: boolean;
  isCurrentTouchAlreadyDone: boolean;
  singularsAnsweredCount: number;
  pluralsAnsweredCount: number;
  saveTouchAndReturnToHub: (touch: 1 | 2) => Promise<void>;

  answers: Record<string, string>;
  setAnswer: (questionId: string, value: string) => void;
  answeredCount: number;

  uploadedFiles: UploadedSheetFile[];
  openFilePicker: () => void;
  removeUploadedFile: (idx: number) => void;

  gradedItems: GradedSheetItem[];
  gradedByQuestionId: Record<string, GradedSheetItem>;

  isAnalyzingSheet: boolean;
  analysisFeedLines: string[];
  reviewSteps: GuidedReviewStep[];
  currentReviewStepIdx: number;
  activeReviewStep: GuidedReviewStep | null;
  selectReviewStep: (idx: number) => void;
  acknowledgeAndAdvanceStep: () => Promise<void>;
  finishAiSessionOnTimeUp: (elapsedSec: number) => Promise<void>;

  isAiSessionLive: boolean;
  setIsAiSessionLive: (live: boolean) => void;
  isStepSolved: boolean;
  setIsStepSolved: (solved: boolean) => void;
  whiteboardCoachCard: WhiteboardCoachCardData | null;
  setWhiteboardCoachCard: (card: WhiteboardCoachCardData | null) => void;

  isSharedWithAi: boolean;
  isSharingAi: boolean;
  isSubmitting: boolean;
  isCompleted: boolean;
  isAiUnlocked: boolean;
  isAiTimeExhausted: boolean;
  isAiReviewFinished: boolean;
  remainingVoiceSeconds: number;

  spriteEnergy: number;
  isRecharging: boolean;
  rechargeWithEnergy: () => Promise<boolean>;
  resetForFreeReplay: () => void;

  highlightedRowId: string | null;
  setHighlightedRowId: (id: string | null) => void;
  highlightRowFromAgent: (rowId: string) => void;

  focusedQuestionId: string | null;
  setFocusedQuestionId: (id: string | null) => void;
  focusQuestionFromAgent: (questionId: string) => void;

  activeChoiceHint: TwoChoiceHintCardData | null;
  setActiveChoiceHint: (hint: TwoChoiceHintCardData | null) => void;
  pendingCommand: PendingSheetCommand | null;

  tryModalTarget: TryModalTarget | null;
  openTryModal: (row: VerbRow, verb: string, tense: string) => void;
  closeTryModal: () => void;
  rowScores: Record<string, number>;
  saveRowScore: (rowId: string, score: number) => void;

  speakText: (text: string, speed?: number) => void;
  playRowAudio: (row: VerbRow, phrase: string, speed?: number) => Promise<void>;
  askCoachQuestion: (q: SheetQuestionV2) => void;
  checkAnswersAndUnlockAi: () => Promise<void>;
  submitPhotoAndGrade: () => Promise<void>;

  
  // Page 1 audio gate (Touch 1, 2, and 3)
  heardRows: Record<string, boolean>;
  markRowHeard: (rowId: string) => void;
  heardPage1Count: number;
  page1TotalCount: number;
  allPage1Heard: boolean;
  isDrillsLocked: boolean;
}

export function slugUnicode(text: string): string {
  return (text || "")
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function foldAccents(s: string): string {
  return (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function collectAllS3KeysToPresign(
  tables: VerbTable[],
  wordAudioMap: Record<string, Record<string, string>>,
  verbIntros: VerbIntroItem[],
  verbImagesMap?: Record<string, string>,
): string[] {
  const keys: string[] = [];

  for (const t of tables) {
    for (const r of t.rows || []) {
      const map = r.audioKeys as Record<string, string> | undefined;
      if (map) {
        Object.values(map).forEach((k) => {
          if (k && !k.startsWith("http")) keys.push(k);
        });
      }
    }
  }

  for (const genderMap of Object.values(wordAudioMap)) {
    if (genderMap && typeof genderMap === "object") {
      Object.values(genderMap).forEach((k) => {
        if (k && typeof k === "string" && !k.startsWith("http")) {
          keys.push(k);
        }
      });
    }
  }

  for (const intro of verbIntros) {
    if (intro.imageKey && !intro.imageKey.startsWith("http")) {
      keys.push(intro.imageKey);
    }
  }

  if (verbImagesMap && typeof verbImagesMap === "object") {
    Object.values(verbImagesMap).forEach((k) => {
      if (k && typeof k === "string" && !k.startsWith("http")) {
        keys.push(k);
      }
    });
  }

  return Array.from(new Set(keys));
}

export function resolveVerbIntroImageUrls(
  verbIntros: VerbIntroItem[],
  verbImagesMap: Record<string, string> | undefined,
  signedUrls: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  const map = verbImagesMap || {};

  verbIntros.forEach((intro) => {
    const rawKey = intro.imageKey || map[intro.verb];
    if (!rawKey) return;
    const url = rawKey.startsWith("http") ? rawKey : signedUrls[rawKey];
    if (url) out[intro.verb.toLowerCase()] = url;
  });

  Object.entries(map).forEach(([verb, rawKey]) => {
    if (!rawKey) return;
    const url = rawKey.startsWith("http") ? rawKey : signedUrls[rawKey];
    if (url) out[verb.toLowerCase()] = url;
  });

  return out;
}

export function buildEndingMemoryTrick(
  prompt: string,
  correct: string,
  hint?: string | null,
): { endingTip: string; coachSpeech: string } {
  const c = correct.trim();
  const full = prompt.replace(/_{2,}/, c);
  const pLow = prompt.trim().toLowerCase();

  if (pLow.startsWith("nous")) {
    return {
      endingTip: `With "Nous" (we), French verbs almost always end in "-ons" → ${c}.`,
      coachSpeech: `Quick ending rule: with "Nous", look for the O-N-S ending: "${full}". Tap Got It below to move on!`,
    };
  }
  if (pLow.startsWith("vous")) {
    return {
      endingTip: `With "Vous" (you), match the "-ez" or "-êtes" ending → ${c}.`,
      coachSpeech: `With "Vous", we use "${c}", so the sentence is "${full}". Tap Got It below to continue!`,
    };
  }
  if (pLow.startsWith("tu")) {
    return {
      endingTip: `With "Tu" (you), French verbs end in a silent "-s" → ${c}.`,
      coachSpeech: `Memory trick for "Tu": it always takes a silent S at the end: "${full}". Tap Got It below!`,
    };
  }
  if (pLow.startsWith("ils") || pLow.startsWith("elles")) {
    return {
      endingTip: `With "Ils / Elles" (they), use the "-ont" nasal ending → ${c}.`,
      coachSpeech: `For plural "Ils" or "Elles", use the O-N-T ending: "${full}". Tap Got It below!`,
    };
  }
  return {
    endingTip: hint || `Match the subject pronoun to "${c}" → ${full}.`,
    coachSpeech: `Here the subject takes "${c}": "${full}". Tap Got It below to continue!`,
  };
}

export function buildGuidedReviewQueue({
  questions,
  tables,
  targets,
  currentAnswers,
}: {
  questions: Array<SheetQuestionV2 & SheetQuestionItem>;
  tables: VerbTable[];
  targets?: string[] | null;
  currentAnswers: Record<string, string>;
}): GuidedReviewStep[] {
  const mistakeSteps: GuidedReviewStep[] = [];

  // Inside mistakeSteps (questions.forEach):
  questions.forEach((q) => {
    const typed = (currentAnswers[q.id] || "").trim();
    const correct = (q.correctAnswer || "").trim();
    if (foldAccents(typed) !== foldAccents(correct)) {
      const full = q.fullAnswerSentence || q.prompt.replace(/_{2,}/, correct);
      const distractor =
        q.distractorOption &&
        q.distractorOption.trim().toLowerCase() !== correct.toLowerCase()
          ? q.distractorOption.trim()
          : correct.toLowerCase() === "suis"
            ? "ai"
            : "suis";
      const options: [string, string] =
        Math.random() < 0.5 ? [correct, distractor] : [distractor, correct];
      const { endingTip, coachSpeech } = buildEndingMemoryTrick(
        q.prompt,
        correct,
        q.hint,
      );
      mistakeSteps.push({
        id: `repair-${q.id}`,
        stepType: "MISTAKE_ENDING",
        verbLabel: q.sectionTitle || "Verb Ending Rule",
        questionId: q.id,
        rowId: q.rowId,
        number: q.number,
        sectionTitle: q.sectionTitle || "Exercise",
        prompt: q.prompt,
        userTyped: typed || "blank",
        correctAnswer: correct,
        distractorOption: distractor,
        options,
        fullSentence: full,
        translation: q.translation || "",
        coachSpeech,
        endingTip,
      });
    }
  });

  const t1Questions = questions.filter((q) => (q.tableId || "t1") === "t1");
  const t2Questions = questions.filter((q) => q.tableId === "t2");

  const pickedPractice: Array<{
    q: SheetQuestionV2 & SheetQuestionItem;
    verbIdx: number;
  }> = [];

  t1Questions
    .slice(0, 2)
    .forEach((q) => pickedPractice.push({ q, verbIdx: 0 }));
  t2Questions
    .slice(0, 2)
    .forEach((q) => pickedPractice.push({ q, verbIdx: 1 }));

  if (pickedPractice.length === 0) {
    questions
      .slice(0, 4)
      .forEach((q, i) => pickedPractice.push({ q, verbIdx: i < 2 ? 0 : 1 }));
  }

  const v1Name = tables[0]?.verb || targets?.[0] || "Verb 1";
  const v2Name = tables[1]?.verb || targets?.[1] || v1Name;
  const verbsJoined = v1Name === v2Name ? v1Name : `${v1Name} and ${v2Name}`;

  // Balanced Fisher-Yates shuffle so correct answers aren't always left (or all 4 on one side)
  const correctFirstFlags =
    pickedPractice.length <= 1
      ? [Math.random() < 0.5]
      : pickedPractice.map((_, i) => i % 2 === 0);
  for (let i = correctFirstFlags.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [correctFirstFlags[i], correctFirstFlags[j]] = [
      correctFirstFlags[j],
      correctFirstFlags[i],
    ];
  }

  const practiceSteps: GuidedReviewStep[] = pickedPractice.map(
    ({ q, verbIdx }, idx) => {
      const correct = (q.correctAnswer || "").trim();
      const distractor =
        q.distractorOption &&
        q.distractorOption.trim().toLowerCase() !== correct.toLowerCase()
          ? q.distractorOption.trim()
          : correct.toLowerCase() === "suis"
            ? "sont"
            : "suis";
      const options: [string, string] = correctFirstFlags[idx]
        ? [correct, distractor]
        : [distractor, correct];
      const full = q.fullAnswerSentence || q.prompt.replace(/_{2,}/, correct);
      const subjectWord =
        (q.prompt || "").split(/_{2,}/)[0]?.trim() || "this subject";
      const targetVerb =
        tables[verbIdx]?.verb?.toUpperCase() ||
        targets?.[verbIdx]?.toUpperCase() ||
        `PART ${verbIdx + 1}`;
      const { endingTip } = buildEndingMemoryTrick(q.prompt, correct, q.hint);

      const translation = (q.translation || "").trim();
      const practicePrompt = translation
        ? `How do you say "${translation}"? Pick the right verb below!`
        : `Which verb matches "${subjectWord}"? Pick the right verb below!`;

      return {
        id: `practice-${q.id}-${idx}`,
        stepType: "PRACTICE_VERB",
        verbLabel: `Practice ${targetVerb}`,
        questionId: q.id,
        rowId: q.rowId,
        number: q.number,
        sectionTitle: q.sectionTitle || targetVerb,
        prompt: q.prompt,
        correctAnswer: correct,
        distractorOption: distractor,
        options,
        fullSentence: full,
        translation,
        endingTip,
        coachSpeech: `Round ${idx + 1} of ${pickedPractice.length}: ${practicePrompt}`,
      };
    },
  );

  const allSteps = [...mistakeSteps, ...practiceSteps];

  if (allSteps.length > 0) {
    if (mistakeSteps.length === 0) {
      allSteps[0].coachSpeech = `Awesome job getting all ${questions.length} answers right on ${verbsJoined}! Let's lock them in with 4 quick pronunciation rounds. ${allSteps[0].coachSpeech}`;
    } else {
      allSteps[0].coachSpeech = `Nice work on the drills! You got ${
        questions.length - mistakeSteps.length
      } out of ${questions.length} right. Let's quickly review ${
        mistakeSteps.length
      } ending${mistakeSteps.length > 1 ? "s" : ""} first. ${
        allSteps[0].coachSpeech
      }`;
    }
  }

  return allSteps;
}
