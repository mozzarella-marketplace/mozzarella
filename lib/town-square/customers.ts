import "server-only";
import { prisma } from "@/prisma/prisma";
import { redirect } from "next/navigation";
import { getPageUser, type CurrentUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { canViewCurriculum } from "@/lib/auth/user-roles";
import { logger } from "@/lib/logging/logger";
import { SessionStatus } from "@/lib/generated/prisma/enums";
import { routes } from "@/consts/routes";
import type {
  CustomerSummary,
  TeacherCurriculum,
  TownSquareCustomer,
} from "@/types/customer";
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
  const user = await getPageUser(returnTo);
  if (!user) {
    redirect(getLoginUrl(returnTo));
  }
  return user;
};

export const getTownSquareData = async (
  user: CurrentUser,
): Promise<{
  customers: TownSquareCustomer[];
  avatarConfiguration: AvatarConfiguration;
  curriculum?: TeacherCurriculum;
}> => {
  try {
    const customers = await prisma.customer.findMany({
      where: { isActive: true },
      select: {
        ...customerSummarySelection,
        sessions: {
          where: { userId: user.id },
          select: {
            status: true,
            createdAt: true,
            userStory: { select: { updatedAt: true } },
            messages: {
              select: { createdAt: true },
              orderBy: { createdAt: "desc" },
              take: 1,
            },
            versions: {
              select: { createdAt: true },
              orderBy: { createdAt: "desc" },
              take: 1,
            },
          },
          take: 1,
        },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });

    let curriculum: TeacherCurriculum | undefined;
    if (canViewCurriculum(user)) {
      const [skills, classifications] = await Promise.all([
        prisma.curriculumSkill.findMany({
          select: {
            id: true,
            label: true,
            topicId: true,
            position: true,
            topic: { select: { label: true } },
          },
          orderBy: [{ position: "asc" }, { id: "asc" }],
        }),
        prisma.customer.findMany({
          where: { isActive: true },
          select: {
            id: true,
            curriculumReviewed: true,
            skills: { select: { skillId: true } },
          },
        }),
      ]);
      curriculum = {
        skills: skills.map(({ topic, ...skill }) => ({
          ...skill,
          topicLabel: topic.label,
        })),
        customers: Object.fromEntries(
          classifications.map(({ id, curriculumReviewed, skills }) => [
            id,
            {
              reviewed: curriculumReviewed,
              skillIds: skills.map(({ skillId }) => skillId),
            },
          ]),
        ),
      };
    }

    return {
      avatarConfiguration: user.avatarConfiguration,
      curriculum,
      customers: customers.map(({ sessions, ...customer }) => {
        const session = sessions[0];
        const isCompleted = session?.status === SessionStatus.success;
        const activityTimes = [
          session?.userStory?.updatedAt,
          session?.messages[0]?.createdAt,
          session?.versions[0]?.createdAt,
        ].filter((date): date is Date => date !== undefined);
        const lastActivityAt =
          activityTimes.length > 0
            ? Math.max(...activityTimes.map((date) => date.getTime()))
            : null;

        return {
          ...toCustomerSummary(customer),
          isCompleted,
          isStarted: !isCompleted && lastActivityAt !== null,
          lastActivityAt,
          completedAt: isCompleted
            ? (session.versions[0]?.createdAt ?? session.createdAt).getTime()
            : null,
        };
      }),
    };
  } catch (error) {
    logger.error("Town square customer query failed");
    throw error;
  }
};

export const getActiveCustomer = async (
  customerId: string,
  source?: "home-office",
): Promise<CustomerSummary | null> => {
  await requireCustomerPageUser(routes.customer(customerId, source));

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
