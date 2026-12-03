import type { FC } from "react";
import { notFound, redirect } from "next/navigation";
import { Quote } from "lucide-react";
import { z } from "zod";
import { CustomerAvatar } from "@/components/customer-avatar";
import { CustomerConversation } from "@/components/customer-conversation";
import { CustomerTags } from "@/components/customer-tags";
import { ProductTipCard } from "@/components/product-tip-card";
import { UserStoryWorkspace } from "@/components/user-story-workspace";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { getActiveCustomer } from "@/lib/marketplace/customers";
import { prisma } from "@/prisma/prisma";
import { getMessages } from "@/lib/i18n/messages";
import { logger } from "@/lib/logging/logger";

const CustomerPage: FC<{
  params: Promise<{ id: string }>;
}> = async ({ params }) => {
  const { id } = await params;
  const parsedCustomerId = z.uuid().safeParse(id);

  if (!parsedCustomerId.success) {
    notFound();
  }

  const returnTo = `/marketplace/${parsedCustomerId.data}`;
  const user = await getPageUser(returnTo);

  if (!user) {
    redirect(getLoginUrl(returnTo));
  }

  const customer = await getActiveCustomer(parsedCustomerId.data);

  if (!customer) {
    notFound();
  }

  const { marketplace } = getMessages();
  const customerFirstName = customer.name.trim().split(/\s+/)[0];
  const sessionId = `${user.id}:${customer.id}`;
  let userStory;
  let conversation;

  try {
    [userStory, conversation] = await Promise.all([
      prisma.userStory.findUnique({
        where: { sessionId },
        select: { content: true },
      }),
      prisma.conversationMessage.findMany({
        where: { sessionId },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true, role: true, content: true },
      }),
    ]);
  } catch (error) {
    logger.error("Customer workspace query failed");
    throw error;
  }

  return (
    <section className="mx-auto flex w-full max-w-content flex-1 flex-col gap-content px-page-inline py-section">
      <article className="flex flex-col gap-content rounded-panel border border-border bg-background p-content shadow-panel content:p-section md:flex-row md:items-center">
        <div className="flex min-w-0 flex-col gap-content md:flex-1">
          <div className="flex items-start gap-control">
            <CustomerAvatar avatar={customer.avatar} />
            <div className="flex flex-col gap-1">
              <h1 className="text-heading font-extrabold">{customer.name}</h1>
              <p className="text-label text-muted">
                {marketplace.customerByline(
                  customer.role,
                  customer.businessName,
                  customer.city,
                )}
              </p>
            </div>
          </div>
          <CustomerTags customer={customer} />
        </div>
        <blockquote className="flex items-start gap-control rounded-panel border border-primary/20 bg-secondary px-content py-control md:w-1/2">
          <Quote aria-hidden className="size-5 shrink-0 text-primary" />
          <p>{customer.summary}</p>
        </blockquote>
      </article>
      <div className="grid items-start gap-content lg:flex-1 lg:grid-cols-2 lg:items-stretch">
        <CustomerConversation
          key={`conversation:${customer.id}`}
          customerId={customer.id}
          customerName={customerFirstName}
          initialMessages={conversation}
        />
        <div className="grid min-w-0 gap-content lg:grid-rows-[auto_1fr]">
          <ProductTipCard key={`product-tip:${customer.id}`} />
          <UserStoryWorkspace
            key={`user-story:${customer.id}`}
            customerId={customer.id}
            customerName={customerFirstName}
            savedContent={userStory?.content ?? null}
          />
        </div>
      </div>
    </section>
  );
};

export default CustomerPage;
