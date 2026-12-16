import type { FC } from "react";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { CustomerWorkspace } from "./_components/customer-workspace";
import { ProductTipCard } from "./_components/product-tip-card";
import { UserStoryWorkspace } from "./_components/user-story-workspace";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { getActiveCustomer } from "@/lib/town-square/customers";
import { getCustomerSource } from "@/lib/town-square/customer-source";
import { getSessionWorkspace } from "@/lib/session/session";
import { routes } from "@/consts/routes";

const CustomerPage: FC<{
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}> = async ({ params, searchParams }) => {
  const { id } = await params;
  const source = getCustomerSource((await searchParams).from);
  const parsedCustomerId = z.uuid().safeParse(id);

  if (!parsedCustomerId.success) {
    notFound();
  }

  const returnTo = routes.customer(parsedCustomerId.data, source);
  const user = await getPageUser(returnTo);

  if (!user) {
    redirect(getLoginUrl(returnTo));
  }

  const customer = await getActiveCustomer(parsedCustomerId.data, source);

  if (!customer) {
    notFound();
  }

  const customerFirstName = customer.name.trim().split(/\s+/)[0];
  const { userStory, conversation, codeVersions, completion } =
    await getSessionWorkspace(user.id, customer.id);

  return (
    <CustomerWorkspace
      key={customer.id}
      fromHomeOffice={source === "home-office"}
      customer={{
        id: customer.id,
        name: customer.name,
        role: customer.role,
        businessName: customer.businessName,
        city: customer.city,
        avatar: customer.avatar,
        summary: customer.summary,
      }}
      initialCompleted={completion}
      initialMessages={conversation.map((message) => ({
        ...message,
        createdAt: message.createdAt.toISOString(),
      }))}
      initialVersions={codeVersions.map((version) => ({
        ...version,
        createdAt: version.createdAt.toISOString(),
      }))}
    >
      <ProductTipCard key={`product-tip:${customer.id}`} />
      <UserStoryWorkspace
        key={`user-story:${customer.id}`}
        customerId={customer.id}
        customerName={customerFirstName}
        savedContent={userStory?.content ?? null}
      />
    </CustomerWorkspace>
  );
};

export default CustomerPage;
