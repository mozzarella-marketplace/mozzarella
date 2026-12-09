import { isSameOriginRequest } from "@/lib/auth/csrf";
import { AuthError, requireStudentAuth } from "@/lib/auth/current-user";
import { logger } from "@/lib/logging/logger";
import { createPurchaseHandler } from "@/lib/shop/purchase-handler";
import { purchaseShopItem } from "@/lib/shop/purchase";
import { prisma } from "@/prisma/prisma";

export const POST = createPurchaseHandler({
  isSameOriginRequest,
  requireStudentAuth,
  getAuthFailureStatus: (error) =>
    error instanceof AuthError ? error.status : null,
  purchase: async (userId, item) =>
    prisma.$transaction((transaction) =>
      purchaseShopItem(transaction, userId, item),
    ),
  logError: (message) => logger.error(message),
});
