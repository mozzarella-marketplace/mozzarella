import type { PrismaClient } from "../lib/generated/prisma/client";

type ProductTipSeed = {
  key: string;
  title: string;
  body: string;
  action: string;
};

export const seedProductTips = async (
  prisma: PrismaClient,
  locale: string,
  tips: readonly ProductTipSeed[],
) => {
  if (new Set(tips.map((tip) => tip.key)).size !== tips.length) {
    throw new Error("Product tip seed keys must be distinct");
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.$executeRaw`LOCK TABLE "product_tips" IN SHARE ROW EXCLUSIVE MODE`;
    for (const tip of tips) {
      await transaction.productTip.upsert({
        where: { locale_key: { locale, key: tip.key } },
        create: { ...tip, locale },
        update: { title: tip.title, body: tip.body, action: tip.action },
      });
    }
  });
};
