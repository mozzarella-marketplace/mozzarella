import type { FC } from "react";
import { notFound, redirect } from "next/navigation";
import { Quote } from "lucide-react";
import { z } from "zod";
import { CustomerAvatar } from "@/components/customer-avatar";
import { CustomerConversation } from "@/components/customer-conversation";
import { ProductTipCard } from "@/components/product-tip-card";
import { UserStoryWorkspace } from "@/components/user-story-workspace";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { getActiveCustomer } from "@/lib/marketplace/customers";
import { getMessages } from "@/lib/i18n/messages";
import { getSessionWorkspace } from "@/lib/session/session";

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
  const { userStory, conversation, codeVersions, completion } =
    await getSessionWorkspace(user.id, customer.id);

  return (
    <section className="mx-auto flex w-full max-w-content flex-1 flex-col gap-content px-page-inline py-section">
      <article className="flex flex-col gap-control rounded-panel border border-border bg-background p-content shadow-panel md:flex-row md:items-center">
        <div className="flex min-w-0 items-center gap-control md:flex-1">
          <CustomerAvatar avatar={customer.avatar} />
          <div className="flex min-w-0 flex-col gap-1">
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
        <blockquote className="relative flex items-center rounded-panel border border-primary/20 bg-secondary px-content py-control md:w-1/2">
          <Quote
            aria-hidden
            className="absolute -top-2 -start-2 size-5 text-primary"
          />
          <p className="grow">{customer.summary}</p>
        </blockquote>
      </article>
      <div className="grid items-start gap-content lg:flex-1 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)_auto] lg:items-stretch">
        <CustomerConversation
          key={`conversation:${customer.id}`}
          customerId={customer.id}
          customerName={customerFirstName}
          initialCompleted={completion}
          initialMessages={conversation.map((message) => ({
            ...message,
            createdAt: message.createdAt.toISOString(),
          }))}
          initialVersions={codeVersions.map((version) => ({
            ...version,
            createdAt: version.createdAt.toISOString(),
          }))}
        />
        <div className="grid min-w-0 gap-content lg:col-start-2 lg:row-start-1 lg:grid-rows-[auto_1fr]">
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
