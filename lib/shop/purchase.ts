import "server-only";
import { shopPrices, type ShopItem } from "@/consts/shop";
import type { Prisma } from "@/lib/generated/prisma/client";

export const purchaseShopItem = async (
  transaction: Prisma.TransactionClient,
  userId: string,
  item: ShopItem,
): Promise<{ balance: number; owned: boolean }> => {
  await transaction.user.updateMany({
    where: {
      id: userId,
      coins: { gte: shopPrices[item] },
      NOT: { ownedShopItems: { has: item } },
    },
    data: {
      coins: { decrement: shopPrices[item] },
      ownedShopItems: { push: item },
    },
  });
  const user = await transaction.user.findUniqueOrThrow({
    where: { id: userId },
    select: { coins: true, ownedShopItems: true },
  });
  return { balance: user.coins, owned: user.ownedShopItems.includes(item) };
};
