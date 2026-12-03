import type { FC } from "react";
import { ArrowRight, Leaf, Quote } from "lucide-react";
import Link from "next/link";
import { CustomerAvatar } from "@/components/customer-avatar";
import { getMessages } from "@/lib/i18n/messages";
import type { CustomerSummary } from "@/types/customer";

export const CustomerCard: FC<{ customer: CustomerSummary }> = ({
  customer,
}) => {
  const { marketplace } = getMessages();
  return (
    <article className="flex w-full">
      <Link
        href={`/marketplace/${customer.id}`}
        aria-label={marketplace.talkAction(customer.name)}
        className="flex w-full flex-col gap-content rounded-panel border border-border bg-background p-content shadow-panel transition-colors duration-standard ease-standard hover:border-primary hover:bg-background-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
      >
        <div className="flex items-center justify-between gap-control">
          <div className="flex min-w-0 flex-1 items-center gap-control">
            <CustomerAvatar avatar={customer.avatar} />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="text-title font-bold">{customer.name}</h2>
              <p className="text-label font-medium text-foreground">
                {marketplace.customerByline(
                  customer.role,
                  customer.businessName,
                  customer.city,
                )}
              </p>
            </div>
          </div>
          <p className="inline-flex shrink-0 items-center gap-2 text-body font-bold text-success-foreground">
            <span className="flex size-8 items-center justify-center rounded-control bg-success-soft">
              <Leaf aria-hidden="true" className="size-4 fill-current" />
            </span>
            <bdi>{customer.rewardCoins}</bdi>
          </p>
        </div>
        <blockquote className="relative flex grow items-center rounded-panel border border-primary/20 bg-background-subtle px-content py-control">
          <Quote
            aria-hidden
            className="absolute -top-2 -start-2 size-5 text-primary"
          />
          <p className="grow">{customer.summary}</p>
        </blockquote>
        <div className="flex items-center justify-between gap-control">
          <p className="inline-flex min-w-0 items-center gap-1 text-caption font-semibold">
            <span aria-hidden="true" className="text-primary">
              {"{"}
            </span>
            <bdi>{customer.topic}</bdi>
            <span aria-hidden="true" className="text-primary">
              {"}"}
            </span>
          </p>
          <ArrowRight
            aria-hidden="true"
            className="size-4 shrink-0 text-primary rtl:-scale-x-100"
          />
        </div>
      </Link>
    </article>
  );
};
