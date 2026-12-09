import type { FC } from "react";
import { redirect } from "next/navigation";
import { getLoginUrl } from "@/lib/auth/return-to";
import { getStudentPageUser } from "@/lib/auth/current-user";
import { FactoryShop } from "./_components/factory-shop";

const FactoryShopPage: FC = async () => {
  const user = await getStudentPageUser("/factory-shop");

  if (!user) {
    redirect(getLoginUrl("/factory-shop"));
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
