import { z } from "zod";
import { ConversationRole, SessionStatus } from "@/lib/generated/prisma/enums";
import { requireAuth, AuthError } from "@/lib/auth/current-user";
import { isSameOriginRequest } from "@/lib/auth/csrf";
import {
  buildCustomerConversationSystemPrompt,
  chatInstructions,
} from "@/lib/ai/customer-conversation-prompt";
import { buildConversationHistory } from "@/lib/ai/conversation-history";
import {
  conversationProvider,
  isConversationInputWithinLimit,
} from "@/lib/ai/conversation-provider";
import {
  countDailyConversationActivity,
  getConversationCustomer,
  getRecentConversation,
} from "@/lib/conversation/queries";
import { prisma } from "@/prisma/prisma";
import { getMessages } from "@/lib/i18n/messages";
import { logger } from "@/lib/logging/logger";
import { readJsonBody } from "@/lib/http/json-body";
import { jsonResponse } from "@/lib/http/json-response";
import { MAX_CONVERSATION_MESSAGE_LENGTH } from "@/consts/conversation";
import { defaultLocale } from "@/consts/locales";
import { getOrCreateSession } from "@/lib/session/session";
import { env } from "@/lib/config/env";

const MAX_REQUEST_BYTES = 4_096;

const conversationBodySchema = z.object({
  message: z.string().trim().min(1).max(MAX_CONVERSATION_MESSAGE_LENGTH),
});

export const POST = async (
  request: Request,
  { params }: { params: Promise<{ customerId: string }> },
) => {
  const messages = getMessages().conversation.api;

  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: messages.invalidRequest }, 403);
  }

  const { customerId } = await params;
  const parsedCustomerId = z.uuid().safeParse(customerId);

  if (!parsedCustomerId.success) {
    return jsonResponse({ error: messages.invalidRequest }, 400);
  }

  try {
    const user = await requireAuth();
    const input = await readJsonBody(request, MAX_REQUEST_BYTES);

    if (input.kind !== "valid") {
      return jsonResponse(
        { error: messages.invalidRequest },
        input.kind === "too_large" ? 413 : 400,
      );
    }

    const parsedInput = conversationBodySchema.safeParse(input.body);

    if (!parsedInput.success) {
      return jsonResponse({ error: messages.invalidRequest }, 400);
    }

    const customer = await getConversationCustomer(parsedCustomerId.data);

    if (!customer) {
      return jsonResponse({ error: messages.notFound }, 404);
    }

    const session = await getOrCreateSession(user.id, parsedCustomerId.data);
    if (session.status === SessionStatus.closed) {
      return jsonResponse({ error: messages.sessionClosed }, 409);
    }
    if (session.status === SessionStatus.success) {
      return jsonResponse({ error: messages.conversationCompleted }, 409);
    }
    const sessionId = session.id;
    const dailyActivity = await countDailyConversationActivity(user.id);
    if (dailyActivity >= env.MAX_DAILY_MESSAGES) {
      return jsonResponse(
        { error: messages.dailyLimit(env.MAX_DAILY_MESSAGES) },
        429,
      );
    }

    const { history, codeVersions } = await getRecentConversation(sessionId);

    const providerInput = {
      system:
        buildCustomerConversationSystemPrompt(customer, defaultLocale) +
        chatInstructions,
      messages: [
        ...buildConversationHistory(history, codeVersions),
        { role: ConversationRole.user, content: parsedInput.data.message },
      ],
    };

    if (!isConversationInputWithinLimit(providerInput)) {
      return jsonResponse({ error: messages.inputTooLarge }, 413);
    }

    const result = await conversationProvider.generateReply(providerInput);

    if (result.kind === "failure") {
      const logMessages = {
        request_failed: "AI provider request failed",
        upstream_error: "AI provider returned an unsuccessful response",
        invalid_response: "AI provider returned an invalid response",
        response_limit: "AI provider response reached the token limit",
        refused: "AI provider refused the request",
        empty_response: "AI provider returned no text response",
      } as const;

      logger.error(
        logMessages[result.reason],
        result.status ? { status: result.status } : undefined,
      );
      return jsonResponse({ error: messages.unavailable }, 502);
    }
    const reply = result.reply;

    const status = await prisma.$transaction(async (transaction) => {
      // Serialize message saves with successful version reviews.
      const available = await transaction.session.updateMany({
        where: { id: sessionId, status: SessionStatus.inProgress },
        data: { status: SessionStatus.inProgress },
      });
      if (available.count === 0) {
        const currentSession = await transaction.session.findUniqueOrThrow({
          where: { id: sessionId },
          select: { status: true },
        });
        return currentSession.status;
      }

      await transaction.conversationMessage.create({
        data: {
          sessionId,
          role: ConversationRole.user,
          content: parsedInput.data.message,
        },
      });
      await transaction.conversationMessage.create({
        data: {
          sessionId,
          role: ConversationRole.assistant,
          content: reply.trim(),
        },
      });
      return SessionStatus.inProgress;
    });

    if (status !== SessionStatus.inProgress) {
      return jsonResponse(
        {
          error:
            status === SessionStatus.success
              ? messages.conversationCompleted
              : messages.sessionClosed,
        },
        409,
      );
    }

    return jsonResponse({ reply: reply.trim() }, 200);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonResponse({ error: messages.unavailable }, error.status);
    }

    logger.error("Customer conversation failed");
    return jsonResponse({ error: messages.unavailable }, 500);
  }
};
