// lib/sprites/voices.ts

export type SpriteSlug = "vox" | "vivi" | "dex" | "deva";

export type VoiceOption = {
  id: string;          // Clean ID stored in DB: "fr-FR-boy-01", "fr-FR-dex-01", etc.
  fishVoiceId: string; // Real Fish Audio reference_id hash
  sprite: SpriteSlug;
  label: string;
  sampleUrl: string;
  sampleText: string;
};

export const SPRITE_VOICE_SUFFIX: Record<SpriteSlug, string> = {
  vox: "boy-01",
  vivi: "girl-01",
  dex: "dex-01",
  deva: "deva-01",
};

export const SPRITE_VOICES: Record<string, VoiceOption[]> = {
  "fr-FR": [
    {
      id: "fr-FR-boy-01",
      fishVoiceId: "d99596e8405d4651bcd3ebe45df58f97",
      sprite: "vox",
      label: "Vox • Upbeat & Street",
      sampleUrl: "/samples/fr-FR-boy-01.mp3",
      sampleText: "Salut ! Moi c'est Vox, prêt à maîtriser le français ?",
    },
    {
      id: "fr-FR-girl-01",
      fishVoiceId: "5e55054ca1924b81ac69a1590574370e",
      sprite: "vivi",
      label: "Vivi • Bright & Friendly",
      sampleUrl: "/samples/fr-FR-girl-01.mp3",
      sampleText: "Coucou ! C'est Vivi. Mets tes écouteurs, on commence !",
    },
    {
      id: "fr-FR-dex-01",
      fishVoiceId: "f69bca092b674168a8d02d61ca20943c",
      sprite: "dex",
      label: "Dex • Sharp & Chill",
      sampleUrl: "/samples/fr-FR-dex-01.mp3",
      sampleText: "Salut ! Moi c'est Dex. On va rendre ton français super naturel.",
    },
    {
      id: "fr-FR-deva-01",
      fishVoiceId: "723b9112e8bc4422889a13f9146a38c6",
      sprite: "deva",
      label: "Deva • Confident & Playful",
      sampleUrl: "/samples/fr-FR-deva-01.mp3",
      sampleText: "Hey ! C'est Deva. Prêt à parler français avec style ?",
    },
  ],
  "es-ES": [
    {
      id: "es-ES-boy-01",
      fishVoiceId: "37d28ffbfe0b483da35fef6c72ad70a6",
      sprite: "vox",
      label: "Vox • Upbeat & Street",
      sampleUrl: "/samples/es-ES-boy-01.mp3",
      sampleText: "¡Hola! Soy Vox, ¿listo para dominar el español?",
    },
    {
      id: "es-ES-girl-01",
      fishVoiceId: "0118a35dcb604837abe7961a43e13ba8",
      sprite: "vivi",
      label: "Vivi • Bright & Friendly",
      sampleUrl: "/samples/es-ES-girl-01.mp3",
      sampleText: "¡Hola! Soy Vivi. Ponte los auriculares y vamos.",
    },
    {
      id: "es-ES-dex-01",
      fishVoiceId: "30ca8b4d162e463d818bb99101f4857e",
      sprite: "dex",
      label: "Dex • Sharp & Chill",
      sampleUrl: "/samples/es-ES-dex-01.mp3",
      sampleText: "¡Buenas! Soy Dex. Vamos a hacer que suenes súper natural.",
    },
    {
      id: "es-ES-deva-01",
      fishVoiceId: "bfed5c0810a347dbb62e8ccce7f59c48",
      sprite: "deva",
      label: "Deva • Confident & Playful",
      sampleUrl: "/samples/es-ES-deva-01.mp3",
      sampleText: "¡Hey! Soy Deva. ¿Listo para hablar español con estilo?",
    },
  ],
  "en-US": [
    {
      id: "en-US-boy-01",
      fishVoiceId: "4fbed27c40e3465f98bc777fd0cc35ff",
      sprite: "vox",
      label: "Vox • Upbeat & Street",
      sampleUrl: "/samples/en-US-boy-01.mp3",
      sampleText: "Hey! I'm Vox. Ready to level up your speaking skills?",
    },
    {
      id: "en-US-girl-01",
      fishVoiceId: "0a79ef436e91445fb80bd657d3f80ec1",
      sprite: "vivi",
      label: "Vivi • Bright & Friendly",
      sampleUrl: "/samples/en-US-girl-01.mp3",
      sampleText: "Hi there! I'm Vivi. Grab your headphones and let's go!",
    },
    {
      id: "en-US-dex-01",
      fishVoiceId: "75d59e118afa4b589622cd970a34ecea",
      sprite: "dex",
      label: "Dex • Sharp & Chill",
      sampleUrl: "/samples/en-US-dex-01.mp3",
      sampleText: "Yo, I'm Dex. Let's lock in real phrases you'll actually use.",
    },
    {
      id: "en-US-deva-01",
      fishVoiceId: "723c68ed849049db801f2ee885d9f4ff",
      sprite: "deva",
      label: "Deva • Confident & Playful",
      sampleUrl: "/samples/en-US-deva-01.mp3",
      sampleText: "Hey! I'm Deva. Let's get you speaking smoothly from day one!",
    },
  ],
};

