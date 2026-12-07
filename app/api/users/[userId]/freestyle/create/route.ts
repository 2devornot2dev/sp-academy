// app/api/users/[userId]/freestyle/create/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { groq } from "@/lib/groq";
import { getFreestyleTutor, getTutorVoiceId } from "@/lib/freestyle/tutors";
import { getStartOfToday } from "@/lib/upstash";
import { getPresignedImageUrl } from "@/lib/aws/services/s3-presigned-url";

const PERSONA_STYLES: Record<string, string> = {
  FRIENDLY: "warm, patient, and encouraging",
  COACH: "energetic, direct, and encouraging",
  LOCAL: "relaxed, casual everyday tone",
  PRO: "polite, clear, and professional tone",
};

type NormalizedLevel = "ZERO" | "EASY" | "MEDIUM" | "FLUENT";

function normalizeLevel(raw?: string | null): NormalizedLevel {
  const val = String(raw || "")
    .trim()
    .toUpperCase();
  if (val === "ZERO" || val === "A0" || val === "0" || val === "STARTER") {
    return "ZERO";
  }
  if (val === "EASY" || val === "BEGINNER" || val === "A1") {
    return "EASY";
  }
  if (
    val === "MEDIUM" ||
    val === "INTERMEDIATE" ||
    val === "A2" ||
    val === "B1" ||
    val === "B2"
  ) {
    return "MEDIUM";
  }
  if (
    val === "FLUENT" ||
    val === "ADVANCED" ||
    val === "NATIVE" ||
    val === "C1" ||
    val === "C2"
  ) {
    return "FLUENT";
  }
  return "EASY";
}

interface Params {
  params: Promise<{
    userId: string;
  }>;
}

function extractJsonObject(raw: string): any {
  const withoutThink = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*$/gi, "")
    .replace(/^```(?:json)?\s*|\s*```$/gim, "")
    .trim();
  const match = withoutThink.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("No JSON object found in model output");
  return JSON.parse(match[0]);
}

function defaultReplyForLang(targetLanguage: string): {
  starter: string;
  translation: string;
} {
  if (targetLanguage.startsWith("es")) {
    return { starter: "Sí, ¿y tú?", translation: "Yes, and you?" };
  }
  if (targetLanguage.startsWith("en")) {
    return { starter: "Yes, and you?", translation: "Yes, and you?" };
  }
  return { starter: "Oui, et toi ?", translation: "Yes, and you?" };
}

/** Default book-discussion sentence starters (how to retell/react/answer — never plot spoilers!) */
function defaultBookStartersForLevel(
  level: NormalizedLevel,
  targetLanguage: string,
): { chunks: string[]; translations: string[] } {
  const isEs = targetLanguage.startsWith("es");
  const isEn = targetLanguage.startsWith("en");

  if (level === "ZERO") {
    if (isEs) {
      return {
        chunks: ["Es la historia de", "Me gusta mucho", "Al final"],
        translations: [
          "It's the story of...",
          "I really like...",
          "At the end...",
        ],
      };
    }
    if (isEn) {
      return {
        chunks: ["It is about", "I really like", "At the end"],
        translations: ["It is about...", "I really like...", "At the end..."],
      };
    }
    return {
      chunks: ["C'est l'histoire de", "J'aime bien", "À la fin"],
      translations: [
        "It's the story of...",
        "I really like...",
        "At the end...",
      ],
    };
  }

  if (level === "EASY") {
    if (isEs) {
      return {
        chunks: ["Me gustó cuando", "Al principio", "Mi parte favorita es"],
        translations: [
          "I liked when...",
          "At the beginning...",
          "My favorite part is...",
        ],
      };
    }
    if (isEn) {
      return {
        chunks: ["I liked when", "At the beginning", "My favorite part is"],
        translations: [
          "I liked when...",
          "At the beginning...",
          "My favorite part is...",
        ],
      };
    }
    return {
      chunks: [
        "J'ai aimé quand",
        "Au début de l'histoire",
        "Mon moment préféré",
      ],
      translations: [
        "I liked when...",
        "At the start of the story...",
        "My favorite moment...",
      ],
    };
  }

  if (isEs) {
    return {
      chunks: [
        "Lo que más me gustó",
        "Me pareció gracioso cuando",
        "Al final de la historia",
      ],
      translations: [
        "What I liked most...",
        "I found it funny when...",
        "At the end of the story...",
      ],
    };
  }
  if (isEn) {
    return {
      chunks: [
        "What I liked most",
        "I thought it was funny when",
        "By the end of the story",
      ],
      translations: [
        "What I liked most...",
        "I thought it was funny when...",
        "By the end of the story...",
      ],
    };
  }
  return {
    chunks: [
      "Ce qui m'a plu",
      "J'ai trouvé drôle quand",
      "À la fin de l'histoire",
    ],
    translations: [
      "What I liked...",
      "I found it funny when...",
      "At the end of the story...",
    ],
  };
}

