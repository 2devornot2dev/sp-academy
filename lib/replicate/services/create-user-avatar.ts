// lib/replicate/services/create-user-avatar.ts
import { replicate } from "../config/client";

export interface UserAvatarData {
  description: string;
  style: string;
  type: string;
}

const TYPE_PROMPTS: Record<string, string> = {
  digital_illustration:
    "Rendered as a high-craft stylized 3D animated character illustration with expressive eyes, rich tactile textures on hair, skin, and clothing, and soft sculptural shading.",
  realistic_image:
    "Photographed on an 85mm f/1.8 lens on Kodak Portra 400 film with authentic skin texture, fine hair detail, crisp catchlights in the eyes, and a natural shallow depth of field.",
};

const STYLE_PROMPTS: Record<string, string> = {
  default:
    "Lit by warm golden key light from the side and cool ambient fill, set against a softly out-of-focus atmospheric backdrop with rich color depth.",
  neon:
    "Illuminated by crisp electric cyan and magenta neon rim light catching the edges of the hair and shoulders against a dark moody backdrop with glowing bokeh.",
  cyberpunk:
    "Set on a rainy futuristic night street where glowing holographic signs and neon reflections cast dramatic colored light across the face and collar, with blurred city lights behind.",
  "low-poly":
    "Sculpted in bold faceted low-poly geometric planes with crisp edges, tactile matte shading, and dramatic colored studio rim lighting against a smooth dark gradient backdrop.",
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
  const styleClause = STYLE_PROMPTS[data.style] || STYLE_PROMPTS.default;

  const finalPrompt = [
    `A close-up chest-up portrait of ${subject}, turned slightly at a three-quarter angle and looking toward the camera with an expressive, charismatic face.`,
    typeClause,
    styleClause,
  ].join(" ");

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

    const replicateImageUrl = extractOutputUrl(finishedPrediction.output);
    if (!replicateImageUrl || !replicateImageUrl.startsWith("http")) {
      throw new Error("No valid image URL received from Replicate");
    }

    console.log("Replicate flux-2-klein-4b image URL:", replicateImageUrl);
    return replicateImageUrl;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in createUserAvatar:", { message, data });
    throw new Error(`User avatar creation failed: ${message}`);
  }
};