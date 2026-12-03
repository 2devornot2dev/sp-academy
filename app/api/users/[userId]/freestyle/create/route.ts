// app/api/users/[userId]/freestyle/create/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { groq } from "@/lib/groq";
import { getFreestyleTutor, getTutorVoiceId } from "@/lib/freestyle/tutors";
import { getStartOfToday } from "@/lib/upstash";

const PERSONA_STYLES: Record<string, string> = {
  FRIENDLY: "warm, patient, and encouraging",
  COACH: "energetic, direct, and encouraging",
  LOCAL: "relaxed, casual everyday tone",
  PRO: "polite, clear, and professional tone",
};

type NormalizedLevel = "ZERO" | "EASY" | "MEDIUM" | "FLUENT";

function normalizeLevel(raw?: string | null): NormalizedLevel {
  const val = String(raw || "").trim().toUpperCase();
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
  const withoutThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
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

function defaultOpeningForLevel(
  level: NormalizedLevel,
  targetLanguage: string,
  firstName: string,
): string {
  const isEs = targetLanguage.startsWith("es");
  const isEn = targetLanguage.startsWith("en");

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
          max_tokens: 2000,
          reasoning_effort: "low",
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
          max_tokens: 2000,
          reasoning_effort: "low",
          messages: [
            {
              role: "system",
              content: `You are a live language coach helping ${firstName} (level: ${hintLevel}) reply to their conversation partner in ${targetLanguage}.
The AI partner just said: "${aiText}".
${
  nextTargetChunk
    ? `Optional Target Phrase to weave in naturally if it fits: "${nextTargetChunk}".`
    : "All 3 session phrase goals are complete! Just help them keep a fun, natural conversation going (or ask their partner a question back!)."
}

Output ONLY a JSON object with 4 keys:
{
  "aiTranslation": "Exact natural translation of '${aiText}' into ${nativeLanguage}",
  "coachingTip": "1 short, punchy nudge in ${nativeLanguage} guiding ${firstName} on how to respond naturally (max 14 words)",
  "starter": "A natural 1-sentence reply in ${targetLanguage} that directly answers '${aiText}' (${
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
              ? `Reply to your partner and try using "${nextTargetChunk}"!`
              : "Keep the flow going—answer and ask your partner a question back!"),
          starter: parsed.starter || nextTargetChunk || fallbackReply.starter,
          translation: parsed.translation || fallbackReply.translation,
        });
      } catch {
        return NextResponse.json({
          aiTranslation: aiTranslation || "",
          coachingTip: nextTargetChunk
            ? `Answer the question and try using "${nextTargetChunk}"!`
            : "Answer naturally and ask your partner a question back!",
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
      mode = "FOCUSED",
      level: rawLevel = "EASY",
      persona = "FRIENDLY",
      topic,
      voiceGender = "female",
      nativeLanguage = "en-US",
      targetLanguage = "fr-FR",
    } = body;

    const level = normalizeLevel(rawLevel);
    const isBeginnerLevel = level === "ZERO" || level === "EASY";

    let currentMilestoneIndex = 1;
    const primaryPerSpoon: string[] = [];
    const speakablePhrases: string[] = [];
    const spoonThemes: string[] = [];

    try {
      const activeCourse = await prisma.foundationCourse.findFirst({
        where: { userId, isHardMode: false },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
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
    } catch (e) {
      console.warn(
        "[freestyle/create] Could not resolve milestone phrases:",
        e,
      );
    }

    const tutorConfig = getFreestyleTutor(voiceGender);
    const tutorName = tutorConfig.name;
    const targetVoiceId = getTutorVoiceId(voiceGender, targetLanguage);
    const personaDesc =
      PERSONA_STYLES[String(persona).toUpperCase()] || PERSONA_STYLES.FRIENDLY;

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
      primaryPerSpoon.length >= 3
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

    let generated = {
      topic:
        mode === "FOCUSED" && spoonThemes.length > 0
          ? `Milestone ${currentMilestoneIndex}: ${spoonThemes[0]}`
          : topic || "Everyday Conversation",
      persona: `${tutorName}, a ${personaDesc} conversation partner.${personaLevelGuard} Do NOT ask "Are you ready to start?"—jump straight into the scenario!`,
      requiredChunks: defaultChunks,
      chunkTranslations: [] as string[],
      openingLine: `Chat with ${tutorName} and work your 3 target phrases into the conversation!`,
      aiOpeningTarget: defaultOpeningForLevel(level, targetLanguage, firstName),
      starterHintTarget: defaultChunks[0],
      starterHintNative: "Start by using your first target phrase!",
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
  * If 3 distinct Spoons are present, use 1 distinct phrase from each Spoon.
  * If fewer than 3 distinct Spoons exist so far, include the existing Spoon phrase(s) and invent genuinely DIFFERENT follow-up conversational moves on the same theme for the remaining slot(s).`
          : "";

      const openingRuleByLevel =
        level === "ZERO"
          ? `STRICT MAX 8 WORDS TOTAL in ${targetLanguage}: Greet ${firstName} + ask 1 ultra-simple 3-to-5 word present-tense question (e.g., 'Bonjour ${firstName} ! Tu veux un café ?'). NO extra details!`
          : level === "EASY"
            ? `STRICT MAX 12 WORDS TOTAL in ${targetLanguage}: Friendly greeting to ${firstName} + 1 simple A1 present-tense lead-in question. Keep it super clear and short!`
            : `Warm, friendly 2-sentence opener spoken by ${tutorName} in ${targetLanguage}: Sentence 1 greets ${firstName} by name and shares a tiny relatable detail, Sentence 2 asks a natural lead-in question.`;

      const completion = await groq.chat.completions.create({
        model: "qwen/qwen3.8-27b",
        temperature: 0.5,
        max_tokens: 3000,
        reasoning_effort: "low",
        messages: [
          {
            role: "system",
            content: `Generate a 3-minute guided language roleplay config. Output ONLY a valid JSON object:
{
  "topic": "Short scenario title in ${nativeLanguage} (3-6 words)",
  "persona": "1-sentence role for ${tutorName} (${personaDesc}) in ${nativeLanguage}",
  "requiredChunks": ["2-to-5 word speakable phrase 1 in ${targetLanguage}", "completely distinct phrase 2 (different conversational move, no overlapping frame)", "completely distinct phrase 3 (different conversational move)"],
  "chunkTranslations": ["English meaning of phrase 1", "English meaning of phrase 2", "English meaning of phrase 3"],
  "openingLine": "1-sentence coaching tip for ${firstName} in ${nativeLanguage}",
  "aiOpeningTarget": "${openingRuleByLevel}",
  "starterHintTarget": "Complete example reply in ${targetLanguage} that answers aiOpeningTarget using requiredChunks[0]",
  "starterHintNative": "Translation of starterHintTarget in ${nativeLanguage}"
}
CRITICAL RULES:
- NEVER put single isolated 1-word fragments in 'requiredChunks'! Every item in 'requiredChunks' MUST be a complete, natural 2-to-5 word phrase or mini-sentence that a learner can say out loud.
- NEVER put 2 or 3 rephrasings of the same idea in 'requiredChunks'! Each of the 3 phrases must serve a DIFFERENT conversational move (e.g., open/request, answer/detail, react/ask back/close).
- Mode: ${mode} (SPECIFIC=use "${topic || "Introductions & Small Talk"}"; RANDOM=fun real-world cafe/travel/shop scenario; ARGUMENTATIVE=friendly debate; FOCUSED=practice current Milestone Spoons).${focusedContext}
- Level: ${level} (ZERO=simple 2-4 word survival phrases, present tense ONLY; EASY=3-5 word A1 phrases, present tense; MEDIUM=B1 expressions; FLUENT=C1 idioms).`,
          },
          {
            role: "user",
            content: JSON.stringify({
              mode,
              level,
              persona,
              topic: topic || null,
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
        generated = {
          topic: parsed.topic,
          persona: `${parsed.persona || generated.persona}.${personaLevelGuard} IMPORTANT: Do NOT ask "Are you ready?" or "Shall we start?". Stay in character.`,
          requiredChunks: cleanChunks,
          chunkTranslations: Array.isArray(parsed.chunkTranslations)
            ? parsed.chunkTranslations.slice(0, 3)
            : [],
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