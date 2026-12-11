// components/sheets/verbs/verb-ending-patterns.ts
import type { VerbIntroItem, VerbTable } from "@/lib/schema/sheet-generation";

export interface ResolvedEndingPattern {
  badge: string;
  formula: string;
  rules: string[];
  earTrick: string;
}

export function resolveEndingPattern(
  table: VerbTable,
  intro: VerbIntroItem | undefined,
  targetLangCode: string,
): ResolvedEndingPattern {
  if (
    intro?.endingRules &&
    intro.endingRules.length > 0 &&
    intro.endingFormula
  ) {
    return {
      badge:
        intro.patternBadge ||
        (intro.isIrregular
          ? "⚡ Special Irregular Verb"
          : "📐 Regular Ending Pattern"),
      formula: intro.endingFormula,
      rules: intro.endingRules,
      earTrick:
        intro.earTrick ||
        "Listen closely to how the subject pronoun flows into the verb.",
    };
  }

  const v = table.verb.trim().toLowerCase();
  const lang = (targetLangCode || "fr").slice(0, 2).toLowerCase();
  const forms = (table.rows || []).map((r) => r.conjugation).join(" • ");

  if (lang === "fr") {
    if (v === "avoir") {
      return {
        badge: "⚡ Special Engine Verb (Irregular)",
        formula: `6 Core Forms: ${forms || "ai • as • a • avons • avez • ont"}`,
        rules: [
          '"Tu" S-Rule: Almost every French verb after Tu ends in a silent -s (Tu as).',
          "Plural Rhymes: Nous ends in -ons (avons) and Vous ends in -ez (avez).",
          "Plural Nasal: Ils / Elles takes -ont (Ils ont)—watch the 'z' liaison sound!",
        ],
        earTrick:
          "Out loud, 'tu as' and 'il a' both sound like a single vowel 'ah'—the final -s on 'as' is completely silent!",
      };
    }
    if (v === "être" || v === "etre") {
      return {
        badge: "⚡ Special Engine Verb (Irregular)",
        formula: `6 Core Forms: ${forms || "suis • es • est • sommes • êtes • sont"}`,
        rules: [
          "Singular S-S-T Pattern: Je suis (-s), Tu es (-s), Il/Elle est (-t).",
          "Rebel Plurals: Être is the rare verb where Nous/Vous don't use -ons/-ez (sommes / êtes).",
          "Twin Plural Ending: Ils sont (-ont) rhymes directly with Ils ont!",
        ],
        earTrick:
          "Out loud, 'tu es' and 'il est' sound 100% identical ('eh') because the final -s and -t are silent!",
      };
    }
    if (v.endsWith("er") && v !== "aller") {
      const stem = table.verb.slice(0, -2).toUpperCase();
      return {
        badge: "📐 Regular -ER Verb Pattern (90% of French Verbs!)",
        formula: `Stem ${stem}- + Endings: -e, -es, -e, -ons, -ez, -ent`,
        rules: [
          `Singulars: Drop -er from ${table.verb} and add -e (Je), -es (Tu), -e (Il/Elle).`,
          "Group Plurals: Add -ons for Nous (we) and -ez for Vous (you all / formal).",
          "They Rule: Add -ent for Ils/Elles (the -ent is ALWAYS 100% silent!).",
        ],
        earTrick:
          "Golden French Secret: Je, Tu, Il/Elle, and Ils/Elles ALL sound 100% identical out loud because -e, -es, and -ent are silent!",
      };
    }
  }

  return {
    badge: "🔑 Core Verb Ending Pattern",
    formula: `Forms: ${forms}`,
    rules: [
      `First Person: ${table.rows?.[0]?.subject || "1st"} → ${table.rows?.[0]?.conjugation || ""} (${table.rows?.[0]?.translation || ""})`,
      `Second Person: ${table.rows?.[1]?.subject || "2nd"} → ${table.rows?.[1]?.conjugation || ""} (${table.rows?.[1]?.translation || ""})`,
      `Plural Forms: ${table.rows?.[3]?.conjugation || ""} / ${table.rows?.[4]?.conjugation || ""} / ${table.rows?.[5]?.conjugation || ""}`,
    ],
    earTrick:
      "Tap the speaker icon on each row below to hear how the subject pronoun links into the verb ending.",
  };
}