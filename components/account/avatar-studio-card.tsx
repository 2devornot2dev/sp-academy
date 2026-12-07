// components/account/avatar-studio-card.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Loader2,
  Upload,
  Wand2,
  User,
  Sparkles,
  X,
  CheckCircle2,
  Check,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { updateAccountSettings } from "@/lib/actions";
import { authClient } from "@/lib/auth-client"; // adjust to your Better Auth client path

const QUICK_AVATAR_PROMPTS = [
  "3D animated traveler sipping espresso at a cozy Parisian café, warm lighting",
  "Stylized portrait of a friendly language explorer wearing headphones, vibrant colors",
  "Charming studio portrait with round glasses and a warm smile, soft bokeh background",
];

interface AvatarStudioCardProps {
  userId: string;
  imageUrl: string | null;
  setImageUrl: (url: string | null) => void;
  setSavedAvatarKeyOrUrl: (val: string | null) => void;
  initialGenerationsRemaining?: number;
}

export function AvatarStudioCard({
  userId,
  imageUrl,
  setImageUrl,
  setSavedAvatarKeyOrUrl,
  initialGenerationsRemaining = 5,
}: AvatarStudioCardProps) {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  // user.image holds the Google photo; custom avatars live in user.avatarUrl
  const sessionImage = session?.user?.image;
  const googleImageUrl = sessionImage?.includes("googleusercontent.com")
    ? sessionImage
    : null;
  const isUsingCustomAvatar = Boolean(imageUrl) && imageUrl !== googleImageUrl;

  const [generationsRemaining, setGenerationsRemaining] = useState(
    initialGenerationsRemaining,
  );
  const [showAvatarGenerator, setShowAvatarGenerator] = useState(false);
  const [avatarDescription, setAvatarDescription] = useState("");
  const [avatarType, setAvatarType] = useState("digital_illustration");
  const [avatarStyle, setAvatarStyle] = useState("default");
  const [aiImageUrl, setAiImageUrl] = useState<string | null>(null);
  const [unsavedAvatar, setUnsavedAvatar] = useState(false);
  const [avatarImgBroken, setAvatarImgBroken] = useState(false);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSavingAiAvatar, setIsSavingAiAvatar] = useState(false);
  const [isResettingGoogle, setIsResettingGoogle] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB.");
      e.target.value = "";
      return;
    }

    const previousImageUrl = imageUrl;
    const localPreview = URL.createObjectURL(file);
    setImageUrl(localPreview);
    setAvatarImgBroken(false);
    setIsUploadingPhoto(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("userId", userId);

      const res = await fetch(`/api/users/${userId}/upload-profile-picture`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to upload image");

      const dbVal = data.s3Key || data.key || data.url || data.imageUrl;
      if (!dbVal) throw new Error("Upload returned no image");
      const displayUrl =
        data.presignedUrl || data.url || data.imageUrl || localPreview;

      await updateAccountSettings(userId, { avatarUrl: dbVal });

      setImageUrl(displayUrl);
      setSavedAvatarKeyOrUrl(dbVal);
      setAiImageUrl(null);
      setUnsavedAvatar(false);
      toast.success("Profile picture updated!");
      router.refresh();
    } catch (err) {
      setImageUrl(previousImageUrl);
      toast.error(
        err instanceof Error ? err.message : "Failed to upload image.",
      );
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleResetToGoogleAvatar = async () => {
    if (!googleImageUrl || isResettingGoogle) return;
    setIsResettingGoogle(true);
    try {
      await updateAccountSettings(userId, { avatarUrl: null });
      setImageUrl(googleImageUrl);
      setSavedAvatarKeyOrUrl(null);
      setAvatarImgBroken(false);
      setAiImageUrl(null);
      setUnsavedAvatar(false);
      toast.success("Reverted to your Google profile picture!");
      router.refresh();
    } catch {
      toast.error("Failed to reset to Google avatar.");
    } finally {
      setIsResettingGoogle(false);
    }
  };

  const handleGenerateAvatar = async () => {
    if (generationsRemaining <= 0) {
      toast.error("Monthly generation limit reached.");
      return;
    }
    if (!avatarDescription.trim()) {
      toast.error("Please enter a short description.");
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch(`/api/users/${userId}/generate/avatar-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: avatarDescription.trim(),
          type: avatarType,
          style: avatarStyle,
          userId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to generate avatar");

      const genUrl =
        data.imageUrl || data.url || data.output?.[0] || data.output;
      if (!genUrl) throw new Error("No image URL returned");

      setAiImageUrl(genUrl);
      setGenerationsRemaining((p) =>
        typeof data.generationsRemaining === "number"
          ? data.generationsRemaining
          : Math.max(0, p - 1),
      );
      setUnsavedAvatar(true);
      toast.success("Avatar generated!");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to generate avatar.",
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveAvatar = async () => {
    if (!aiImageUrl || isSavingAiAvatar) return;
    setIsSavingAiAvatar(true);
    try {
      const res = await fetch(`/api/users/${userId}/generate/avatar/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiImageUrl, userId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save AI avatar");

      const dbVal = data.s3Key || data.key || data.url || aiImageUrl;
      const displayUrl = data.presignedUrl || data.url || aiImageUrl;

      await updateAccountSettings(userId, { avatarUrl: dbVal });

      setImageUrl(displayUrl);
      setSavedAvatarKeyOrUrl(dbVal);
      setAvatarImgBroken(false);
      setUnsavedAvatar(false);
      toast.success("AI avatar saved!");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save AI avatar.",
      );
    } finally {
      setIsSavingAiAvatar(false);
    }
  };

  return (
    <div className="rounded-3xl border-2 border-b-[6px] border-slate-200/90 border-b-slate-300 bg-white p-4 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 sm:pb-5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            Profile Avatar &amp; AI Studio
          </h2>
          <p className="text-[11px] sm:text-xs font-semibold text-slate-500">
            Upload your own photo, generate an AI persona, or use your Google
            photo.
          </p>
        </div>

        {!showAvatarGenerator && (
          <button
            type="button"
            onClick={() => setShowAvatarGenerator(true)}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-b-[3px] border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-black text-indigo-700 transition hover:bg-indigo-100"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>AI Avatar Studio</span>
          </button>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
        {/* LEFT: CIRCLE UPLOAD + RESET TO GOOGLE */}
        <div className="flex flex-col items-center justify-center space-y-3.5 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-5 sm:p-6">
          <div className="relative flex aspect-square w-28 sm:w-32 items-center justify-center overflow-hidden rounded-full border-4 border-sky-300 bg-white shadow-md ring-4 ring-sky-100">
            {imageUrl && !avatarImgBroken ? (
              <img
                src={imageUrl}
                alt="Profile Avatar"
                referrerPolicy="no-referrer"
                onError={() => setAvatarImgBroken(true)}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <User className="h-12 w-12 text-slate-300" />
            )}

            {(isUploadingPhoto || isResettingGoogle) && (
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-900/50 backdrop-blur-2xs">
                <Loader2 className="h-6 w-6 animate-spin text-white" />
              </div>
            )}
          </div>

          <div className="w-full space-y-2 text-center">
            <input
              type="file"
              id="profile-picture-input"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={isUploadingPhoto}
              className="hidden"
            />
            <Label
              htmlFor="profile-picture-input"
              className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-b-[3px] border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-slate-700 shadow-2xs transition hover:border-sky-300 hover:bg-sky-50 ${
                isUploadingPhoto ? "pointer-events-none opacity-60" : ""
              }`}
            >
              {isUploadingPhoto ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 text-blue-600" />
                  <span>Upload Photo</span>
                </>
              )}
            </Label>

            {/* Revert to Google avatar */}
            {googleImageUrl && isUsingCustomAvatar && (
              <button
                type="button"
                onClick={handleResetToGoogleAvatar}
                disabled={isResettingGoogle}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-slate-100/80 px-3 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-200/80 hover:text-slate-900"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Use Google Avatar</span>
              </button>
            )}

            <p className="text-[11px] font-semibold text-slate-400">
              JPG, PNG or WEBP (Max 5MB)
            </p>
          </div>
        </div>

        {/* RIGHT: AI AVATAR GENERATOR + CIRCLE PREVIEW */}
        {showAvatarGenerator ? (
          <div className="relative flex flex-col gap-5 rounded-2xl border-2 border-indigo-100 bg-gradient-to-br from-indigo-50/50 via-white to-sky-50/30 p-4 sm:p-5 md:col-span-2 md:flex-row">
            <button
              type="button"
              onClick={() => setShowAvatarGenerator(false)}
              className="absolute top-3 right-3 z-10 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex-1 space-y-3.5">
              <div className="flex items-center gap-2 pr-8">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border-b-2 border-indigo-800 bg-indigo-600 text-white">
                  <Wand2 className="h-3.5 w-3.5" />
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  Generate with AI
                </h3>
                <span className="ml-auto rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-black text-indigo-700 uppercase">
                  {generationsRemaining} left
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black tracking-wider text-slate-500 uppercase">
                    Type
                  </Label>
                  <select
                    value={avatarType}
                    onChange={(e) => setAvatarType(e.target.value)}
                    className="h-9 w-full rounded-xl border-2 border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="digital_illustration">
                      3D / Digital Art
                    </option>
                    <option value="realistic_image">Realistic Photo</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] font-black tracking-wider text-slate-500 uppercase">
                    Aesthetic
                  </Label>
                  <select
                    value={avatarStyle}
                    onChange={(e) => setAvatarStyle(e.target.value)}
                    className="h-9 w-full rounded-xl border-2 border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="default">Pixar / Spoon 3D</option>
                    <option value="neon">Neon Glow</option>
                    <option value="cyberpunk">Cyberpunk</option>
                    <option value="low-poly">Low-Poly 3D</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black tracking-wider text-slate-500 uppercase">
                    Prompt Description
                  </Label>
                  <button
                    type="button"
                    onClick={() =>
                      setAvatarDescription(
                        QUICK_AVATAR_PROMPTS[
                          Math.floor(
                            Math.random() * QUICK_AVATAR_PROMPTS.length,
                          )
                        ],
                      )
                    }
                    className="inline-flex items-center gap-1 text-[10px] font-black text-indigo-600 hover:text-indigo-800"
                  >
                    <RefreshCw className="h-2.5 w-2.5" />
                    <span>Inspire Me</span>
                  </button>
                </div>
                <Textarea
                  placeholder="e.g. smiling monkey..."
                  value={avatarDescription}
                  onChange={(e) => setAvatarDescription(e.target.value)}
                  className="min-h-[76px] resize-none rounded-xl border-2 border-slate-200 bg-white text-xs font-medium focus:border-indigo-500"
                />
              </div>

              <button
                type="button"
                onClick={handleGenerateAvatar}
                disabled={isGenerating || generationsRemaining <= 0}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border-b-4 border-indigo-800 bg-indigo-600 py-3 text-xs font-black text-white shadow-md transition hover:bg-indigo-500 active:translate-y-0.5 active:border-b-0 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Synthesizing Avatar...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {aiImageUrl ? "Generate Another" : "Create AI Avatar"}
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* CIRCLE AI PREVIEW + CIRCLE SAVE PILL */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 md:w-48">
              <div className="relative flex aspect-square w-28 items-center justify-center overflow-hidden rounded-full border-4 border-indigo-200 bg-slate-50 shadow-inner ring-4 ring-indigo-50">
                {isGenerating ? (
                  <div className="flex flex-col items-center gap-1.5 text-indigo-500">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="text-[10px] font-black uppercase">
                      Painting...
                    </span>
                  </div>
                ) : aiImageUrl ? (
                  <img
                    src={aiImageUrl}
                    alt="AI Preview"
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <Sparkles className="h-7 w-7 text-slate-300" />
                )}
              </div>

              <span className="mt-2.5 text-[11px] font-bold text-slate-400">
                {aiImageUrl
                  ? unsavedAvatar
                    ? "Unsaved Preview"
                    : "Applied ✓"
                  : "Preview"}
              </span>

              {aiImageUrl && (
                <button
                  type="button"
                  onClick={handleSaveAvatar}
                  disabled={isSavingAiAvatar || !unsavedAvatar}
                  className={`mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-full border-b-[3px] py-2.5 px-3 text-xs font-black transition active:translate-y-0.5 active:border-b-0 ${
                    unsavedAvatar
                      ? "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-sm hover:brightness-105"
                      : "cursor-default border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {isSavingAiAvatar ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : unsavedAvatar ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Apply &amp; Save</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Active Avatar</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 text-center md:col-span-2">
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full border-b-2 border-indigo-800 bg-indigo-600 text-white shadow-xs">
              <Wand2 className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-black text-slate-900">
              Want a custom AI-illustrated avatar?
            </h4>
            <p className="mt-0.5 mb-4 max-w-xs text-xs font-medium text-slate-500">
              Describe your vibe and generate a bespoke 3D or illustrated
              portrait for your profile.
            </p>
            <button
              type="button"
              onClick={() => setShowAvatarGenerator(true)}
              className="inline-flex items-center gap-2 rounded-full border-2 border-b-[3px] border-slate-200 bg-white px-5 py-2.5 text-xs font-black text-slate-800 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>Launch AI Studio</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}