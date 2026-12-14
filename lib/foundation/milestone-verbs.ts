// lib/foundation/milestone-verbs.ts
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { VerbCategory } from "@prisma/client";
import { groq } from "@/lib/groq";
import { toLanguageCode } from "@/lib/languages";

const CURRICULUM_VERSION = process.env.CURRICULUM_VERSION || "2.2.0";
const CURRICULUM_BUCKET =
  process.env.CURRICULUM_BUCKET ||
  process.env.AWS_S3_BUCKET_NAME ||
  process.env.AWS_BUCKET_NAME ||
  process.env.S3_BUCKET ||
  "spoon-academy";

export const SUPPORTED_SHEET_LANGUAGES = [
  "English",
  "French",
  "Spanish",
] as const;

export interface MilestoneVerbSpec {
  milestoneIndex: number;
  verb: string;
  tense: string;
  category: VerbCategory;
  regularity: "IRREGULAR" | "REGULAR";
  summary: string;
  milestoneTopic?: string;
}

const PRESENT_TENSE_BY_LANG: Record<string, string> = {
  French: "Présent",
  Spanish: "Presente",
  English: "Present Simple",
};

const CORE_6_BY_LANG: Record<
  string,
  Array<{
    verb: string;
    category: VerbCategory;
    regularity: "IRREGULAR" | "REGULAR";
    summary: string;
  }>
> = {
  French: [
    {
      verb: "avoir",
      category: VerbCategory.CORE,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of avoir (to have) for ownership, age, hunger, and everyday expressions.",
    },
    {
      verb: "être",
      category: VerbCategory.CORE,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of être (to be) to describe people, places, professions, and feelings.",
    },
    {
      verb: "aller",
      category: VerbCategory.MOTION,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of aller (to go) for destinations, how you are doing, and everyday movement.",
    },
    {
      verb: "faire",
      category: VerbCategory.ACTION,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of faire (to do / make) for hobbies, sports, weather, and daily tasks.",
    },
    {
      verb: "vouloir",
      category: VerbCategory.INTENT,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of vouloir (to want) to express wishes and polite requests.",
    },
    {
      verb: "pouvoir",
      category: VerbCategory.INTENT,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of pouvoir (can / to be able to) to ask permission and say what is possible.",
    },
  ],
  Spanish: [
    {
      verb: "tener",
      category: VerbCategory.CORE,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of tener (to have) for possession, age, and everyday states.",
    },
    {
      verb: "ser",
      category: VerbCategory.CORE,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of ser (to be) for identity, origin, and professions.",
    },
    {
      verb: "estar",
      category: VerbCategory.CORE,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of estar (to be) for locations, moods, and current states.",
    },
    {
      verb: "ir",
      category: VerbCategory.MOTION,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of ir (to go) for destinations and movement.",
    },
    {
      verb: "hacer",
      category: VerbCategory.ACTION,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of hacer (to do / make) for daily activities and weather.",
    },
    {
      verb: "querer",
      category: VerbCategory.INTENT,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of querer (to want) for requests and desires.",
    },
  ],
  English: [
    {
      verb: "to have",
      category: VerbCategory.CORE,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of to have for possession and everyday expressions.",
    },
    {
      verb: "to be",
      category: VerbCategory.CORE,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of to be for identity, feelings, and location.",
    },
    {
      verb: "to go",
      category: VerbCategory.MOTION,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of to go for movement and daily routines.",
    },
    {
      verb: "to do",
      category: VerbCategory.ACTION,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of to do for tasks and everyday actions.",
    },
    {
      verb: "to want",
      category: VerbCategory.INTENT,
      regularity: "REGULAR",
      summary:
        "Master singular and plural forms of to want for preferences and requests.",
    },
    {
      verb: "to make",
      category: VerbCategory.ACTION,
      regularity: "IRREGULAR",
      summary:
        "Master singular and plural forms of to make for creating and preparing things.",
    },
  ],
};

const FALLBACK_VERBS_BY_LANG: Record<
  string,
  Array<{
    verb: string;
    category: VerbCategory;
    regularity: "IRREGULAR" | "REGULAR";
  }>
