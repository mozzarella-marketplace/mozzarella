import "server-only";
import type { LocaleCode } from "@/consts/locales";
import { prisma } from "@/prisma/prisma";
import type { DeliveredProductTip } from "./delivery-response";

export const deliverRandomProductTip = async (
  locale: LocaleCode,
): Promise<DeliveredProductTip | null> => {
  const tips = await prisma.productTip.findMany({
    where: { locale, isActive: true },
    select: { key: true, title: true, body: true, action: true },
  });
  return tips[Math.floor(Math.random() * tips.length)] ?? null;
};
