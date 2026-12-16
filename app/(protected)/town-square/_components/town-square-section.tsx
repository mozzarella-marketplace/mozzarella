import type { FC } from "react";
import { connection } from "next/server";
import { StudentAvatar } from "@/components/avatar/student-avatar";
import type { CurrentUser } from "@/lib/auth/current-user";
import {
  availableCustomers,
  shuffleCustomers,
} from "@/lib/town-square/customer-filters";
import { getTownSquareData } from "@/lib/town-square/customers";
import { CustomerEmptyState } from "./customer-empty-state";
import { TownSquare } from "./town-square";
import { TownSquareHero } from "./town-square-hero";
import { PedagogyBanner } from "./pedagogy-banner";

export const TownSquareSection: FC<{ user: CurrentUser }> = async ({
  user,
}) => {
  await connection();
  const { customers, avatarConfiguration, curriculum } =
    await getTownSquareData(user);
  const available = availableCustomers(customers);
  const allCompleted = customers.length > 0 && available.length === 0;

  return (
    <div className="flex flex-col gap-section">
      {available.length === 0 ? (
        <>
          <TownSquareHero
            opportunityCount={0}
            allCompleted={allCompleted}
            isCurriculumView={Boolean(curriculum)}
            avatar={
              <StudentAvatar
                configuration={avatarConfiguration}
                size={160}
                className="h-auto w-full"
              />
            }
          />
          <CustomerEmptyState allCompleted={allCompleted} />
        </>
      ) : (
        <>
          <TownSquare
            customers={shuffleCustomers(available)}
            avatarConfiguration={avatarConfiguration}
            curriculum={curriculum}
          />
          <PedagogyBanner
            isCurriculumView={Boolean(curriculum)}
            avatars={available.map((customer) => customer.avatar)}
          />
        </>
      )}
    </div>
  );
};