> = {
  French: [
    { verb: "prendre", category: VerbCategory.ACTION, regularity: "IRREGULAR" },
    { verb: "venir", category: VerbCategory.MOTION, regularity: "IRREGULAR" },
    { verb: "parler", category: VerbCategory.SOCIAL, regularity: "REGULAR" },
    { verb: "manger", category: VerbCategory.ACTION, regularity: "REGULAR" },
    { verb: "boire", category: VerbCategory.ACTION, regularity: "IRREGULAR" },
    { verb: "voir", category: VerbCategory.SENSES, regularity: "IRREGULAR" },
    { verb: "savoir", category: VerbCategory.MIND, regularity: "IRREGULAR" },
    { verb: "devoir", category: VerbCategory.INTENT, regularity: "IRREGULAR" },
    { verb: "dire", category: VerbCategory.SOCIAL, regularity: "IRREGULAR" },
    { verb: "donner", category: VerbCategory.SOCIAL, regularity: "REGULAR" },
    { verb: "aimer", category: VerbCategory.SOCIAL, regularity: "REGULAR" },
    { verb: "trouver", category: VerbCategory.MIND, regularity: "REGULAR" },
    { verb: "mettre", category: VerbCategory.ACTION, regularity: "IRREGULAR" },
    { verb: "partir", category: VerbCategory.MOTION, regularity: "IRREGULAR" },
    { verb: "comprendre", category: VerbCategory.MIND, regularity: "IRREGULAR" },
    { verb: "attendre", category: VerbCategory.ACTION, regularity: "REGULAR" },
  ],
  Spanish: [
    { verb: "poder", category: VerbCategory.INTENT, regularity: "IRREGULAR" },
    { verb: "hablar", category: VerbCategory.SOCIAL, regularity: "REGULAR" },
    { verb: "comer", category: VerbCategory.ACTION, regularity: "REGULAR" },
    { verb: "beber", category: VerbCategory.ACTION, regularity: "REGULAR" },
    { verb: "venir", category: VerbCategory.MOTION, regularity: "IRREGULAR" },
    { verb: "tomar", category: VerbCategory.ACTION, regularity: "REGULAR" },
    { verb: "ver", category: VerbCategory.SENSES, regularity: "IRREGULAR" },
    { verb: "saber", category: VerbCategory.MIND, regularity: "IRREGULAR" },
    { verb: "decir", category: VerbCategory.SOCIAL, regularity: "IRREGULAR" },
    { verb: "dar", category: VerbCategory.SOCIAL, regularity: "IRREGULAR" },
    { verb: "vivir", category: VerbCategory.CORE, regularity: "REGULAR" },
    { verb: "trabajar", category: VerbCategory.ACTION, regularity: "REGULAR" },
    { verb: "buscar", category: VerbCategory.ACTION, regularity: "REGULAR" },
    { verb: "salir", category: VerbCategory.MOTION, regularity: "IRREGULAR" },
    { verb: "entender", category: VerbCategory.MIND, regularity: "IRREGULAR" },
    { verb: "esperar", category: VerbCategory.ACTION, regularity: "REGULAR" },
  ],
  English: [
    { verb: "to take", category: VerbCategory.ACTION, regularity: "IRREGULAR" },
    { verb: "to come", category: VerbCategory.MOTION, regularity: "IRREGULAR" },
    { verb: "to speak", category: VerbCategory.SOCIAL, regularity: "IRREGULAR" },
    { verb: "to eat", category: VerbCategory.ACTION, regularity: "IRREGULAR" },
    { verb: "to see", category: VerbCategory.SENSES, regularity: "IRREGULAR" },
    { verb: "to know", category: VerbCategory.MIND, regularity: "IRREGULAR" },
    { verb: "to give", category: VerbCategory.SOCIAL, regularity: "IRREGULAR" },
    { verb: "to find", category: VerbCategory.MIND, regularity: "IRREGULAR" },
    { verb: "to work", category: VerbCategory.ACTION, regularity: "REGULAR" },
    { verb: "to need", category: VerbCategory.INTENT, regularity: "REGULAR" },
  ],
};

const VALID_CATEGORIES = new Set<string>([
  "CORE",
  "MOTION",
  "ACTION",
  "INTENT",
  "SOCIAL",
  "MIND",
  "SENSES",
]);

export function normalizeSheetLanguageName(
  raw?: string | null,
  fallback = "French",
): string {
  if (!raw) return fallback;
  const v = raw.trim().toLowerCase();
  if (v === "english" || v.startsWith("en")) return "English";
  if (v === "french" || v.startsWith("fr")) return "French";
  if (v === "spanish" || v.startsWith("es")) return "Spanish";
  return raw;
}

async function fetchMilestoneModuleFromS3(
  targetLanguage: string,
  milestoneIndex: number,
): Promise<{ topic: string; canDo: string } | null> {
  const langCode = toLanguageCode(targetLanguage);
  const key = `curricula/${CURRICULUM_VERSION}/${langCode}.json`;

  try {
    const client = new S3Client({
      region: process.env.AWS_REGION || "us-east-1",
    });
    const out = await client.send(
      new GetObjectCommand({ Bucket: CURRICULUM_BUCKET, Key: key }),
    );
    const bodyStr = await out.Body?.transformToString("utf-8");
    if (!bodyStr) return null;

    const raw = JSON.parse(bodyStr);
    if (!Array.isArray(raw) || raw.length === 0) return null;

    const sorted = [...raw].sort(
      (a, b) =>
        (a.phase ?? 99) - (b.phase ?? 99) ||
        (a.sequence ?? 99) - (b.sequence ?? 99),
    );
    const mod = sorted[milestoneIndex - 1];
    if (!mod) return null;

    const canDo = Array.isArray(mod.can_do)
      ? mod.can_do.join("; ")
      : String(mod.can_do || "");

    return { topic: String(mod.topic || ""), canDo };
  } catch (err) {
    console.warn(`[milestone-verbs] Could not read ${key} from S3:`, err);
    return null;
  }
}

