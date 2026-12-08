
// lib/replicate/services/create-user-avatar.ts

import { replicate } from "../config/client";

export interface UserAvatarData {
  description: string;
  style: string;
  type: string;
}

// -----------------------------------------------------------------------------
// RENDERING TYPES
// -----------------------------------------------------------------------------

const TYPE_PROMPTS: Record<string, string> = {
  digital_illustration: `
    Premium stylized 3D video game artwork.
    Beautifully sculpted forms, rich materials, expressive
    character design, bold colors, detailed textures,
    polished surfaces, and professional game art direction.
  `,

  realistic_image: `
    High-quality cinematic 3D rendering with realistic materials,
    detailed textures, dramatic lighting, dimensional forms,
    beautiful reflections, and professional visual effects.
  `,
};

// -----------------------------------------------------------------------------
// ARTISTIC AESTHETICS
// -----------------------------------------------------------------------------

const STYLE_PROMPTS: Record<string, string> = {
  default: `
    Vibrant colors, rich visual depth, sophisticated gradients,
    dramatic lighting, beautiful material contrast,
    and premium collectible game artwork.
  `,

  neon: `
    Electric cyan, ultraviolet, and magenta.
    Glowing neon accents, luminous outlines,
    vibrant energy effects, futuristic materials,
    dramatic colored lighting, and beautiful reflections.
  `,

  cyberpunk: `
    Futuristic cyberpunk aesthetic.
    Metallic surfaces, holographic elements,
    futuristic technology, electric colors,
    atmospheric lighting, and sophisticated sci-fi detailing.
  `,

  "low-poly": `
    Stylized geometric 3D artwork.
    Bold faceted shapes, angular forms,
    clean polygonal surfaces, vibrant colors,
    and beautifully constructed geometric details.
  `,
};

// -----------------------------------------------------------------------------
// OUTPUT EXTRACTION
// -----------------------------------------------------------------------------

function extractOutputUrl(output: unknown): string | null {
  if (!output) return null;

  if (typeof output === "string") return output;

  if (Array.isArray(output) && output.length > 0) {
    const first = output[0];

    if (typeof first === "string") return first;

    if (first && typeof (first as any).url === "function") {
      return String((first as any).url());
    }

    if (first && typeof (first as any).toString === "function") {
      return String(first);
    }
  }

  if (typeof (output as any).url === "function") {
    return String((output as any).url());
  }

  return String(output);
}

// -----------------------------------------------------------------------------
// CREATE USER AVATAR / GAME EMBLEM
// -----------------------------------------------------------------------------

export const createUserAvatar = async (
  data: UserAvatarData,
): Promise<string> => {
  const subject = data.description.trim().replace(/[.]+$/, "");

  const typeClause =
    TYPE_PROMPTS[data.type] || TYPE_PROMPTS.digital_illustration;

  const styleClause =
    STYLE_PROMPTS[data.style] || STYLE_PROMPTS.default;

  const finalPrompt = `
    Create an incredible, visually striking video game player emblem
    inspired by this concept:

    ${subject}

    ART DIRECTION:

    Interpret the concept creatively and turn it into an original,
    premium-quality collectible game badge.

    Think high-end multiplayer game profile emblems,
    character insignias, collectible player badges,
    esports team emblems, and premium video game icons.

    Be creative with the interpretation. The design can incorporate
    characters, mascots, creatures, objects, symbols, environments,
    dynamic poses, and imaginative visual elements that communicate
    the user's description.

    Do not simply illustrate an ordinary person.
    Create something with personality, identity, and visual impact.

    EMBLEM DESIGN:

    The entire composition must be built around one large,
    perfectly circular emblem.

    Create a beautifully designed circular badge with distinctive
    layered borders, dimensional framing, decorative elements,
    interesting shapes, and a strong recognizable silhouette.

    The artwork inside the circle should be dynamic, detailed,
    visually interesting, and creatively composed.

    The circular emblem should feel like an actual collectible
    item from a premium video game.

    Allow the subject and decorative elements to interact
    naturally with the circular frame.

    RENDERING:

    ${typeClause}

    VISUAL STYLE:

    ${styleClause}

    QUALITY:

    Exceptional character and object design.
    Rich colors, beautiful materials, dimensional rendering,
    sophisticated lighting, intricate details,
    strong visual contrast, and polished professional artwork.

    The result should look like a premium unlockable
    multiplayer game emblem.

    STRICT REQUIREMENTS:

    - One clearly defined circular emblem.
    - Centered on a square canvas.
    - Entire circular design visible.
    - No text, letters, words, numbers, or typography.
    - No watermarks or logos.
    - No additional badges or separate compositions.
    - No rectangular card or profile-picture frame.

    Do not restrict the artwork to a headshot or portrait.
    Do not force a particular camera angle, pose, or character position.

    Let the artwork be as imaginative and expressive as possible.
  `;

  console.log("Running createUserAvatar (flux-2-klein-4b):", {
    data,
    finalPrompt,
  });

  try {
    const prediction = await replicate.predictions.create({
      model: "black-forest-labs/flux-2-klein-4b",
      input: {
        images: [],
        prompt: finalPrompt,
        go_fast: false,
        aspect_ratio: "1:1",
        output_format: "png",
        output_quality: 95,
        output_megapixels: "1",
      },
    });

    const finishedPrediction = await replicate.wait(prediction);

    if (finishedPrediction.status !== "succeeded") {
      throw new Error(
        `Replicate prediction ${finishedPrediction.status}: ${
          finishedPrediction.error || "Unknown error"
        }`,
      );
    }

    const replicateImageUrl = extractOutputUrl(
      finishedPrediction.output,
    );

    if (!replicateImageUrl || !replicateImageUrl.startsWith("http")) {
      throw new Error("No valid image URL received from Replicate");
    }

    console.log("Replicate game emblem URL:", replicateImageUrl);

    return replicateImageUrl;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    console.error("Error in createUserAvatar:", { message, data });

    throw new Error(`User avatar creation failed: ${message}`);
  }
};
