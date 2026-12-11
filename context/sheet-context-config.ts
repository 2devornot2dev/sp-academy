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
  rechargeWithEnergy: () => Promise<void>;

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
}

// ============================================================================
// Pure String & S3 Helpers
// ============================================================================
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

// ============================================================================
// Pedagogical Memory Tricks & Guided Review Queue Builder
// ============================================================================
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
  const steps: GuidedReviewStep[] = [];

  questions.forEach((q) => {
    const typed = (currentAnswers[q.id] || "").trim();
    const correct = (q.correctAnswer || "").trim();
    if (foldAccents(typed) !== foldAccents(correct)) {
      const full = q.fullAnswerSentence || q.prompt.replace(/_{2,}/, correct);
      const { endingTip, coachSpeech } = buildEndingMemoryTrick(
        q.prompt,
        correct,
        q.hint,
      );
      steps.push({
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
        distractorOption:
          q.distractorOption ||
          (correct.toLowerCase() === "suis" ? "ai" : "suis"),
        fullSentence: full,
        translation: q.translation || "",
        coachSpeech,
        endingTip,
      });
    }
  });

  const section1Q =
    questions.find((q) => (q.tableId || "t1") === "t1") || questions[0];
  const section2Q =
    questions.find((q) => q.tableId === "t2") ||
    questions[questions.length - 1];

  [section1Q, section2Q]
    .filter((q): q is SheetQuestionV2 & SheetQuestionItem => Boolean(q))
    .forEach((q, idx) => {
      const correct = (q.correctAnswer || "").trim();
      const distractor =
        q.distractorOption ||
        (correct.toLowerCase() === "suis" ? "sont" : "suis");
      const full = q.fullAnswerSentence || q.prompt.replace(/_{2,}/, correct);
      const subjectWord =
        (q.prompt || "").split(/_{2,}/)[0]?.trim() || "this subject";
      const targetVerb =
        tables[idx]?.verb?.toUpperCase() ||
        targets?.[idx]?.toUpperCase() ||
        `VERB ${idx + 1}`;
      const { endingTip } = buildEndingMemoryTrick(q.prompt, correct, q.hint);

      steps.push({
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
        fullSentence: full,
        translation: q.translation || "",
        endingTip,
        coachSpeech: `Let's practice ${targetVerb}! To say "${
          q.translation || full
        }", which form goes with "${subjectWord}": "${correct}" or "${distractor}"?`,
      });
    });

  return steps;
}