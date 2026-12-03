import "server-only";
import { ConversationRole } from "@/lib/generated/prisma/enums";
import { prisma } from "@/prisma/prisma";

const MAX_HISTORY_MESSAGES = 20;
const MAX_CODE_VERSIONS = 2;

export const getConversationCustomer = (customerId: string) =>
  prisma.customer.findFirst({
    where: { id: customerId, isActive: true },
    select: {
      id: true,
      name: true,
      role: true,
      businessName: true,
      city: true,
      summary: true,
      topic: true,
      difficulty: true,
      personality: true,
      speakingStyle: true,
      problemBrief: true,
    },
  });

export const countDailyConversationActivity = async (userId: string) => {
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);

  const [messages, versions] = await Promise.all([
    prisma.conversationMessage.count({
      where: {
        session: { userId },
        role: ConversationRole.user,
        createdAt: { gte: dayStart },
      },
    }),
    prisma.codeVersion.count({
      where: { session: { userId }, createdAt: { gte: dayStart } },
    }),
  ]);
  return messages + versions;
};

export const getRecentConversation = async (sessionId: string) => {
  const [history, codeVersions] = await Promise.all([
    prisma.conversationMessage.findMany({
      where: { sessionId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: MAX_HISTORY_MESSAGES,
      select: { id: true, role: true, content: true, createdAt: true },
    }),
    prisma.codeVersion.findMany({
      where: { sessionId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: MAX_CODE_VERSIONS,
      select: { id: true, files: true, createdAt: true },
    }),
  ]);
  return { history, codeVersions };
};
