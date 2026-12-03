import "server-only";
import { codeVersionFilesSchema } from "@/lib/code-version/body";
import { SessionStatus } from "@/lib/generated/prisma/enums";
import { logger } from "@/lib/logging/logger";
import { prisma } from "@/prisma/prisma";

export const getSessionWorkspace = async (
  userId: string,
  customerId: string,
) => {
  try {
    const session = await prisma.session.findUnique({
      where: { userId_customerId: { userId, customerId } },
      select: {
        status: true,
        userStory: { select: { content: true, language: true } },
        messages: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: { id: true, role: true, content: true, createdAt: true },
        },
        versions: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: { id: true, files: true, createdAt: true },
        },
      },
    });
    return {
      userStory: session?.userStory ?? null,
      conversation: session?.messages ?? [],
      codeVersions: (session?.versions ?? []).map((version) => ({
        ...version,
        files: codeVersionFilesSchema.parse(version.files),
      })),
      completion: session?.status === SessionStatus.success,
    };
  } catch (error) {
    logger.error("Customer workspace query failed");
    throw error;
  }
};

export const getOrCreateSession = async (
  userId: string,
  customerId: string,
) => {
  await prisma.session.createMany({
    data: [{ userId, customerId }],
    skipDuplicates: true,
  });
  return prisma.session.findUniqueOrThrow({
    where: { userId_customerId: { userId, customerId } },
    select: { id: true, status: true },
  });
};
