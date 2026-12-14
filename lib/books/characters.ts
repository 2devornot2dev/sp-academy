// lib/books/characters.ts
export type SpoonBookCategoryType =
  | "SPOON_ORIGINALS"
  | "STANDALONE"
  | "USER_CUSTOM"
  | "EDU";

export type BookLevelBand = "zero" | "beginner" | "intermediate" | "advanced";

export interface CharacterConfig {
  slug: string;
  characterName: string;
  seriesSlug: string;
  seriesTitle: string;
  characterAvatarUrl: string;
  characterDescription: string;
  accentColor: string;
  levelBand: BookLevelBand;
  defaultGenre: string;
  defaultCategory?: SpoonBookCategoryType;
  pageCount: number;
  minSentencesPerPage: number;
  maxSentencesPerPage: number;
  definitionsPerPage: number;
  storytellingRule: string;
  sfxPrompt?: string;
}

export const SPOON_CHARACTERS = {
  "miles-and-monica": {
    slug: "miles-and-monica",
    characterName: "Miles & Monica",
    seriesSlug: "miles-n-monica",
    seriesTitle: "Miles & Monica",
    characterAvatarUrl: "PASTE_YOUR_CLOUDINARY_URL_HERE", // ⬅️ Paste your Miles & Monica Cloudinary URL here
    characterDescription:
      "A lively, expressive brother-and-sister duo: Miles (friendly older brother with curly dark hair, cobalt-blue jacket, and tan backpack) and Monica (sharp, cheerful sister with stylish braids, round glasses, and a plum-purple cardigan)",
    accentColor: "sky",
    levelBand: "beginner",
    defaultGenre: "edu-verbs",
    defaultCategory: "EDU",
    pageCount: 6,
    minSentencesPerPage: 2,
    maxSentencesPerPage: 2,
    definitionsPerPage: 2,
    storytellingRule:
      "EDU 6-PAGE VERB READER: Every book stars Miles & Monica in a connected everyday 6-page mini-story walking through all 6 pronouns in order (Page 1: I/Je, Page 2: You/Tu, Page 3: He/She, Page 4: We/Nous, Page 5: You all/Vous, Page 6: They/Ils/Elles), with Sentence 1 featuring Verb 1 and Sentence 2 featuring Verb 2.",
  },
  "silly-dada": {
    slug: "silly-dada",
    characterName: "Silly Dada",
    seriesSlug: "silly-dadas-world",
    seriesTitle: "Silly Dada's World",
    characterAvatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1796234347/Screenshot_from_2026-12-02_12-58-36.png",
    characterDescription:
      "A goofy, lovable, expressive cartoon dad with a big warm smile who constantly mixes up everyday objects, animals, and clothes in hilarious visual ways",
    accentColor: "emerald",
    levelBand: "zero",
    defaultGenre: "slapstick-wordplay",
    pageCount: 8,
    minSentencesPerPage: 1,
    maxSentencesPerPage: 1,
    definitionsPerPage: 1,
    storytellingRule:
      "A0 ZERO LEVEL SLAPSTICK: Every single page must be a crystal-clear, hilarious visual sight-gag teaching basic concrete nouns/verbs (e.g. putting a cat on his head as a hat, using a banana as a phone, wearing shoes on his hands). Keep sentences 3 to 6 simple words max!",
  },
  "the-peabodies": {
    slug: "the-peabodies",
    characterName: "The Peabodies",
    seriesSlug: "the-peabodies",
    seriesTitle: "Tales from Pod Town",
    characterAvatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1796248252/peabodies.jpg",
    characterDescription:
      "The adorable Peabody family of round green pea characters living in cozy Pod Town: Anna Pea (caring big sister), Billy Pea (curious little brother), Grandpa Pea (wise, funny grandpa pea), and Bebe Pea (tiny giggling baby pea)",
    accentColor: "emerald",
    levelBand: "beginner",
    defaultGenre: "wholesome-family",
    pageCount: 8,
    minSentencesPerPage: 1,
    maxSentencesPerPage: 2,
    definitionsPerPage: 1,
    storytellingRule:
      "A1 BEGINNER LEVEL WHOLESOME FAMILY: Warm, funny, everyday family adventures in Pod Town featuring Anna Pea, Billy Pea, Grandpa Pea, and Bebe Pea. Use simple, clear A1 family, home, food, and town vocabulary.",
  },
  "q-to": {
    slug: "q-to",
    characterName: "Q-to",
    seriesSlug: "chronicles-of-q-to",
    seriesTitle: "Chronicles of Pluto",
    characterAvatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1793732453/q-to.jpg",
    characterDescription:
      "A very cute human-like alien baby girl, always causing trouble. From Planet Pluto",
    accentColor: "violet",
    levelBand: "beginner",
    defaultGenre: "sci-fi-comedy",
    pageCount: 8,
    minSentencesPerPage: 1,
    maxSentencesPerPage: 2,
    definitionsPerPage: 1,
    storytellingRule:
      "A1 BEGINNER LEVEL: Cute alien baby misinterpreting everyday Earth objects and routines with playful curiosity.",
  },
  billy: {
    slug: "billy",
    characterName: "Billy",
    seriesSlug: "the-trap",
    seriesTitle: "The Trap",
    characterAvatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1793817840/cover.png",
    characterDescription:
      "A street-smart, expressive young brilliant student from The Trap with a heart of gold, always navigating wild neighborhood situations",
    accentColor: "amber",
    levelBand: "intermediate",
    defaultGenre: "comedy-mystery",
    pageCount: 8,
    minSentencesPerPage: 1,
    maxSentencesPerPage: 2,
    definitionsPerPage: 1,
    storytellingRule:
      "A2-B1 INTERMEDIATE LEVEL: Clever neighborhood mysteries, observational clues, and community problem-solving.",
  },
  "momentum-man": {
    slug: "momentum-man",
    characterName: "Momentum Man",
    seriesSlug: "momentum-man",
    seriesTitle: "Momentum Universe",
    characterAvatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1796233107/momentum-man.jpg",
    characterDescription:
      "A charismatic young superhero just discovering his powers, wearing a sleek kinetic suit with glowing blue-and-gold momentum lines",
    accentColor: "sky",
    levelBand: "intermediate",
    defaultGenre: "superhero-origin",
    pageCount: 8,
    minSentencesPerPage: 2,
    maxSentencesPerPage: 2,
    definitionsPerPage: 1,
    storytellingRule:
      "B1-B2 SUPERHERO ORIGIN: Like The Flash, but specifically with OBJECT MOMENTUM—he just got his powers and can transfer, amplify, or freeze kinetic momentum in physical objects he touches.",
  },
  "page-20": {
    slug: "page-20",
    characterName: "Page 20",
    seriesSlug: "page-20",
    seriesTitle: "Page 20",
    characterAvatarUrl:
      "https://res.cloudinary.com/dmllgn0t7/image/upload/v1796329485/Screenshot_from_2026-12-03_15-23-01.png",
    characterDescription:
      "Three posh, stylish, expressive young Black best friends with iconic fashion: Zoe (glamorous, wears oversized sunglasses and pearl earrings), Ja'Lisa (sleek high bun, crisp blazer, always dramatic), and Annalia (bold gold hoops, chic beret, expressive eyes). They are inseparable besties who can NEVER all three agree on anything",
    accentColor: "violet",
    levelBand: "zero",
    defaultGenre: "posh-comedy",
    pageCount: 8,
    sfxPrompt: "",
    minSentencesPerPage: 1,
    maxSentencesPerPage: 1,
    definitionsPerPage: 1,
    storytellingRule:
      "A0 ZERO LEVEL POSH COMEDY: Zoe, Ja'Lisa, and Annalia are 3 posh Black best friends who can NEVER all three agree! Every page is a fun, funny, dramatic visual clash over simple everyday choices (drinks, hats, shoes, cakes, seats, pets, bags). Keep every sentence super short (3 to 6 easy A0 words max) using basic concrete nouns and simple verbs like wants, likes, says no, chooses.",
  },
} satisfies Record<string, CharacterConfig>;

export type CharacterKey = keyof typeof SPOON_CHARACTERS;