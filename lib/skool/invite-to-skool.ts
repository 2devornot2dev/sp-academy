// lib/skool/invite-to-skool.ts
export async function inviteUserToSkool({
  email,
  firstName,
  lastName,
}: {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
}) {
  const webhookUrl = process.env.SKOOL_WEBHOOK_URL; // From Skool Plugins -> Webhook / Zapier
  if (!webhookUrl || !email) return;

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        first_name: firstName || "Spoon",
        last_name: lastName || "Learner",
      }),
    });
  } catch (err) {
    console.error("[SKOOL_INVITE] Failed to trigger Skool invite:", err);
  }
}