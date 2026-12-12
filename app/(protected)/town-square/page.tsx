import { Suspense, type FC } from "react";
import { redirect } from "next/navigation";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { canViewCurriculum } from "@/lib/auth/user-roles";
import { TownSquareSection } from "./_components/town-square-section";
import { TownSquareSkeleton } from "./_components/town-square-skeleton";
import { routes } from "@/consts/routes";

const Home: FC = async () => {
  const user = await getPageUser(routes.townSquare);
  if (!user) redirect(getLoginUrl(routes.townSquare));

  return (
    <section className="mx-auto w-full max-w-content px-page-inline py-section">
      <Suspense
        fallback={
          <TownSquareSkeleton isCurriculumView={canViewCurriculum(user)} />
        }
      >
        <TownSquareSection user={user} />
      </Suspense>
    </section>
  );
};

export default Home;
