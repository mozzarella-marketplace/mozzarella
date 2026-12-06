"use client";

import { useEffect, useRef, useState, type FC, type ReactNode } from "react";
import { ArrowLeft, CircleCheck, Quote } from "lucide-react";
import Link from "next/link";
import { CustomerAvatar } from "@/components/customer-avatar";
import {
  CustomerConversation,
  type CustomerConversationProps,
} from "@/components/customer-conversation";
import { getMessages } from "@/lib/i18n/messages";
import type { CustomerSummary } from "@/types/customer";

export const CustomerWorkspace: FC<{
  customer: Pick<
    CustomerSummary,
    "id" | "name" | "role" | "businessName" | "city" | "avatar" | "summary"
  >;
  initialCompleted: boolean;
  initialMessages: CustomerConversationProps["initialMessages"];
  initialVersions: CustomerConversationProps["initialVersions"];
  children: ReactNode;
}> = ({
  customer,
  initialCompleted,
  initialMessages,
  initialVersions,
  children,
}) => {
  const { townSquare, conversation } = getMessages();
  const [completionReward, setCompletionReward] = useState<number | null>(null);
  const completionStatusRef = useRef<HTMLParagraphElement>(null);
  const isCompleted = initialCompleted || completionReward !== null;
  const customerFirstName = customer.name.trim().split(/\s+/)[0];

  useEffect(() => {
    if (completionReward !== null) {
      completionStatusRef.current?.focus();
    }
  }, [completionReward]);

  return (
    <section className="mx-auto flex w-full max-w-content flex-1 flex-col gap-content px-page-inline py-section">
      <article
        className={`flex flex-col gap-control rounded-panel border p-content shadow-panel md:flex-row md:items-center ${
          isCompleted
            ? "border-success/50 bg-success-soft"
            : "border-border bg-background"
        }`}
      >
        <div className="flex min-w-0 items-center gap-control md:flex-1">
          <CustomerAvatar avatar={customer.avatar} isCompleted={isCompleted} />
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-heading font-extrabold">{customer.name}</h1>
            <p className="text-label text-muted">
              {townSquare.customerByline(
                customer.role,
                customer.businessName,
                customer.city,
              )}
            </p>
          </div>
        </div>
        {isCompleted ? (
          <div className="flex flex-wrap items-center justify-between gap-control rounded-panel bg-background/70 px-content py-control md:w-1/2">
            <div className="flex min-w-0 items-center gap-control">
              <CircleCheck
                aria-hidden="true"
                className="size-5 shrink-0 text-success-foreground"
              />
              <p
                ref={completionStatusRef}
                role="status"
                tabIndex={-1}
                className="text-label font-bold text-success-foreground"
              >
                {completionReward === null
                  ? conversation.completedPreviously(customerFirstName)
                  : conversation.completed(customerFirstName, completionReward)}
              </p>
            </div>
            <Link
              href="/town-square"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-control bg-primary px-content py-1 text-label font-bold text-primary-foreground transition-colors duration-standard hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
            >
              {conversation.findNextCustomer}
              <ArrowLeft aria-hidden className="size-4 ltr:rotate-180" />
            </Link>
          </div>
        ) : (
          <blockquote className="relative flex items-center rounded-panel border border-primary/20 bg-background-subtle px-content py-control md:w-1/2">
            <Quote
              aria-hidden
              className="absolute -top-2 -start-2 size-5 text-primary"
            />
            <p className="grow text-center">{customer.summary}</p>
            <Quote
              aria-hidden
              className="absolute -bottom-2 -end-2 size-5 rotate-180 text-primary"
            />
          </blockquote>
        )}
      </article>
      <div className="grid items-start gap-content lg:flex-1 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)_auto] lg:items-stretch">
        <CustomerConversation
          customerId={customer.id}
          customerName={customerFirstName}
          isCompleted={isCompleted}
          onComplete={setCompletionReward}
          completionStatusRef={completionStatusRef}
          initialMessages={initialMessages}
          initialVersions={initialVersions}
        />
        <div className="grid min-w-0 gap-content lg:col-start-2 lg:row-start-1 lg:grid-rows-[auto_1fr]">
          {children}
        </div>
      </div>
    </section>
  );
};
