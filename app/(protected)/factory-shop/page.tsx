import type { FC } from "react";
import { redirect } from "next/navigation";
import { getLoginUrl } from "@/lib/auth/return-to";
import { getPageUser } from "@/lib/auth/current-user";
import { FactoryShop } from "./_components/factory-shop";
import { routes } from "@/consts/routes";

const FactoryShopPage: FC = async () => {
  const user = await getPageUser(routes.factoryShop);

  if (!user) {
    redirect(getLoginUrl(routes.factoryShop));
  }

  return (
    <FactoryShop
      initialConfiguration={user.avatarConfiguration}
      balance={user.coins}
      initialOwnedItems={user.ownedShopItems}
    />
  );
};

export default FactoryShopPage;
