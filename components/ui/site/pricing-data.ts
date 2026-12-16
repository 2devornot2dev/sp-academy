// components/pricing/pricing-data.ts

export type PlanAccent = "primary" | "secondary" | "tertiary";
export type BillingIntervalOption = "monthly" | "annual";

export type Plan = {
  id: string;
  name: string;
  label: string;
  badge?: string;
  accent: PlanAccent;
  featured: boolean;
  price: string;
  originalPrice: string;
  period: string;
  annualPrice?: string;
  annualTotal?: string;
  annualSavingsLabel?: string;
  description: string;
  features: string[];
  cta: { label: string; href: string };
};

export type PricingData = {
  eyebrow: string;
  heading: string;
  headingAccent: string;
  intro: string;
  footnote: string;
  plans: Plan[];
};

// ---------------------------------------------------------------------------
// 1. INDIVIDUAL PLANS
// ---------------------------------------------------------------------------

export const PLAN_FREE_MILESTONE: Plan = {
  id: "free",
  name: "Milestone 1 Pass",
  label: "Free Test Drive",
  badge: "No Credit Card Required",
  accent: "secondary",
  featured: false,
  price: "$0",
  originalPrice: "",
  period: "Free trial",
  description:
    "Test-drive the complete 3–3–1 voice engine, Verb Sheet, and a live AI call through Milestone 1.",
  features: [
    "Spoons 1–3 (8 voice & listening stages each)",
    "Vocab Bridges 1–3 + Milestone 1 Illustrated Verb Sheet",
    "1 Live 3-min AI Conversation + AI Review & Workout",
    "Boss Stage 1 + Personalized Video Graduation",
    "Personal Neural Word Matrix tracking",
  ],
  cta: {
    label: "Start Milestone 1 Free",
    href: "/onboarding",
  },
};

export const PLAN_CORE_FOUNDER: Plan = {
  id: "founder",
  name: "Founder",
  label: "Holiday Founder Special",
  badge: "Xmas Special · Rate locked for life",
  accent: "primary",
  featured: true,
  price: "$25",
  originalPrice: "$35",
  period: "CAD /month",
  annualPrice: "$20",
  annualTotal: "$240 CAD billed annually",
  annualSavingsLabel: "2+ months free (Save $60)",
  description:
    "15 full learning cycles per month + Illustrated Verb Sheets, AI Whiteboard & daily speaking sprints.",
  features: [
    "45 Spoons + 45 Video Vocab Bridges /mo",
    "22 Pathing Verb Sheets + Live AI Whiteboard & Photo Grading",
    "15 lip-synced Boss gauntlets + Video Graduations /mo",
    "5 daily 3-min AI Conversation sprints + Live Notepad",
    "Vocab Ladders (unlocks at Spoon 15) + Hard Mode",
    "Private Skool Founder Community & Holiday rate lock",
  ],
  cta: {
    label: "Claim Holiday Founder",
    href: "/onboarding",
  },
};

export const PLAN_UNLIMITED_PLUS: Plan = {
  id: "unlimited",
  name: "Unlimited+",
  label: "Holiday Pro Special",
  badge: "Xmas Special · For Pro Learners",
  accent: "secondary",
  featured: false,
  price: "$105",
  originalPrice: "$125",
  period: "CAD /month",
  annualPrice: "$83",
  annualTotal: "$999 CAD billed annually",
  annualSavingsLabel: "Save $261/year",
  description:
    "Maximum monthly Spoon volume, zero cooldowns between AI calls, and Unlimited Sprite Energy.",
  features: [
    "180 Spoons + 180 Video Vocab Bridges /mo",
    "60 cinematic Boss Stage assessments + Graduations /mo",
    "15 daily 3-min AI Conversations (zero cooldown)",
    "All 22 Verb Sheets + Unlimited Sprite Energy (⚡) & Books",
    "Full Hard Mode Spiral (Parts IV–IX) + Vocab Ladders",
    "VIP Private Skool Community access",
  ],
  cta: {
    label: "Claim Holiday Unlimited+",
    href: "/onboarding",
  },
};

export const PLAN_ENTERPRISE: Plan = {
  id: "enterprise",
  name: "Enterprise",
  label: "For organizations",
  accent: "tertiary",
  featured: false,
  price: "Custom",
  originalPrice: "",
  period: "",
  description: "Spoken language training for teams, schools, and companies.",
  features: [
    "Everything in Unlimited+ with custom seats",
    "Team dashboards & Word Matrix analytics",
    "Custom workplace scenarios & Boss Stages",
    "Single Sign-On (SSO) & admin billing",
    "Dedicated onboarding & SLA support",
  ],
  cta: {
    label: "Contact sales",
    href: "/contact",
  },
};

// ---------------------------------------------------------------------------
// 2. ARRAYS
// ---------------------------------------------------------------------------

export const PRICING_PLANS_PAID_ONLY: Plan[] = [
  PLAN_CORE_FOUNDER,
  PLAN_UNLIMITED_PLUS,
  PLAN_ENTERPRISE,
];

export const PRICING_PLANS_WITH_FREE: Plan[] = [
  PLAN_FREE_MILESTONE,
  PLAN_CORE_FOUNDER,
  PLAN_UNLIMITED_PLUS,
];

// ---------------------------------------------------------------------------
// 3. EXPORT
// ---------------------------------------------------------------------------

export const PRICING_DATA: PricingData = {
  eyebrow: "Holiday Launch Special 🎄",
  heading: "Holiday pricing.",
  headingAccent: "Real fluency.",
  intro:
    "Lock in our limited Holiday Launch rate for life—personalized voice Spoons, Verb Sheets with Live AI Whiteboard, Boss gauntlets, and daily AI speaking sprints.",
  footnote:
    "Prices in CAD. Holiday Launch members keep their discounted rate locked in for the lifetime of their active subscription.",
  plans: PRICING_PLANS_WITH_FREE,
};