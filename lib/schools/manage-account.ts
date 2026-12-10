import "server-only";
import type { Prisma, PrismaClient } from "@/lib/generated/prisma/client";
import { PLATFORM_ADMIN_SCHOOL_CODE } from "@/consts/schools";
import { ProvisioningError } from "./provisioning";

type AccountIdentity = { schoolCode: string; accountId: string };

export const removeSchoolAccount = async (
  database: PrismaClient,
  input: AccountIdentity,
  removeIdentity: (subject: string) => Promise<void>,
) => {
  if (input.schoolCode === PLATFORM_ADMIN_SCHOOL_CODE)
    throw new ProvisioningError(404);
  const where: Prisma.UserWhereInput = {
    id: input.accountId,
    schoolCode: input.schoolCode,
    role: { in: ["teacher", "student"] },
  };
  const account = await database.user.findFirst({
    where,
    select: { keycloakUserId: true },
  });
  if (!account) throw new ProvisioningError(404);

  // Revoke identity first: a database failure leaves an inaccessible account that can be retried.
  await removeIdentity(account.keycloakUserId);
  await database.$transaction(async (transaction) => {
    // Lock the account while removing its restricted learning relations.
    await transaction.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${input.accountId} FOR UPDATE`;
    const sessions = { session: { userId: input.accountId } };
    await transaction.conversationMessage.deleteMany({ where: sessions });
    await transaction.codeVersion.deleteMany({ where: sessions });
    await transaction.userStory.deleteMany({ where: sessions });
    await transaction.session.deleteMany({
      where: { userId: input.accountId },
    });
    await transaction.productTipProgress.deleteMany({
      where: { userId: input.accountId },
    });
    await transaction.user.deleteMany({ where });
  });
  return { success: true };
};