function defaultOpeningForLevel(
  level: NormalizedLevel,
  targetLanguage: string,
  firstName: string,
  bookTitle?: string,
): string {
  const isEs = targetLanguage.startsWith("es");
  const isEn = targetLanguage.startsWith("en");

  if (bookTitle) {
    if (level === "ZERO") {
      if (isEs) return `¡Hola ${firstName}! Háblame de «${bookTitle}».`;
      if (isEn) return `Hi ${firstName}! Tell me about "${bookTitle}".`;
      return `Bonjour ${firstName} ! Raconte-moi « ${bookTitle} » !`;
    }
    if (isEs)
      return `¡Hola ${firstName}! Leíste «${bookTitle}». ¿De qué trata la historia?`;
    if (isEn)
      return `Hi ${firstName}! You read "${bookTitle}". Tell me what happens in the story!`;
    return `Bonjour ${firstName} ! Tu as lu « ${bookTitle} ». Raconte-moi l'histoire !`;
  }

  if (level === "ZERO") {
    if (isEs) return `¡Hola ${firstName}! ¿Qué tal?`;
    if (isEn) return `Hi ${firstName}! How are you?`;
    return `Bonjour ${firstName} ! Ça va ?`;
  }
  if (level === "EASY") {
    if (isEs) return `¡Hola ${firstName}! ¿Qué quieres hacer hoy?`;
    if (isEn) return `Hi ${firstName}! What do you want to do today?`;
    return `Bonjour ${firstName} ! Tu fais quoi aujourd'hui ?`;
  }
  if (isEs) return `¡Hola ${firstName}! ¿Qué te gustaría hacer hoy?`;
  if (isEn) return `Hey ${firstName}! How is your day going so far?`;
  return `Bonjour ${firstName} ! Dis-moi, comment se passe ta journée ?`;
}

