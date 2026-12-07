import { Suspense, type FC } from "react";
import { TownSquareSection } from "./_components/town-square-section";
import { TownSquareSkeleton } from "./_components/town-square-skeleton";

const Home: FC = () => {
  return (
    <section className="mx-auto w-full max-w-content px-page-inline py-section">
      <Suspense fallback={<TownSquareSkeleton />}>
        <TownSquareSection />
      </Suspense>
    </section>
  );
};

export default Home;
