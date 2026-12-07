// app/(dashboard)/dashboard/page.tsx
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-guard";
import { getHomeDashboardData } from "@/app/actions/get-home-dashboard";
import { getCurriculumRoadmap } from "@/lib/curriculum/get-curriculum-roadmap";
import { NewDashboardPage } from "@/components/home/new-dashboard-page";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, data] = await Promise.all([
    requireUser(),
    getHomeDashboardData(),
  ]);

  if (!data) redirect("/sign-in");

  const targetLang =
    (data.languageCard as any)?.targetLanguage ||
    (data.languageCard as any)?.languageCode ||
    (data.user as any)?.targetLanguage ||
    "fr-FR";

  const roadmap = await getCurriculumRoadmap(user.id, targetLang);

  return <NewDashboardPage data={data} roadmap={roadmap} />;
}