// lib/replicate/services/create-user-avatar.ts 
import { replicate } from "../config/client";

export interface UserAvatarData {
  description: string;
  style: string;
  type: string;
}

const TYPE_PROMPTS: Record<string, string> = {
  digital_illustration:
    "3D Pixar-style stylized character portrait illustration, expressive friendly features, studio lighting, clean vibrant background",
  realistic_image:
    "Photorealistic close-up portrait headshot, natural lighting, shallow depth of field, crisp focus",
};

const STYLE_PROMPTS: Record<string, string> = {
  default: "warm inviting color palette, high detail, polished avatar frame",
  neon: "vibrant neon rim lighting, glowing synthwave color accents",
  cyberpunk: "futuristic cyberpunk aesthetic, cinematic neon reflections",
  "low-poly": "stylized geometric 3D render, playful toy-like finish",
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
  const typeClause =
    TYPE_PROMPTS[data.type] || TYPE_PROMPTS.digital_illustration;
  const styleClause = STYLE_PROMPTS[data.style] || STYLE_PROMPTS.default;

  const finalPrompt = [
    `Centered profile avatar headshot portrait: ${data.description.trim()}.`,
    typeClause,
    styleClause,
    "Centered composition suitable for a circular/rounded square profile icon, no text, no watermarks.",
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