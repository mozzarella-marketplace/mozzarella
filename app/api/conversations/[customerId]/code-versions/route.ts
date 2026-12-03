import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, AuthError } from "@/lib/auth/current-user";
import { isSameOriginRequest } from "@/lib/auth/csrf";
import { codeVersionBodySchema } from "@/lib/code-version/body";
import { readJsonBody } from "@/lib/http/json-body";
import { getMessages } from "@/lib/i18n/messages";
import { logger } from "@/lib/logging/logger";
import { prisma } from "@/prisma/prisma";

const MAX_REQUEST_BYTES = 256 * 1024;

const jsonResponse = (body: object, status: number) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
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

    const parsedInput = codeVersionBodySchema.safeParse(input.body);

    if (!parsedInput.success) {
      return jsonResponse({ error: messages.invalidRequest }, 400);
    }

    const customer = await prisma.customer.findFirst({
      where: { id: parsedCustomerId.data, isActive: true },
      select: { id: true },
    });

    if (!customer) {
      return jsonResponse({ error: messages.notFound }, 404);
    }

    const sessionId = `${user.id}:${customer.id}`;
    const version = await prisma.codeVersion.create({
      data: {
        sessionId,
        files: parsedInput.data.files,
      },
      select: { id: true, files: true, createdAt: true },
    });

    return jsonResponse({ version }, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonResponse({ error: messages.unavailable }, error.status);
    }

    logger.error("Customer code version could not be saved");
    return jsonResponse({ error: messages.unavailable }, 500);
  }
};
