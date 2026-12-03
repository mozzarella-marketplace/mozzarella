import { Prisma, type PrismaClient } from "../lib/generated/prisma/client";
import { productTipSpacing } from "./product-tips";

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
  const desiredOrders = new Map(
    tips.map((tip, index) => [tip.key, (index + 1) * productTipSpacing]),
  );
  if (desiredOrders.size !== tips.length) {
    throw new Error("Product tip seed keys must be distinct");
  }

  await prisma.$transaction(async (transaction) => {
    // Keep deliveries from advancing a cursor while tip orders are being changed.
    await transaction.$executeRaw`LOCK TABLE "product_tip_progress" IN SHARE ROW EXCLUSIVE MODE`;
    await transaction.$executeRaw`LOCK TABLE "product_tips" IN SHARE ROW EXCLUSIVE MODE`;

    const existing = await transaction.productTip.findMany({
      where: { locale },
      select: { key: true, displayOrder: true },
    });
    const targetOrders = new Set(desiredOrders.values());
    if (
      existing.some(
        (tip) =>
          !desiredOrders.has(tip.key) && targetOrders.has(tip.displayOrder),
      )
    ) {
      throw new Error("Product tip seed order conflicts with an unseeded tip");
    }

    const occupiedOrders = new Set([
      ...existing.map((tip) => tip.displayOrder),
      ...targetOrders,
    ]);
    const moves = existing.flatMap((tip) => {
      const next = desiredOrders.get(tip.key);
      return next !== undefined && next !== tip.displayOrder
        ? [{ key: tip.key, previous: tip.displayOrder, next }]
        : [];
    });
    let temporaryOrder = -2147483648;
    for (const move of moves) {
      while (occupiedOrders.has(temporaryOrder)) {
        temporaryOrder += 1;
      }
      await transaction.productTip.update({
        where: { locale_key: { locale, key: move.key } },
        data: { displayOrder: temporaryOrder },
      });
      occupiedOrders.add(temporaryOrder);
    }

    for (const [index, tip] of tips.entries()) {
      const displayOrder = (index + 1) * productTipSpacing;
      await transaction.productTip.upsert({
        where: { locale_key: { locale, key: tip.key } },
        create: { ...tip, locale, displayOrder },
        update: {
          title: tip.title,
          body: tip.body,
          action: tip.action,
          displayOrder,
        },
      });
    }

    if (moves.length > 0) {
      await transaction.$executeRaw(Prisma.sql`
        UPDATE product_tip_progress
        SET last_display_order = CASE last_display_order
          ${Prisma.join(
            moves.map(
              ({ previous, next }) => Prisma.sql`WHEN ${previous} THEN ${next}`,
            ),
            " ",
          )}
          ELSE last_display_order
        END
        WHERE locale = ${locale}
          AND last_display_order IN (${Prisma.join(moves.map(({ previous }) => previous))})
      `);
    }
  });
};