export async function POST(request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { userId } = await params;

    if (user.id !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    const firstName = user.firstName || "Learner";
    const userAvatarUrl =
      (user as any).avatarUrl || (user as any).image || null;

    const body = await request.json();

    // ========================================================================
    // BRANCH A: LIVE TUTOR NOTEPAD + USER TRANSLATION (`action === "ANALYZE_TURN"`)
    // ========================================================================
    if (body.action === "ANALYZE_TURN") {
      const {
        userText = "",
        aiContext = "",
        nativeLanguage = "en-US",
        targetLanguage = "fr-FR",
      } = body;

      if (!userText || !userText.trim()) {
        return NextResponse.json({ skip: true });
      }

      try {
        const completion = await groq.chat.completions.create({
          model: "qwen/qwen3.8-27b",
          temperature: 0.2,
          max_completion_tokens: 900,
          reasoning_effort: "low",
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `You are a live language tutor writing a quick sticky note on a notepad while ${firstName} speaks ${targetLanguage}.
Note: "${userText}" comes from speech-to-text, so COMPLETELY IGNORE punctuation, capitalization, or missing question marks!
Focus ONLY on spoken grammar, verb conjugation, gender agreement, or natural word choice in response to: "${aiContext}".

Output ONLY a JSON object:
{
  "userTranslation": "Accurate, natural translation of what the learner said ('${userText}') into ${nativeLanguage}",
  "hasCorrection": boolean,
  "category": "GRAMMAR" | "GENDER" | "VOCABULARY",
  "severity": "MINOR" | "MAJOR",
  "userSaid": "${userText}",
  "nativeWay": "The natural, corrected way to say what the user meant in ${targetLanguage} (or a slightly richer native upgrade if they made 0 mistakes)",
  "nativeTranslation": "Translation of nativeWay in ${nativeLanguage}",
  "quickWhy": "1 ultra-short, friendly 8-to-14 word tip in ${nativeLanguage} explaining why"
}`,
            },
            {
              role: "user",
              content: `Partner said: "${aiContext}"\nLearner said: "${userText}"`,
            },
          ],
        });

        const raw = completion.choices[0]?.message?.content || "{}";
        const parsed = extractJsonObject(raw);

        return NextResponse.json({
          userTranslation: parsed.userTranslation || "",
          hasCorrection: Boolean(parsed.hasCorrection),
          category: parsed.category || "GRAMMAR",
          severity: parsed.severity || "MINOR",
          userSaid: userText,
          nativeWay: parsed.nativeWay || userText,
          nativeTranslation: parsed.nativeTranslation || "",
          quickWhy:
            parsed.quickWhy ||
            "Great effort! Here is a natural native way to phrase that.",
        });
      } catch {
        return NextResponse.json({ skip: true });
      }
    }

    // ========================================================================
    // BRANCH B: DYNAMIC COACHING HINT + AI TRANSLATION (`action === "HINT"`)
    // ========================================================================
    if (body.action === "HINT") {
      const {
        aiText = "",
        aiTranslation = "",
        nextTargetChunk = "",
        level: rawHintLevel = "ZERO",
        nativeLanguage = "en-US",
        targetLanguage = "fr-FR",
      } = body;

      const hintLevel = normalizeLevel(rawHintLevel);
      const fallbackReply = defaultReplyForLang(targetLanguage);

      try {
        const completion = await groq.chat.completions.create({
          model: "qwen/qwen3.8-27b",
          temperature: 0.4,
          max_completion_tokens: 900,
          reasoning_effort: "low",
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `You are a live language coach helping ${firstName} (level: ${hintLevel}) reply to their conversation partner in ${targetLanguage}.
The AI partner just said: "${aiText}".
${
  nextTargetChunk
    ? `Sentence Starter / Target Frame to help them start their thought: "${nextTargetChunk}".`
    : "All 3 session phrase goals are complete! Give them a natural sentence starter or short way to keep the conversation flowing."
}

IMPORTANT: Give them a helpful sentence starter or way to frame their response—do NOT turn this into a trivia answer key.

Output ONLY a JSON object with 4 keys:
{
  "aiTranslation": "Exact natural translation of '${aiText}' into ${nativeLanguage}",
  "coachingTip": "1 short, punchy nudge in ${nativeLanguage} guiding ${firstName} on how to start or frame their reply (max 14 words)",
  "starter": "A natural reply starter or 1-sentence example in ${targetLanguage} responding to '${aiText}' (${
    hintLevel === "ZERO"
      ? "STRICT MAX 3-5 very easy words"
      : hintLevel === "EASY"
        ? "STRICT MAX 4-7 simple A1 words"
        : "natural conversational length"
  })",
  "translation": "Exact translation of 'starter' in ${nativeLanguage}"
}`,
            },
            {
              role: "user",
              content: `Generate live reply coaching and translation for: "${aiText}"`,
            },
          ],
        });

        const raw = completion.choices[0]?.message?.content || "{}";
        const parsed = extractJsonObject(raw);

        return NextResponse.json({
          aiTranslation: parsed.aiTranslation || aiTranslation || "",
          coachingTip:
            parsed.coachingTip ||
            (nextTargetChunk
              ? `Start your reply with "${nextTargetChunk}..." and share what you remember!`
              : "Keep the flow going—share your thought and ask a question back!"),
          starter: parsed.starter || nextTargetChunk || fallbackReply.starter,
          translation: parsed.translation || fallbackReply.translation,
        });
      } catch {
        return NextResponse.json({
          aiTranslation: aiTranslation || "",
          coachingTip: nextTargetChunk
            ? `Start your sentence with "${nextTargetChunk}..."!`
            : "Answer naturally in your own words!",
          starter: nextTargetChunk || fallbackReply.starter,
          translation: fallbackReply.translation,
        });
      }
    }

    // ========================================================================
    // BRANCH C: CREATE NEW 3-MIN FREESTYLE SESSION (Tier & Daily Cap Guard)
    // ========================================================================
    const entitlements = await getUserEntitlements(userId);

    if (entitlements.dailyFreestyleMax <= 0) {
      return NextResponse.json(
        {
          error:
            "AI Conversation Arena requires Beta Founder or Unlimited+. Upgrade to unlock daily live sprints!",
          requiresUpgrade: true,
        },
        { status: 403 },
      );
    }

    if (entitlements.isTrial) {
      const trialUsedCount = await prisma.freestyleSession.count({
        where: {
          userId,
          status: { in: ["REVIEW_PENDING", "REVIEWED"] },
          isFoundation: false,
        },
      });

      if (trialUsedCount >= 1) {
        return NextResponse.json(
          {
            error:
              "You've used your 1 free Trial AI conversation! Upgrade to Beta Founder for 5 daily live sprints.",
            requiresUpgrade: true,
          },
          { status: 403 },
        );
      }
    } else {
      const startOfToday = getStartOfToday();
      const todayUsedCount = await prisma.freestyleSession.count({
        where: {
          userId,
          status: { in: ["REVIEW_PENDING", "REVIEWED"] },
          createdAt: { gte: startOfToday },
          isFoundation: false,
        },
      });

      if (todayUsedCount >= entitlements.dailyFreestyleMax) {
        return NextResponse.json(
          {
            error: `You've reached today's limit of ${entitlements.dailyFreestyleMax} AI conversations. Come back tomorrow!`,
            requiresUpgrade: entitlements.plan === "FOUNDER",
          },
          { status: 429 },
        );
      }
    }

    const {
      mode: rawMode = "FOCUSED",
      level: rawLevel = "EASY",
      persona = "FRIENDLY",
      topic: rawTopic,
      bookSlug,
      voiceGender = "female",
      nativeLanguage = "en-US",
      targetLanguage = "fr-FR",
    } = body;

    const isSurpriseInCustom =
      rawMode === "SPECIFIC" &&
      (!rawTopic ||
        String(rawTopic).trim() === "" ||
        String(rawTopic).trim().toUpperCase() === "SURPRISE_ME" ||
        String(rawTopic).trim().toLowerCase() === "surprise me");

    const mode = isSurpriseInCustom ? "RANDOM" : rawMode;
    const topic = isSurpriseInCustom ? undefined : rawTopic;

    let level = normalizeLevel(rawLevel);

    // ========================================================================
    // BOOK MODE CONTEXT RESOLUTION (Last Read Book + All 8 Pages)
    // ========================================================================
    let bookContext: {
      slug: string;
      title: string;
      characterName: string;
      synopsis: string;
      levelBand: string;
      pages: Array<{
        pageNumber: number;
        textTarget: string;
        textNative: string;
        imageS3Key: string | null;
        imageUrl: string | null;
        vocabWord?: string;
      }>;
    } | null = null;

    if (mode === "BOOK") {
      try {
        const dbBook = bookSlug
          ? await prisma.spoonBook.findFirst({
              where: { slug: bookSlug },
              include: { character: true },
            })
          : await prisma.spoonBook.findFirst({
              where: {
                isPublished: true,
                progress: { some: { userId } },
              },
              include: {
                character: true,
                progress: {
                  where: { userId },
                  orderBy: { updatedAt: "desc" },
                  take: 1,
                },
              },
              orderBy: { updatedAt: "desc" },
            });

        if (dbBook) {
          const translations = (dbBook.translations || {}) as Record<
            string,
            any
          >;
          const edition =
            translations[targetLanguage] ||
            translations["fr-FR"] ||
            translations[Object.keys(translations)[0]];

          const rawBookLevel =
            dbBook.levelBand || dbBook.character?.levelBand || "beginner";
          if (!body.level) {
            level = normalizeLevel(rawBookLevel);
          }

          const rawPages = Array.isArray(edition?.pages) ? edition.pages : [];

          const rawImageKeys = Array.isArray(dbBook.pageImageS3Keys)
            ? dbBook.pageImageS3Keys
            : [];
          const resolvedPageImageUrls = await Promise.all(
            rawImageKeys.map(async (key) => {
              if (!key) return null;
              if (key.startsWith("http://") || key.startsWith("https://")) {
                return key;
              }
              try {
                return await getPresignedImageUrl(key);
              } catch {
                return null;
              }
            }),
          );

          const formattedPages = rawPages.map((p: any, idx: number) => {
            const sents = Array.isArray(p?.sentences) ? p.sentences : [];
            const textTarget = sents
              .map((s: any) => s?.textTarget || "")
              .filter(Boolean)
              .join(" ");
            const textNative = sents
              .map((s: any) => s?.textNative || "")
              .filter(Boolean)
              .join(" ");
            const firstDef = Array.isArray(p?.definitions)
              ? p.definitions[0]
              : null;

            return {
              pageNumber: p?.pageNumber ?? idx + 1,
              textTarget,
              textNative,
              imageS3Key: rawImageKeys[idx] || null,
              imageUrl: resolvedPageImageUrls[idx] || null,
              vocabWord: firstDef?.word
                ? `${firstDef.word} (${firstDef.translation || ""})`
                : undefined,
            };
          });

          bookContext = {
            slug: dbBook.slug,
            title: edition?.title || dbBook.slug,
            characterName:
              dbBook.character?.name || dbBook.characterName || "Spoon Story",
            synopsis: edition?.synopsis || "",
            levelBand: rawBookLevel,
            pages: formattedPages,
          };
        }
      } catch (e) {
        console.warn("[freestyle/create] Failed to load book context:", e);
      }
    }

    const isBeginnerLevel = level === "ZERO" || level === "EASY";

    // ========================================================================
    // ALWAYS RESOLVE ACTIVE MILESTONE INDEX (Standard + Hard Mode, ALL Modes!)
    // So completing ANY conversation mode (Focused, Book Talk, Custom, Debate)
    // tags the right milestoneIndex to unlock the active Standard or Hard Boss.
    // ========================================================================
    let currentMilestoneIndex = 1;
    const primaryPerSpoon: string[] = [];
    const speakablePhrases: string[] = [];
    const spoonThemes: string[] = [];

    try {
      const userCourses = await prisma.foundationCourse.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          isHardMode: true,
          lessons: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              orderIndex: true,
              title: true,
              completedAt: true,
              lessonHandoff: true,
              grammarContent: true,
              visualContent: true,
              freestyle: true,
            },
          },
          foundationBridges: {
            select: { bridgeIndex: true, passed: true },
          },
          foundationBossStages: {
            orderBy: { milestoneIndex: "asc" },
            select: { milestoneIndex: true, passed: true },
          },
        },
      });

      const hardCourseCandidate = userCourses.find((c) => c.isHardMode);
      const standardCourseCandidate = userCourses.find((c) => !c.isHardMode);

      const hardHasActiveBoss = Boolean(
        hardCourseCandidate?.foundationBossStages.some((b) => !b.passed),
      );
      const standardHasActiveBoss = Boolean(
        standardCourseCandidate?.foundationBossStages.some((b) => !b.passed),
      );

      // Priority: Hard track if waiting on a Hard Boss (and Standard isn't), else Standard track if active, else Hard track
      const activeCourse =
        (hardHasActiveBoss && !standardHasActiveBoss
          ? hardCourseCandidate
          : standardCourseCandidate) ||
        hardCourseCandidate ||
        userCourses[0] ||
        null;

      if (activeCourse && activeCourse.lessons.length > 0) {
        const bridgeByIndex = new Map(
          activeCourse.foundationBridges.map((b) => [b.bridgeIndex, b]),
        );
        const bossByMilestone = new Map(
          activeCourse.foundationBossStages.map((b) => [b.milestoneIndex, b]),
        );

        let activeOrder =
          activeCourse.lessons[activeCourse.lessons.length - 1].orderIndex;

        for (const l of activeCourse.lessons) {
          const bridge = bridgeByIndex.get(l.orderIndex);
          if (!l.completedAt || !bridge || !bridge.passed) {
            activeOrder = l.orderIndex;
            break;
          }
          if (l.orderIndex % 3 === 0) {
            const boss = bossByMilestone.get(l.orderIndex / 3);
            if (!boss || !boss.passed) {
              activeOrder = l.orderIndex;
              break;
            }
          }
        }

        currentMilestoneIndex = Math.ceil(activeOrder / 3);

        // Extract Spoon chunks only when in FOCUSED mode
        if (mode === "FOCUSED") {
          const startOrder = (currentMilestoneIndex - 1) * 3 + 1;
          const endOrder = currentMilestoneIndex * 3;
          const milestoneLessons = activeCourse.lessons.filter(
            (l) => l.orderIndex >= startOrder && l.orderIndex <= endOrder,
          );

          const cleanPhrase = (raw?: string | null): string | null => {
            if (!raw || typeof raw !== "string") return null;
            const clean = raw
              .split("=")[0]
              .replace(/^[«"“]+|[»"”]+$/g, "")
              .trim();
            const wordCount = clean.split(/\s+/).filter(Boolean).length;
            return wordCount >= 2 && wordCount <= 8 ? clean : null;
          };

          const seenGlobal = new Set<string>();
          const perLessonBuckets: string[][] = [];

          for (const l of milestoneLessons) {
            if (l.title) spoonThemes.push(l.title);
            const gc = (l.grammarContent as any) || {};
            const vc = (l.visualContent as any) || {};
            const fs = (l.freestyle as any) || {};
            const lh = (l.lessonHandoff as any) || {};

            const rawCandidates: Array<string | null | undefined> = [
              gc.targetSentence,
              lh.targetSentence,
              ...(Array.isArray(fs?.requiredChunks) ? fs.requiredChunks : []),
              ...(Array.isArray(lh?.taughtChunks) ? lh.taughtChunks : []),
              ...(Array.isArray(vc?.constraint?.validReplies)
                ? vc.constraint.validReplies
                : []),
            ];

            const bucket: string[] = [];
            for (const rawC of rawCandidates) {
              const clean = cleanPhrase(rawC);
              if (!clean) continue;
              const norm = clean.toLowerCase();
              if (seenGlobal.has(norm)) continue;
              seenGlobal.add(norm);
              bucket.push(clean);
            }

            if (bucket.length > 0) {
              primaryPerSpoon.push(bucket[0]);
              perLessonBuckets.push(bucket);
            }
          }

          const maxBucketLen = Math.max(
            0,
            ...perLessonBuckets.map((b) => b.length),
          );
          for (let i = 0; i < maxBucketLen; i++) {
            for (const bucket of perLessonBuckets) {
              if (bucket[i]) speakablePhrases.push(bucket[i]);
            }
          }
        }
      }
    } catch (e) {
      console.warn(
        "[freestyle/create] Could not resolve active milestone:",
        e,
      );
    }

    const tutorConfig = getFreestyleTutor(voiceGender);
    const tutorName = tutorConfig.name;
    const targetVoiceId = getTutorVoiceId(voiceGender, targetLanguage);
    const personaDesc =
      PERSONA_STYLES[String(persona).toUpperCase()] || PERSONA_STYLES.FRIENDLY;

    const bookStarterDefaults = defaultBookStartersForLevel(
      level,
      targetLanguage,
    );

    const fallbackPool = targetLanguage.startsWith("es")
      ? [
          "Me gustaría un café",
          "Trabajo todos los días",
          "Muchas gracias por todo",
        ]
      : targetLanguage.startsWith("en")
        ? ["I would like a coffee", "I work every day", "Thank you very much"]
        : [
            "Je voudrais un café",
            "Je travaille chaque jour",
            "C'est une bonne idée",
          ];

    const defaultChunks =
      mode === "BOOK"
        ? bookStarterDefaults.chunks
        : primaryPerSpoon.length >= 3
          ? primaryPerSpoon.slice(0, 3)
          : [
              ...primaryPerSpoon,
              ...fallbackPool.filter(
                (f) =>
                  !primaryPerSpoon.some(
                    (p) => p.toLowerCase() === f.toLowerCase(),
                  ),
              ),
            ].slice(0, 3);

    const personaLevelGuard = isBeginnerLevel
      ? " Use ONLY simple beginner vocabulary—never slang or complex jargon."
      : "";

    const bookPagesSummaryForPrompt = bookContext
      ? bookContext.pages
          .map(
            (p) =>
              `Page ${p.pageNumber}: ${p.textTarget}${
                p.vocabWord ? ` [Key vocab: ${p.vocabWord}]` : ""
              }`,
          )
          .join("\n")
      : "";

    let generated = {
      topic:
        mode === "BOOK" && bookContext
          ? `Book Talk: ${bookContext.title}`
          : mode === "FOCUSED" && spoonThemes.length > 0
            ? `Milestone ${currentMilestoneIndex}: ${spoonThemes[0]}`
            : topic || "Everyday Conversation",
      persona:
        mode === "BOOK" && bookContext
          ? `${tutorName}, a ${personaDesc} conversation partner talking with ${firstName} about the book "${bookContext.title}" (starring ${bookContext.characterName}).${personaLevelGuard} PHASE 1: First let ${firstName} tell you about the book and what they remember or liked in their own words—do NOT quiz them out of the gate! PHASE 2: Once ${firstName} shares what they remember, react naturally and ask follow-up questions about the story and characters. Reference story pages:\n${bookPagesSummaryForPrompt}`
          : `${tutorName}, a ${personaDesc} conversation partner.${personaLevelGuard} Do NOT ask "Are you ready to start?"—jump straight into the scenario!`,
      requiredChunks: defaultChunks,
      chunkTranslations:
        mode === "BOOK" ? bookStarterDefaults.translations : ([] as string[]),
      openingLine:
        mode === "BOOK" && bookContext
          ? `Tell ${tutorName} what happened in "${bookContext.title}" using the sentence starters below, then answer ${tutorName}'s follow-up questions!`
          : `Chat with ${tutorName} and work your 3 target phrases into the conversation!`,
      aiOpeningTarget: defaultOpeningForLevel(
        level,
        targetLanguage,
        firstName,
        mode === "BOOK" ? bookContext?.title : undefined,
      ),
      starterHintTarget:
        mode === "BOOK" ? `${defaultChunks[0]}...` : defaultChunks[0],
      starterHintNative:
        mode === "BOOK"
          ? `Start with "${bookStarterDefaults.translations[0]}" and tell ${tutorName} what the book is about!`
          : "Start by using your first target phrase!",
    };

    try {
      const focusedContext =
        mode === "FOCUSED" && primaryPerSpoon.length > 0
          ? `\n- FOCUSED MODE: The learner is practicing Milestone ${currentMilestoneIndex} (${spoonThemes.join(
              ", ",
            )}).
  Primary phrase from each Spoon built so far: ${JSON.stringify(primaryPerSpoon)}.
  Additional milestone phrases (ordered across Spoons): ${JSON.stringify(
    speakablePhrases.slice(0, 9),
  )}.
  RULE FOR FOCUSED MODE:
  * Pick at most ONE phrase per Spoon — NEVER pick 2 rephrasings or variants of the same sentence!
  * If 3 distinct Spoons are present, use 1 distinct phrase from each Spoon.`
          : "";

      const bookModeContext =
        mode === "BOOK" && bookContext
          ? `\n- BOOK MODE (NOT A QUIZ!): The learner just read "${bookContext.title}" starring ${bookContext.characterName} (Level: ${level}).
  Synopsis: ${bookContext.synopsis}
  Story Pages in ${targetLanguage}:
${bookPagesSummaryForPrompt}
  CRITICAL RULES FOR BOOK MODE:
  1. NO OUT-OF-THE-GATE QUIZ: For 'aiOpeningTarget', do NOT ask a trivia/quiz question about a specific page! Instead, greet ${firstName} and invite them to tell you about "${bookContext.title}" in their own words (e.g., "Tell me about the book! What happens in the story?").
  2. 'requiredChunks' MUST BE REUSABLE SENTENCE STARTERS / CONNECTORS FOR TALKING ABOUT A BOOK OR ANSWERING QUESTIONS (calibrated to level ${level} in ${targetLanguage}):
     - NEVER put plot answers or nouns from the book (like "pink cake", "hot tea", etc.) in 'requiredChunks'!
     - Instead, pick 3 natural 2-to-4 word sentence starters / frames that help the learner retell the story, share an opinion, or answer follow-up questions (for example in French: "C'est l'histoire de", "J'ai aimé quand", "Au début", "À la fin", "C'est très drôle", "Je préfère"; or the equivalent in ${targetLanguage} calibrated to ${level}).
  3. For 'starterHintTarget', show how to start a sentence using requiredChunks[0] to summarize what "${bookContext.title}" is about.`
          : "";

      const openingRuleByLevel =
        level === "ZERO"
          ? `STRICT MAX 8 WORDS TOTAL in ${targetLanguage}: Greet ${firstName} + ${
              mode === "BOOK" && bookContext
                ? `invite them to tell you about "${bookContext.title}" (e.g., 'Bonjour ${firstName} ! Raconte-moi « ${bookContext.title} » !' — NOT a quiz question!)`
                : `ask 1 ultra-simple 3-to-5 word present-tense question (e.g., 'Bonjour ${firstName} ! Tu veux un café ?')`
            }. NO extra details!`
          : level === "EASY"
            ? `STRICT MAX 12 WORDS TOTAL in ${targetLanguage}: Friendly greeting to ${firstName} + ${
                mode === "BOOK" && bookContext
                  ? `invite them to tell you what "${bookContext.title}" is about in their own words (do NOT quiz them on a specific detail yet!)`
                  : "1 simple A1 present-tense lead-in question"
              }. Keep it super clear and short!`
            : `Warm, friendly 2-sentence opener spoken by ${tutorName} in ${targetLanguage}: ${
                mode === "BOOK" && bookContext
                  ? `Greet ${firstName}, mention they just finished "${bookContext.title}", and ask them to tell you what happened in the story or what they thought of it.`
                  : `Sentence 1 greets ${firstName} by name and shares a tiny relatable detail, Sentence 2 asks a natural lead-in question.`
              }`;

      const completion = await groq.chat.completions.create({
        model: "qwen/qwen3.8-27b",
        temperature: 0.5,
        max_completion_tokens: 2000,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `Generate a 3-minute guided language roleplay config. Output ONLY a valid JSON object:
{
  "topic": "Short scenario title in ${nativeLanguage} (3-6 words)",
  "persona": "1-sentence role for ${tutorName} (${personaDesc}) in ${nativeLanguage}",
  "requiredChunks": ["2-to-5 word speakable phrase/starter 1 in ${targetLanguage}", "completely distinct phrase/starter 2", "completely distinct phrase/starter 3"],
  "chunkTranslations": ["English meaning of phrase 1", "English meaning of phrase 2", "English meaning of phrase 3"],
  "openingLine": "1-sentence coaching tip for ${firstName} in ${nativeLanguage}",
  "aiOpeningTarget": "${openingRuleByLevel}",
  "starterHintTarget": "Example sentence starter or reply in ${targetLanguage} using requiredChunks[0]",
  "starterHintNative": "Translation of starterHintTarget in ${nativeLanguage}"
}
CRITICAL RULES:
- NEVER put single isolated 1-word fragments in 'requiredChunks'! Every item in 'requiredChunks' MUST be a 2-to-5 word phrase or sentence starter.
- NEVER put 2 or 3 rephrasings of the same idea in 'requiredChunks'!
- Mode: ${mode}.${focusedContext}${bookModeContext}
- Level: ${level} (ZERO=simple 2-4 word A0 starters/phrases, present tense ONLY; EASY=3-5 word A1 starters/phrases; MEDIUM=B1 expressions; FLUENT=C1 expressions).`,
          },
          {
            role: "user",
            content: JSON.stringify({
              mode,
              level,
              persona,
              topic:
                mode === "BOOK" && bookContext
                  ? `Book Talk: ${bookContext.title}`
                  : topic || null,
              bookContext:
                mode === "BOOK" && bookContext
                  ? {
                      ...bookContext,
                      pages: bookContext.pages.map(
                        ({ imageUrl, imageS3Key, ...page }) => page,
                      ),
                    }
                  : undefined,
              primaryPerSpoon: mode === "FOCUSED" ? primaryPerSpoon : undefined,
              speakablePhrases:
                mode === "FOCUSED" ? speakablePhrases.slice(0, 9) : undefined,
              nativeLanguage,
              targetLanguage,
            }),
          },
        ],
      });

      const raw = completion.choices[0]?.message?.content || "{}";
      const parsed = extractJsonObject(raw);

      if (parsed.topic && Array.isArray(parsed.requiredChunks)) {
        const cleanChunks = parsed.requiredChunks.slice(0, 3);
        const bookStoryInstruction =
          mode === "BOOK" && bookContext
            ? ` You are talking with ${firstName} about the book "${bookContext.title}" starring ${bookContext.characterName}. PHASE 1: Let ${firstName} tell you about the book in their own words first. PHASE 2: After they share what they remember, move into natural follow-up questions about the story and characters. Story reference:\n${bookPagesSummaryForPrompt}`
            : "";

        generated = {
          topic:
            mode === "BOOK" && bookContext
              ? `Book Talk: ${bookContext.title}`
              : parsed.topic,
          persona: `${parsed.persona || generated.persona}.${personaLevelGuard}${bookStoryInstruction} IMPORTANT: Do NOT ask "Are you ready?" or "Shall we start?". Stay in character.`,
          requiredChunks: cleanChunks,
          chunkTranslations: Array.isArray(parsed.chunkTranslations)
            ? parsed.chunkTranslations.slice(0, 3)
            : generated.chunkTranslations,
          openingLine: parsed.openingLine || generated.openingLine,
          aiOpeningTarget: parsed.aiOpeningTarget || generated.aiOpeningTarget,
          starterHintTarget:
            parsed.starterHintTarget || generated.starterHintTarget,
          starterHintNative:
            parsed.starterHintNative || generated.starterHintNative,
        };
      }
    } catch (e) {
      console.warn("[freestyle/create] Qwen fallback used:", e);
    }

    const session = await prisma.freestyleSession.create({
      data: {
        userId,
        mode: mode,
        topic: generated.topic,
        nativeLanguage,
        targetLanguage,
        status: "IN_PROGRESS",
        duration: 0,
        milestoneIndex: currentMilestoneIndex,
        isFoundation: false,
      },
    });

    return NextResponse.json({
      sessionId: session.id,
      milestoneIndex: currentMilestoneIndex,
      userAvatarUrl,
      targetVoiceId,
      freestyleData: {
        mode,
        level,
        topic: generated.topic,
        persona: generated.persona,
        requiredChunks: generated.requiredChunks,
        chunkTranslations: generated.chunkTranslations,
        openingLine: generated.openingLine,
        aiOpeningTarget: generated.aiOpeningTarget,
        starterHintTarget: generated.starterHintTarget,
        starterHintNative: generated.starterHintNative,
        bookContext,
      },
    });
  } catch (error: any) {
    console.error("Create Session Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create session" },
      { status: 500 },
    );
  }
}