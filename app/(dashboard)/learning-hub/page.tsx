import { cookies } from "next/headers";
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
import { startNextMilestoneDaisyChain } from "@/lib/foundation/advance-build-chain";
import { prisma } from "@/lib/prisma";
import { MAX_COURSE_SPOONS } from "@/lib/foundation/curriculum-limits";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await requireUser();
  const cookieStore = await cookies();
  const savedTrack = cookieStore.get("spoon_track")?.value;
  const initialTrack =
    savedTrack === "HARD" || savedTrack === "STANDARD" ? savedTrack : undefined;

  const params = await searchParams;
  const setupToken =
    typeof params?.setup === "string" ? params.setup : undefined;

  const [initialPath, userLang, generationData, entitlements, dbUser] =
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

  let path = initialPath;
  const std = path?.standardTrack;
  const completedStdSpoons =
    std?.lessons.filter((l) => Boolean(l.completedAt)).length ?? 0;

  // Upgraded Trial user finished Milestone 1 (or any milestone) and needs the next Spoon kicked off
  if (
    !entitlements.isTrial &&
    std &&
    std.currentFocus === null &&
    completedStdSpoons >= 3 &&
    completedStdSpoons < MAX_COURSE_SPOONS
  ) {
    await startNextMilestoneDaisyChain({
      courseId: std.courseId,
      currentMilestoneIndex: Math.ceil(completedStdSpoons / 3),
    });
    path = await getLearningPath(user.id);
  }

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
          initialTrack={initialTrack}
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