
// lib/replicate/services/create-user-avatar.ts

import { replicate } from "../config/client";

export interface UserAvatarData {
  description: string;
  style: string;
  type: string;
}

const TYPE_PROMPTS: Record<string, string> = {
  
digital_illustration: `
  Highly stylized premium 3D video game character design.

  Create a visually distinctive character with exaggerated
  but appealing facial features, expressive eyes, unique
  hairstyles, strong personality, and an instantly recognizable
  silhouette.

  Beautifully sculpted 3D forms, rich materials, detailed
  clothing, creative accessories, sophisticated textures,
  vibrant colors, and polished high-end game artwork.

  Strong artistic direction. The character should look
  intentionally designed by a professional character artist,
  not like a photograph of an ordinary person.

  Visually bold, charismatic, playful, and memorable.
`,

  realistic_image: `
    High-end photorealistic portrait photography.
    Natural facial anatomy, authentic skin texture,
    detailed hair, realistic eyes, subtle imperfections,
    beautifully styled clothing, professional portrait lighting,
    and natural photographic depth.
  `,
};

const STYLE_PROMPTS: Record<string, string> = {
  default: `
    Vibrant sophisticated colors, warm cinematic lighting,
    soft shadows, subtle background depth, and beautiful
    balanced color grading.
  `,

  neon: `
    Electric cyan and magenta lighting, vibrant neon reflections,
    futuristic fashion, glowing accents, and dark atmospheric
    backgrounds with colorful bokeh.
  `,

  cyberpunk: `
    Futuristic streetwear, metallic accessories,
    subtle technological details, dramatic neon lighting,
    holographic reflections, and atmospheric futuristic city colors.
  `,

  "low-poly": `
    Premium low-poly 3D character design, bold geometric shapes,
    clean faceted surfaces, angular forms, sophisticated
    color combinations, and polished matte shading.
  `,

  toon: `
    Expressive animated cartoon character, appealing proportions,
    vibrant colors, smooth 3D forms, playful personality,
    and polished feature-film animation aesthetics.
  `,

  anime: `
    Premium anime character illustration, expressive eyes,
    distinctive hairstyles, beautiful color palettes,
    detailed outfits, and polished anime-game aesthetics.
  `,

  collectible: `
    Premium designer collectible figure aesthetic,
    distinctive sculptural proportions, polished vinyl materials,
    charming character details, and sophisticated studio lighting.
  `,

  comic: `
    Bold comic-book character illustration, expressive features,
    strong outlines, dramatic cel shading, rich colors,
    and polished graphic novel aesthetics.
  `,
};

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

export const createUserAvatar = async (
  data: UserAvatarData,
): Promise<string> => {
  const subject = data.description.trim().replace(/[.]+$/, "");

  const typeClause =
    TYPE_PROMPTS[data.type] || TYPE_PROMPTS.digital_illustration;

  const styleClause =
    STYLE_PROMPTS[data.style] || STYLE_PROMPTS.default;

  const finalPrompt = `
    Create a premium-quality character avatar of ${subject}.

    The character should have a distinctive appearance,
    memorable facial features, expressive eyes, an interesting
    hairstyle, and a thoughtfully designed outfit with personality.

    Chest-up portrait, square composition, facing the camera
    at a slight three-quarter angle. Face prominently featured,
    centered in frame, with head and shoulders fully visible.

    ${typeClause}

    ${styleClause}

    Beautifully balanced lighting, rich colors, detailed textures,
    polished professional rendering, and an attractive subtle background.

    Make the character visually striking, charismatic, and memorable.

    Avoid generic faces, lifeless expressions, distorted anatomy,
    poorly rendered eyes, blurry details, text, and watermarks.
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

    console.log("Replicate avatar image URL:", replicateImageUrl);

    return replicateImageUrl;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    console.error("Error in createUserAvatar:", { message, data });

    throw new Error(`User avatar creation failed: ${message}`);
  }
};
