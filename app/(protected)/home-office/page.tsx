import type { FC } from "react";
import { redirect } from "next/navigation";
import { routes } from "@/consts/routes";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { getTownSquareData } from "@/lib/town-square/customers";
import { HomeOffice } from "./_components/home-office";

const HomeOfficePage: FC = async () => {
  const user = await getPageUser(routes.homeOffice);
  if (!user) redirect(getLoginUrl(routes.homeOffice));

  const { customers, avatarConfiguration } = await getTownSquareData(user);
  return (
    <HomeOffice
      customers={customers}
      avatarConfiguration={avatarConfiguration}
    />
  );
};

export default HomeOfficePage;
