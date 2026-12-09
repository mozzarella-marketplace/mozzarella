import "server-only";
import { prisma } from "@/prisma/prisma";
import { redirect } from "next/navigation";
import { getStudentPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { logger } from "@/lib/logging/logger";
import { SessionStatus } from "@/lib/generated/prisma/enums";
import type { CustomerSummary, TownSquareCustomer } from "@/types/customer";
import type { AvatarConfiguration } from "@/types/avatar";

const customerSummarySelection = {
  id: true,
  name: true,
  role: true,
  businessName: true,
  city: true,
  avatar: true,
  domain: true,
  rewardCoins: true,
  topic: true,
  summary: true,
  tags: {
    select: { tag: { select: { slug: true, label: true } } },
    orderBy: { tag: { label: "asc" } },
  },
} as const satisfies Record<keyof CustomerSummary, unknown>;

type CustomerRecord = Omit<CustomerSummary, "tags"> & {
  tags: { tag: CustomerSummary["tags"][number] }[];
};

const toCustomerSummary = ({
  tags,
  ...customer
}: CustomerRecord): CustomerSummary => ({
  ...customer,
  tags: tags.map(({ tag }) => tag),
});

const requireCustomerPageUser = async (returnTo: string) => {
  const user = await getStudentPageUser(returnTo);
  if (!user) {
    redirect(getLoginUrl(returnTo));
  }
  return user;
};

export const getTownSquareData = async (): Promise<{
  customers: TownSquareCustomer[];
  avatarConfiguration: AvatarConfiguration;
}> => {
  const user = await requireCustomerPageUser("/town-square");

  try {
    const customers = await prisma.customer.findMany({
      where: { isActive: true },
      select: {
        ...customerSummarySelection,
        sessions: {
          where: { userId: user.id, status: SessionStatus.success },
          select: { id: true },
          take: 1,
        },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });

    return {
      avatarConfiguration: user.avatarConfiguration,
      customers: customers.map(({ sessions, ...customer }) => ({
        ...toCustomerSummary(customer),
        isCompleted: sessions.length > 0,
      })),
    };
  } catch (error) {
    logger.error("Town square customer query failed");
    throw error;
  }
};

export const getActiveCustomer = async (
  customerId: string,
): Promise<CustomerSummary | null> => {
  await requireCustomerPageUser(`/town-square/${customerId}`);

  try {
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, isActive: true },
      select: customerSummarySelection,
    });

    return customer && toCustomerSummary(customer);
  } catch (error) {
    logger.error("Town square customer detail query failed");
    throw error;
  }
};
