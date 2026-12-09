import { z } from "zod";
import { shopPrices, type ShopItem } from "@/consts/shop";
import { readJsonBody } from "@/lib/http/json-body";
import { jsonResponse } from "@/lib/http/json-response";
import { getMessages } from "@/lib/i18n/messages";

const requestSchema = z.strictObject({ item: z.string() });
const isShopItem = (item: string): item is ShopItem =>
  Object.hasOwn(shopPrices, item);

export const createPurchaseHandler =
  (dependencies: {
    isSameOriginRequest: (request: Request) => boolean;
    requireStudentAuth: () => Promise<{ id: string }>;
    getAuthFailureStatus: (error: unknown) => number | null;
    purchase: (
      userId: string,
      item: ShopItem,
    ) => Promise<{ balance: number; owned: boolean }>;
    logError: (message: string) => void;
  }) =>
  async (request: Request): Promise<Response> => {
    const messages = getMessages().factoryShop;
    if (!dependencies.isSameOriginRequest(request)) {
      return jsonResponse({ error: messages.api.invalidRequest }, 403);
    }

    try {
      const user = await dependencies.requireStudentAuth();
      const body = await readJsonBody(request, 1024);
      if (body.kind !== "valid") {
        return jsonResponse(
          { error: messages.api.invalidRequest },
          body.kind === "too_large" ? 413 : 400,
        );
      }
      const parsed = requestSchema.safeParse(body.body);
      if (!parsed.success || !isShopItem(parsed.data.item)) {
        return jsonResponse({ error: messages.api.invalidRequest }, 400);
      }
      const result = await dependencies.purchase(user.id, parsed.data.item);
      if (!result.owned) {
        return jsonResponse(
          { error: messages.insufficientBalance, balance: result.balance },
          409,
        );
      }
      return jsonResponse({ balance: result.balance }, 200);
    } catch (error) {
      const status = dependencies.getAuthFailureStatus(error);
      if (status !== null) {
        return jsonResponse({ error: messages.api.unavailable }, status);
      }
      dependencies.logError("Shop purchase failed");
      return jsonResponse({ error: messages.purchaseFailed }, 500);
    }
  };
