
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
    Premium stylized 3D character design inspired by the visual quality
    of major animated feature films and high-end character-based video games.

    Create a memorable, distinctive character with beautifully designed
    facial features, expressive eyes, carefully sculpted hair, appealing
    proportions, and exceptional attention to detail.

    Rich tactile materials across skin, hair, and clothing.
    Beautifully rendered fabric, layered garments, subtle accessories,
    dimensional forms, sophisticated color design, and polished
    professional character-art rendering.

    The result should feel like a professionally commissioned
    hero character for a premium animated game.
  `,

  realistic_image: `
    High-end cinematic photographic portrait with exceptional
    photorealistic detail.

    Natural believable facial anatomy, authentic skin texture,
    detailed individual hair strands, realistic eyes with crisp
    catchlights, natural facial imperfections, and beautifully
    rendered clothing materials.

    Professionally styled wardrobe, sophisticated grooming,
    natural proportions, flattering portrait photography,
    realistic depth, and exceptional photographic quality.

    The result should look like a professionally photographed
    character portrait rather than an artificial AI-generated image.
  `,
};

// -----------------------------------------------------------------------------
// VISUAL STYLES
// -----------------------------------------------------------------------------

const STYLE_PROMPTS: Record<string, string> = {
  default: `
    Sophisticated character design with a vibrant but balanced
    color palette.

    Beautiful soft cinematic lighting, warm key light,
    subtle cool fill, dimensional shadows, and a visually rich
    atmospheric background with gentle depth and color.

    Premium contemporary character design with personality,
    style, and visual appeal.
  `,

  neon: `
    Futuristic neon-inspired character aesthetic.

    Vibrant electric cyan, ultraviolet, and magenta accents.
    Beautiful colored reflections across the character's hair,
    clothing, and face.

    Premium cyber-inspired fashion, luminous details,
    subtle glowing elements, and a dark atmospheric background
    with beautifully diffused neon bokeh.

    Bold, stylish, visually striking, and sophisticated.
  `,

  cyberpunk: `
    Premium futuristic cyberpunk character design.

    Distinctive futuristic streetwear, sophisticated layered
    clothing, subtle technological accessories, metallic details,
    and a bold personality.

    Atmospheric futuristic city lighting, cinematic reflections,
    subtle holographic elements, rich contrasting colors,
    and beautifully rendered environmental depth.

    The character should feel like a protagonist from a
    high-budget futuristic action-adventure game.
  `,

  "low-poly": `
    Beautifully crafted low-poly 3D character design.

    Distinctive geometric facial forms, intentional angular
    silhouettes, carefully constructed polygonal hair and clothing,
    bold faceted surfaces, sophisticated geometric shading,
    and a cohesive artistic color palette.

    Carefully balanced polygon density with clean geometry
    and intentional shapes.

    The result should resemble a professionally designed
    collectible 3D game character rather than a crude polygon model.
  `,

  toon: `
    Premium animated cartoon character aesthetic.

    Expressive facial features, beautifully exaggerated but
    appealing proportions, distinctive hairstyles, vibrant
    character design, and charming personality.

    Smooth sculptural forms, polished 3D materials,
    rich colors, beautiful highlights, and soft dimensional shading.

    Inspired by the visual quality of premium animated feature films.
  `,

  anime: `
    Premium anime-inspired character design.

    Beautifully illustrated facial features, expressive eyes,
    distinctive hairstyles, carefully designed clothing,
    and a strong recognizable character identity.

    Sophisticated anime color palettes, beautifully rendered
    hair highlights, clean details, subtle gradients,
    and polished modern anime-game aesthetics.

    The result should feel like a hero character from a
    premium Japanese role-playing game.
  `,

  collectible: `
    Premium designer collectible toy character aesthetic.

    Distinctive sculptural proportions, beautifully designed
    facial features, recognizable silhouette, polished surfaces,
    and carefully crafted clothing details.

    Beautiful vinyl, resin, and premium material finishes.
    Sophisticated color combinations, subtle surface reflections,
    and professional studio lighting.

    The character should feel like an exclusive collectible
    designer figure.
  `,

  comic: `
    Premium graphic novel and comic-book character illustration.

    Bold expressive facial features, confident character design,
    distinctive hairstyles, dramatic shadows, and strong silhouettes.

    Beautifully controlled ink outlines, sophisticated cel shading,
    rich color separation, subtle texture, and dynamic visual depth.

    Inspired by high-end modern superhero comic-book artwork.
  `,
};

// -----------------------------------------------------------------------------
// OUTPUT EXTRACTION
// -----------------------------------------------------------------------------

function extractOutputUrl(output: unknown): string | null {
  if (!output) return null;

  if (typeof output === "string") {
    return output;
  }

  if (Array.isArray(output) && output.length > 0) {
    const first = output[0];

    if (typeof first === "string") {
      return first;
    }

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
// CREATE USER AVATAR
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
    Create an exceptional, premium-quality character avatar.

    ==================================================
    CHARACTER IDENTITY
    ==================================================

    ${subject}

    Preserve the intended identity, appearance, and characteristics
    described above. Translate the description into a distinctive,
    memorable character design.

    The character should have personality and visual identity.
    Avoid generic faces and uninspired character designs.

    ==================================================
    CHARACTER DESIGN
    ==================================================

    Create a charismatic character with beautifully designed
    facial features, expressive eyes, carefully styled hair,
    appealing proportions, and a memorable silhouette.

    Give the character an interesting, thoughtfully designed outfit
    that complements their identity.

    Use layered clothing, attractive materials, subtle accessories,
    interesting textures, and intentional color combinations.

    Clothing should feel professionally designed rather than
    generic or randomly assembled.

    ==================================================
    COMPOSITION
    ==================================================

    Square 1:1 portrait composition.

    - Chest-up character portrait.
    - Character facing the camera at a subtle three-quarter angle.
    - Face clearly visible, unobstructed, and prominently featured.
    - Head and shoulders completely inside the frame.
    - Character occupies approximately 75-80% of the image.
    - Natural, confident, charismatic facial expression.
    - Both eyes clearly visible.
    - Beautifully balanced composition.
    - Camera positioned at approximately eye level.

    The face must remain the absolute focal point.

    ==================================================
    RENDERING TYPE
    ==================================================

    ${typeClause}

    ==================================================
    ART DIRECTION
    ==================================================

    ${styleClause}

    ==================================================
    LIGHTING AND DEPTH
    ==================================================

    Beautifully balanced cinematic lighting.

    Soft directional key light illuminating the face evenly.
    Gentle fill light preserving facial details and natural shadows.
    Subtle rim lighting separating the character from the background.

    Rich dimensional shading, beautiful highlights,
    natural color transitions, and polished material rendering.

    Avoid harsh shadows, overexposed highlights,
    flat lighting, and muddy colors.

    ==================================================
    BACKGROUND
    ==================================================

    Create a visually appealing background that complements
    the character's visual style.

    Keep the background atmospheric, softly detailed,
    and slightly out of focus.

    Use colors that complement the character rather than
    competing with their appearance.

    Do not include text, logos, watermarks, borders,
    additional characters, or distracting objects.

    ==================================================
    FINAL QUALITY
    ==================================================

    Exceptional detail and a polished professional finish.

    Sophisticated color grading, beautiful lighting,
    dimensional rendering, clean anatomy, carefully
    rendered facial features, and detailed clothing.

    The avatar should feel like a finished character
    from a premium commercial video game or animated production.

    ==================================================
    AVOID
    ==================================================

    Generic AI faces.
    Lifeless or emotionless expressions.
    Distorted facial anatomy.
    Asymmetrical or misaligned eyes.
    Unnatural facial proportions.
    Poorly rendered hair.
    Cheap-looking clothing.
    Flat lighting.
    Blurry facial details.
    Overly complicated backgrounds.
    Cropped heads or shoulders.
    Text, watermarks, logos, and borders.

    The character's face is the absolute focal point of the image.
  `;

  console.log("Running createUserAvatar (flux-2-klein-4b) with:", {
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

    console.log(
      "Replicate flux-2-klein-4b image URL:",
      replicateImageUrl,
    );

    return replicateImageUrl;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    console.error("Error in createUserAvatar:", {
      message,
      data,
    });

    throw new Error(`User avatar creation failed: ${message}`);
  }
};
