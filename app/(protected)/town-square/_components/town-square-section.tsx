import type { FC } from "react";
import { connection } from "next/server";
import { StudentAvatar } from "@/components/avatar/student-avatar";
import type { CurrentUser } from "@/lib/auth/current-user";
import { shuffleCustomers } from "@/lib/town-square/customer-filters";
import { getTownSquareData } from "@/lib/town-square/customers";
import { CustomerEmptyState } from "./customer-empty-state";
import { TownSquare } from "./town-square";
import { TownSquareHero } from "./town-square-hero";
import { PedagogyBanner } from "./pedagogy-banner";
import { TownSquareIntro } from "./town-square-intro";

export const TownSquareSection: FC<{ user: CurrentUser }> = async ({
  user,
}) => {
  await connection();
  const { customers, avatarConfiguration, curriculum } =
    await getTownSquareData(user);

  return (
    <div className="flex flex-col gap-section">
      <TownSquareIntro />
      {customers.length === 0 ? (
        <>
          <TownSquareHero
            opportunityCount={0}
            isCurriculumView={Boolean(curriculum)}
            avatar={
              <StudentAvatar
                configuration={avatarConfiguration}
                size={160}
                className="h-auto w-full"
              />
            }
          />
          <CustomerEmptyState />
        </>
      ) : (
        <>
          <TownSquare
            customers={shuffleCustomers(customers)}
            avatarConfiguration={avatarConfiguration}
            curriculum={curriculum}
          />
          <PedagogyBanner
            isCurriculumView={Boolean(curriculum)}
            avatars={customers
              .filter((customer) => !customer.isCompleted)
              .map((customer) => customer.avatar)}
          />
        </>
      )}
    </div>
  );
};
