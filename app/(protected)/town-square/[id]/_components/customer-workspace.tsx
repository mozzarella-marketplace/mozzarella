"use client";

import { useEffect, useRef, useState, type FC, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, CircleCheck, Quote } from "lucide-react";
import Link from "next/link";
import { CustomerAvatar } from "@/components/avatar/customer-avatar";
import { routes } from "@/consts/routes";
import {
  CustomerConversation,
  type CustomerConversationProps,
} from "./customer-conversation";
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
  const { townSquare, conversation, navigation } = getMessages();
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
    <section className="mx-auto flex w-full max-w-content flex-1 flex-col gap-content px-page-inline pt-2 pb-section">
      <div className="flex shrink-0 flex-col gap-1">
        <nav aria-label={navigation.breadcrumbs}>
          <ol className="flex min-h-10 min-w-0 flex-wrap items-center gap-2 text-label">
            <li>
              <Link
                href={routes.townSquare}
                className="inline-flex min-h-10 items-center rounded-control px-2 py-1 font-medium text-muted transition-colors duration-standard hover:bg-neutral-soft hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                {navigation.townSquare}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronLeft className="size-4 text-muted ltr:rotate-180" />
            </li>
            <li className="min-w-0">
              <span aria-current="page" className="font-medium text-foreground">
                {customer.name}
              </span>
            </li>
          </ol>
        </nav>
        <article
          className={`flex flex-col gap-control rounded-panel border p-content shadow-panel md:flex-row md:items-center ${
            isCompleted
              ? "border-success/50 bg-success-soft"
              : "border-border bg-background"
          }`}
        >
          <div className="flex min-w-0 items-center gap-control md:w-1/3 md:shrink-0 xl:w-3/10">
            <CustomerAvatar
              avatar={customer.avatar}
              isCompleted={isCompleted}
            />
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
            <div className="flex flex-wrap items-center justify-between gap-control rounded-panel bg-background/70 px-content py-control md:flex-1">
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
                    : conversation.completed(
                        customerFirstName,
                        completionReward,
                      )}
                </p>
              </div>
              <Link
                href={routes.townSquare}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-control bg-primary px-content py-1 text-label font-bold text-primary-foreground transition-colors duration-standard hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                {conversation.findNextCustomer}
                <ArrowLeft aria-hidden className="size-4 ltr:rotate-180" />
              </Link>
            </div>
          ) : (
            <blockquote className="flex items-start gap-control rounded-panel bg-background-subtle px-content py-control md:flex-1">
              <Quote aria-hidden className="mt-1 size-4 shrink-0 text-muted" />
              <p className="min-w-0 grow text-start">{customer.summary}</p>
            </blockquote>
          )}
        </article>
      </div>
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
