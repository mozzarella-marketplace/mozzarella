import { z } from "zod";
import { requireAuth, AuthError } from "@/lib/auth/current-user";
import { isSameOriginRequest } from "@/lib/auth/csrf";
import {
  buildCodeVersionContext,
  buildCustomerConversationSystemPrompt,
  codeReviewInstructions,
} from "@/lib/ai/customer-conversation-prompt";
import { buildConversationHistory } from "@/lib/ai/conversation-history";
import {
  conversationProvider,
  isConversationInputWithinLimit,
} from "@/lib/ai/conversation-provider";
import { codeReviewOutputSchema, parseCodeReview } from "@/lib/ai/code-review";
import {
  countDailyConversationActivity,
  getConversationCustomer,
  getRecentConversation,
} from "@/lib/conversation/queries";
import { defaultLocale } from "@/consts/locales";
import {
  codeVersionBodySchema,
  codeVersionFilesSchema,
} from "@/lib/code-version/body";
import {
  ClosedSessionError,
  CompletedSessionError,
  saveReviewedVersion,
} from "@/lib/code-version/save-reviewed-version";
import { ConversationRole, SessionStatus } from "@/lib/generated/prisma/enums";
import { Prisma } from "@/lib/generated/prisma/client";
import { readJsonBody } from "@/lib/http/json-body";
import { jsonResponse } from "@/lib/http/json-response";
import { getMessages } from "@/lib/i18n/messages";
import { logger } from "@/lib/logging/logger";
import { prisma } from "@/prisma/prisma";
import { getOrCreateSession } from "@/lib/session/session";
import { env } from "@/lib/config/env";

const MAX_REQUEST_BYTES = 256 * 1024;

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

    const parsedInput = codeVersionBodySchema.safeParse(input.body);

    if (!parsedInput.success) {
      return jsonResponse({ error: messages.invalidRequest }, 400);
    }

    const customer = await getConversationCustomer(parsedCustomerId.data);

    if (!customer) {
      return jsonResponse({ error: messages.notFound }, 404);
    }

    const session = await getOrCreateSession(user.id, customer.id);
    if (session.status === SessionStatus.closed) {
      return jsonResponse({ error: messages.sessionClosed }, 409);
    }
    const sessionId = session.id;
    const { versionId, files } = parsedInput.data;
    const findPreviousVersion = () =>
      prisma.codeVersion.findUnique({
        where: { id: versionId },
        select: {
          id: true,
          sessionId: true,
          files: true,
        },
      });

    const previousResponse = (
      previous: NonNullable<Awaited<ReturnType<typeof findPreviousVersion>>>,
    ) => {
      if (
        previous.sessionId !== sessionId ||
        JSON.stringify(codeVersionFilesSchema.parse(previous.files)) !==
          JSON.stringify(files)
      ) {
        return jsonResponse({ error: messages.invalidRequest }, 409);
      }

      return jsonResponse({ error: messages.versionAlreadySubmitted }, 409);
    };

    const previous = await findPreviousVersion();
    if (previous) {
      return previousResponse(previous);
    }

    if (session.status === SessionStatus.success) {
      return jsonResponse({ error: messages.versionAfterSuccess }, 409);
    }

    const [dailyActivity, { history, codeVersions }] = await Promise.all([
      countDailyConversationActivity(user.id),
      getRecentConversation(sessionId),
    ]);

    if (dailyActivity >= env.MAX_DAILY_MESSAGES) {
      return jsonResponse(
        { error: messages.dailyLimit(env.MAX_DAILY_MESSAGES) },
        429,
      );
    }

    const providerInput = {
      system:
        buildCustomerConversationSystemPrompt(customer, defaultLocale) +
        codeReviewInstructions,
      outputSchema: codeReviewOutputSchema,
      messages: [
        ...buildConversationHistory(history, codeVersions),
        {
          role: ConversationRole.user,
          content: buildCodeVersionContext({ files, createdAt: new Date() }),
        },
      ],
    };

    if (!isConversationInputWithinLimit(providerInput)) {
      return jsonResponse({ error: messages.inputTooLarge }, 413);
    }

    const reviewResult =
      await conversationProvider.generateReply(providerInput);

    if (reviewResult.kind === "failure") {
      logger.error("Code review provider request failed", {
        reason: reviewResult.reason,
        ...(reviewResult.status ? { status: reviewResult.status } : {}),
      });
      return jsonResponse({ error: messages.unavailable }, 502);
    }

    const review = parseCodeReview(reviewResult.reply);
    if (!review) {
      logger.error("Code review provider returned an invalid verdict");
      return jsonResponse({ error: messages.unavailable }, 502);
    }

    try {
      const saved = await saveReviewedVersion({
        userId: user.id,
        customerId: customer.id,
        sessionId,
        versionId,
        files,
        review,
      });

      return jsonResponse(saved, 201);
    } catch (error) {
      if (error instanceof CompletedSessionError) {
        const racedVersion = await findPreviousVersion();
        return racedVersion
          ? previousResponse(racedVersion)
          : jsonResponse({ error: messages.versionAfterSuccess }, 409);
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const racedVersion = await findPreviousVersion();
        if (racedVersion) {
          return previousResponse(racedVersion);
        }
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonResponse({ error: messages.unavailable }, error.status);
    }
    if (error instanceof ClosedSessionError) {
      return jsonResponse({ error: messages.sessionClosed }, 409);
    }

    logger.error("Customer code version could not be saved");
    return jsonResponse({ error: messages.unavailable }, 500);
  }
};
