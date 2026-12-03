import "server-only";
import type { CodeReview } from "@/lib/ai/code-review";
import type { CodeVersionFile } from "@/lib/code-version/body";
import { ConversationRole, SessionStatus } from "@/lib/generated/prisma/enums";
import { prisma } from "@/prisma/prisma";

export class ClosedSessionError extends Error {}
export class CompletedSessionError extends Error {}

export const saveReviewedVersion = async ({
  userId,
  customerId,
  sessionId,
  versionId,
  files,
  review,
}: {
  userId: string;
  customerId: string;
  sessionId: string;
  versionId: string;
  files: CodeVersionFile[];
  review: CodeReview;
}) =>
  prisma.$transaction(async (transaction) => {
    // Serialize version saves so none can occur after a successful review.
    const available = await transaction.session.updateMany({
      where: { id: sessionId, status: SessionStatus.inProgress },
      data: { status: SessionStatus.inProgress },
    });
    if (available.count === 0) {
      const currentSession = await transaction.session.findUniqueOrThrow({
        where: { id: sessionId },
        select: { status: true },
      });
      if (currentSession.status === SessionStatus.success) {
        throw new CompletedSessionError();
      }
      throw new ClosedSessionError();
    }

    const createdAt = new Date();
    const version = await transaction.codeVersion.create({
      data: { id: versionId, sessionId, files, createdAt },
      select: { id: true, files: true, createdAt: true },
    });
    const savedReview = await transaction.conversationMessage.create({
      data: {
        sessionId,
        role: ConversationRole.assistant,
        content: review.reply,
        createdAt: new Date(createdAt.getTime() + 1),
      },
      select: { id: true, content: true, createdAt: true },
    });

    let rewardCoinsAwarded: number | null = null;
    if (review.accepted) {
      const { rewardCoins } = await transaction.customer.findUniqueOrThrow({
        where: { id: customerId },
        select: { rewardCoins: true },
      });
      await transaction.session.update({
        where: { id: sessionId },
        data: { status: SessionStatus.success },
      });
      await transaction.user.update({
        where: { id: userId },
        data: { coins: { increment: rewardCoins } },
      });
      rewardCoinsAwarded = rewardCoins;
    }

    return {
      version,
      review: savedReview,
      accepted: review.accepted,
      rewardCoinsAwarded,
      completionReward: rewardCoinsAwarded,
    };
  });