// Kept so any older DB rows with man-01 / woman-01 still resolve cleanly
const LEGACY_VOICE_ID_MAP: Record<string, string> = {
  "en-US-man-01": "bf322df2096a46f18c579d0baa36f41d",
  "en-US-woman-01": "933563129e564b19a115bedd57b7406a",
  "fr-FR-man-01": "3bce5f0710f949888abe982ded1ef731",
  "fr-FR-woman-01": "a7a679bc8eb04e09abc7dc8ad3158eb3",
  "es-ES-man-01": "a335d470fff248e8890dce6550a2874b",
  "es-ES-woman-01": "692eb1e1023242219dc8caae8c56fb12",
};

// Auto-generated flat lookup map: { "fr-FR-boy-01": "...", "fr-FR-dex-01": "...", ... }
export const VOICE_ID_MAP: Record<string, string> = {
  ...LEGACY_VOICE_ID_MAP,
  ...Object.fromEntries(
    Object.values(SPRITE_VOICES)
      .flat()
      .map((v) => [v.id, v.fishVoiceId]),
  ),
};

// 10 Milestone Character Archetypes (matches boss-builder/boss_builder.py & imagen.py S3 keys)
export const MILESTONE_ARCHETYPES = [
  {
    id: "boss_arch_1_sneakerhead",
    name: "Malik",
    gender: "M" as const,
    roleLabel: "Local Vinyl & Sneaker Host",
  },
  {
    id: "boss_arch_2_taco_chef",
    name: "Valeria",
    gender: "F" as const,
    roleLabel: "Street-Food Chef",
  },
  {
    id: "boss_arch_3_dj",
    name: "Karim",
    gender: "M" as const,
    roleLabel: "Night-Shift Host & DJ",
  },
  {
    id: "boss_arch_4_bmx",
    name: "Zoe",
    gender: "F" as const,
    roleLabel: "City Courier & Guide",
  },
  {
    id: "boss_arch_5_boxer",
    name: "Mateo",
    gender: "M" as const,
    roleLabel: "Neighborhood Coach",
  },
  {
    id: "boss_arch_6_comic_artist",
    name: "Mina",
    gender: "F" as const,
    roleLabel: "Café Barista & Artist",
  },
  {
    id: "boss_arch_7_magician",
    name: "Rohan",
    gender: "M" as const,
    roleLabel: "Night-Market Insider",
  },
  {
    id: "boss_arch_8_director",
    name: "Layla",
    gender: "F" as const,
    roleLabel: "Local Studio Director",
  },
  {
    id: "boss_arch_9_muralist",
    name: "Lucas",
    gender: "M" as const,
    roleLabel: "Espresso Bar Owner",
  },
  {
    id: "boss_arch_10_singer",
    name: "Nia",
    gender: "F" as const,
    roleLabel: "Lounge & Concierge Host",
  },
];

export type MilestonePartnerConfig = {
  milestoneIndex: number;
  spoonInMilestone: number; // 1, 2, or 3
  archetypeId: string;
  name: string;
  roleLabel: string;
  gender: "male" | "female";
  targetVoiceId: string;
  avatarS3Keys: {
    default: string;
    happy: string;
    sad: string;
    angry: string;
  };
};

/**
 * Resolves the Milestone Character for any Spoon (day 1..N), returning their
 * S3 4-mood avatar keys and a Fish Audio Pro voice ID matching their gender
 * that NEVER collides with the user's chosen Sprite Coach voice!
 */
