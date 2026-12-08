import FoundationHubPage from "@/components/learning-hub/foundation-hub-page";
import { getLearningPath } from "@/app/actions/get-learning-path";
import { getUserLanguage } from "@/app/actions/get-user-language";
import { requireUser } from "@/lib/auth-guard";
import { getUserEntitlements } from "@/lib/billing/entitlements";
import { getUserGeneration } from "@/lib/upstash";
import { PronunciationProvider } from "@/context/pronunciation-context";
import { MatrixProvider } from "@/context/matrix-context";
import { getLadderOverview } from "@/app/actions/ladder-actions";
import { getCurriculumRoadmap } from "@/lib/curriculum/get-curriculum-roadmap";
import { prisma } from "@/lib/prisma";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const setupToken =
    typeof params?.setup === "string" ? params.setup : undefined;

  const [path, userLang, generationData, entitlements, dbUser] =
    await Promise.all([
      getLearningPath(user.id),
      getUserLanguage(user.id),
      getUserGeneration(setupToken),
      getUserEntitlements(user.id),
      prisma.user.findUnique({
        where: { id: user.id },
        select: {
          email: true,
          hasClaimedSkool: true,
          skoolInvitedEmail: true,
        },
      }),
    ]);

  const activeTargetLang =
    path?.standardTrack?.targetLanguage ||
    userLang?.lang?.targetLanguage ||
    "fr-FR";

  const [ladderOverview, roadmap] = await Promise.all([
    getLadderOverview(user.id, activeTargetLang),
    getCurriculumRoadmap(user.id, activeTargetLang),
  ]);

  return (
    <PronunciationProvider>
      <MatrixProvider>
        <FoundationHubPage
          path={path}
          lang={userLang as any}
          generationData={generationData}
          ladder={ladderOverview}
          roadmap={roadmap}
          isTrial={entitlements.isTrial}
          skoolVip={{
            isPaid: entitlements.isPaid,
            userId: user.id,
            defaultEmail: dbUser?.email || (user as any)?.email || "",
            alreadyClaimedInDb: Boolean(dbUser?.hasClaimedSkool),
            initialInvitedEmail: dbUser?.skoolInvitedEmail ?? null,
          }}
        />
      </MatrixProvider>
    </PronunciationProvider>
  );
}