/**
 * Resolves the Present-tense verb for a given Milestone:
 * - Milestones 1–6: Locked Core 6 engine verbs.
 * - Milestones 7+: Reads the real S3 curriculum module (topic + can_do) and picks
 *   the best unused Present-tense verb matching that Milestone!
 */
export async function resolveMilestoneVerbSpec({
  targetLanguage: rawTarget,
  milestoneIndex,
  alreadyUsedVerbs = [],
}: {
  targetLanguage: string;
  milestoneIndex: number;
  alreadyUsedVerbs?: string[];
}): Promise<MilestoneVerbSpec> {
  const targetLang = normalizeSheetLanguageName(rawTarget, "French");
  const presentTense = PRESENT_TENSE_BY_LANG[targetLang] || "Présent";
  const core6 = CORE_6_BY_LANG[targetLang] || CORE_6_BY_LANG.French;

  // 1. Milestones 1–6: Locked Core 6 Engine Verbs
  if (milestoneIndex >= 1 && milestoneIndex <= core6.length) {
    const c = core6[milestoneIndex - 1];
    return {
      milestoneIndex,
      verb: c.verb,
      tense: presentTense,
      category: c.category,
      regularity: c.regularity,
      summary: c.summary,
    };
  }

  // 2. Milestones 7+: Read actual S3 curriculum topic & ask Groq for the best unused Present-tense verb
  const usedSet = new Set(
    [...core6.map((c) => c.verb), ...alreadyUsedVerbs].map((v) =>
      v.trim().toLowerCase(),
    ),
  );
  const s3Module = await fetchMilestoneModuleFromS3(targetLang, milestoneIndex);

  if (s3Module?.topic) {
    try {
      const completion = await groq.chat.completions.create({
        model: "qwen/qwen3.8-27b",
        temperature: 0.2,
        max_completion_tokens: 400,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `You are a language curriculum director for Spoon Academy.
Pick ONE high-frequency ${targetLang} infinitive verb (full 6-person conjugation — NO defective verbs like 'falloir' or 'pleuvoir') in ${presentTense} tense that best matches this Milestone topic.
NEVER pick any verb from the ALREADY USED list.
Return ONLY valid JSON:
{
  "verb": "infinitive in ${targetLang} (lowercase)",
  "category": "ONE OF: CORE | MOTION | ACTION | INTENT | SOCIAL | MIND | SENSES",
  "regularity": "IRREGULAR | REGULAR",
  "summary": "1 short sentence in English explaining what this verb lets the learner express in this Milestone"
}`,
          },
          {
            role: "user",
            content: JSON.stringify({
              targetLanguage: targetLang,
              tense: presentTense,
              milestoneIndex,
              milestoneTopic: s3Module.topic,
              canDo: s3Module.canDo,
              alreadyUsedVerbs: Array.from(usedSet),
            }),
          },
        ],
      });

      const parsed = JSON.parse(
        completion.choices[0]?.message?.content || "{}",
      );
      const pickedVerb = String(parsed.verb || "").trim().toLowerCase();
      if (pickedVerb && !usedSet.has(pickedVerb)) {
        const rawCat = String(parsed.category || "ACTION").toUpperCase();
        const category = VALID_CATEGORIES.has(rawCat)
          ? (rawCat as VerbCategory)
          : VerbCategory.ACTION;
        const regularity =
          String(parsed.regularity || "").toUpperCase() === "REGULAR"
            ? "REGULAR"
            : "IRREGULAR";

        return {
          milestoneIndex,
          verb: pickedVerb,
          tense: presentTense,
          category,
          regularity,
          summary:
            String(parsed.summary || "").trim() ||
            `Master singular and plural ${presentTense} forms of ${pickedVerb} for ${s3Module.topic}.`,
          milestoneTopic: s3Module.topic,
        };
      }
    } catch (err) {
      console.warn(
        `[milestone-verbs] Groq selector failed for M${milestoneIndex}; using fallback:`,
        err,
      );
    }
  }

  // 3. Deterministic Unused Fallback (Always Present Tense)
  const fallbackPool =
    FALLBACK_VERBS_BY_LANG[targetLang] || FALLBACK_VERBS_BY_LANG.French;
  const unused =
    fallbackPool.find((f) => !usedSet.has(f.verb.toLowerCase())) ||
    fallbackPool[(milestoneIndex - 7) % fallbackPool.length];

  return {
    milestoneIndex,
    verb: unused.verb,
    tense: presentTense,
    category: unused.category,
    regularity: unused.regularity,
    summary: `Master singular and plural ${presentTense} forms of ${unused.verb} for everyday ${targetLang} conversation.`,
    milestoneTopic: s3Module?.topic,
  };
}