export function getMilestonePartnerConfig(
  dayOrOrderIndex: number,
  targetLanguage: string,
  userSpriteSlug?: string | null,
): MilestonePartnerConfig {
  const safeDay = Math.max(1, Number(dayOrOrderIndex) || 1);
  const milestoneIndex = Math.ceil(safeDay / 3);
  const spoonInMilestone = ((safeDay - 1) % 3) + 1;

  const arch =
    MILESTONE_ARCHETYPES[(milestoneIndex - 1) % MILESTONE_ARCHETYPES.length];
  const isFemale = arch.gender === "F";
  const userSlug = normalizeSpriteSlug(userSpriteSlug);

  // Pick a Fish Audio Pro voice matching the character's gender, avoiding the user's Sprite voice
  let voiceSuffix: string;
  if (isFemale) {
    if (userSlug === "vivi") {
      voiceSuffix = milestoneIndex % 2 === 0 ? "deva-01" : "woman-01";
    } else if (userSlug === "deva") {
      voiceSuffix = milestoneIndex % 2 === 0 ? "woman-01" : "girl-01";
    } else {
      voiceSuffix = milestoneIndex % 2 === 0 ? "deva-01" : "girl-01";
    }
  } else {
    if (userSlug === "vox") {
      voiceSuffix = milestoneIndex % 2 === 0 ? "dex-01" : "man-01";
    } else if (userSlug === "dex") {
      voiceSuffix = milestoneIndex % 2 === 0 ? "man-01" : "boy-01";
    } else {
      voiceSuffix = milestoneIndex % 2 === 0 ? "dex-01" : "boy-01";
    }
  }

  const langPrefix = VOICE_ID_MAP[`${targetLanguage}-${voiceSuffix}`]
    ? targetLanguage
    : "fr-FR";

  return {
    milestoneIndex,
    spoonInMilestone,
    archetypeId: arch.id,
    name: arch.name,
    roleLabel: arch.roleLabel,
    gender: isFemale ? "female" : "male",
    targetVoiceId: `${langPrefix}-${voiceSuffix}`,
    avatarS3Keys: {
      default: `boss/avatars/${arch.id}/default.png`,
      happy: `boss/avatars/${arch.id}/happy.png`,
      sad: `boss/avatars/${arch.id}/sad.png`,
      angry: `boss/avatars/${arch.id}/angry.png`,
    },
  };
}

export function normalizeSpriteSlug(slug?: string | null): SpriteSlug {
  const s = (slug || "vox").trim().toLowerCase();
  if (s === "vivi" || s === "dex" || s === "deva") return s;
  return "vox";
}

export function getLockedVoiceId(
  spriteSlug: string | null | undefined,
  languageCode: string,
): string {
  const slug = normalizeSpriteSlug(spriteSlug);
  return `${languageCode}-${SPRITE_VOICE_SUFFIX[slug]}`;
}

export function getLockedSpriteVoices(
  spriteSlug: string | null | undefined,
  nativeLanguage: string,
  targetLanguage: string,
) {
  const slug = normalizeSpriteSlug(spriteSlug);
  const suffix = SPRITE_VOICE_SUFFIX[slug];
  return {
    spriteSlug: slug,
    nativeVoiceId: `${nativeLanguage}-${suffix}`,
    targetVoiceId: `${targetLanguage}-${suffix}`,
  };
}

export function getVoiceOptionForSprite(
  spriteSlug: string | null | undefined,
  languageCode: string,
): VoiceOption | undefined {
  const slug = normalizeSpriteSlug(spriteSlug);
  const langList = SPRITE_VOICES[languageCode] || SPRITE_VOICES["en-US"];
  return langList.find((v) => v.sprite === slug) || langList[0];
}

/**
 * Resolves a clean voice code ("fr-FR-dex-01") OR a raw Fish Audio hash
 * into a guaranteed Fish Audio reference_id.
 */
export function resolveFishVoiceId(
  voiceCodeOrHash?: string | null,
  fallbackCode = "en-US-boy-01",
): string {
  if (!voiceCodeOrHash) {
    return VOICE_ID_MAP[fallbackCode];
  }
  if (VOICE_ID_MAP[voiceCodeOrHash]) {
    return VOICE_ID_MAP[voiceCodeOrHash];
  }
  if (/^[a-f0-9]{32}$/i.test(voiceCodeOrHash)) {
    return voiceCodeOrHash;
  }
  return VOICE_ID_MAP[fallbackCode];
}