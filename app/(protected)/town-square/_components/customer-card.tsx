import React, { type FC } from "react";
import {
  ArrowRight,
  BookOpen,
  CircleCheck,
  Leaf,
  Pencil,
  Quote,
} from "lucide-react";
import Link from "next/link";
import { CustomerAvatar } from "@/components/avatar/customer-avatar";
import { routes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";
import type { TownSquareCustomer } from "@/types/customer";

const goldRewardThreshold = 512;

export const CustomerCard: FC<{
  customer: TownSquareCustomer;
  curriculum?: { reviewed: boolean; skills: string[] };
  headingLevel?: "h2" | "h3";
  startedLabel?: string;
  fromHomeOffice?: boolean;
}> = ({
  customer,
  curriculum,
  headingLevel: Heading = "h2",
  startedLabel,
  fromHomeOffice = false,
}) => {
  const { townSquare } = getMessages();
  const isGoldReward = customer.rewardCoins >= goldRewardThreshold;
  const completedTextColor = isGoldReward
    ? "text-reward-foreground"
    : "text-success-foreground";
  return (
    <article className="flex w-full">
      <Link
        href={routes.customer(
          customer.id,
          fromHomeOffice ? "home-office" : undefined,
        )}
        aria-label={
          customer.isCompleted
            ? townSquare.reviewAction(customer.name)
            : customer.isStarted
              ? townSquare.continueAction(customer.name)
              : townSquare.talkAction(customer.name)
        }
        className={`flex w-full flex-col gap-content rounded-panel border p-content shadow-panel transition-colors duration-standard ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none ${
          customer.isCompleted
            ? isGoldReward
              ? "border-accent bg-accent-soft hover:border-reward-foreground hover:bg-accent-soft/70"
              : "border-success/50 bg-success-soft hover:border-success hover:bg-success-soft/70"
            : customer.isStarted
              ? "border-primary bg-secondary hover:bg-secondary/70"
              : "border-border bg-background hover:border-primary hover:bg-background-subtle"
        }`}
      >
        <div className="flex items-center justify-between gap-control">
          <div className="flex min-w-0 flex-1 items-center gap-control">
            <CustomerAvatar avatar={customer.avatar} />
            <div className="flex min-w-0 flex-col gap-1">
              <Heading className="text-title font-bold">
                {customer.name}
              </Heading>
              <p className="text-label font-medium text-foreground">
                {townSquare.customerByline(
                  customer.role,
                  customer.businessName,
                  customer.city,
                )}
              </p>
            </div>
          </div>
          {customer.isCompleted ? (
            <p
              className={`inline-flex shrink-0 items-center gap-1 rounded-pill bg-background px-3 py-1 text-label font-bold ${completedTextColor}`}
            >
              <CircleCheck aria-hidden className="size-4" />
              {townSquare.completed}
            </p>
          ) : (
            <span
              className={`inline-flex shrink-0 items-center gap-0.5 rounded-tile border px-2.5 py-1 text-label font-bold content:gap-1 content:px-3 ${
                isGoldReward
                  ? "border-accent/50 bg-accent-soft text-reward-foreground"
                  : "border-success/50 bg-success-soft text-success-foreground"
              }`}
            >
              <Leaf aria-hidden="true" className="size-4 fill-current" />
              <bdi>{customer.rewardCoins}</bdi>
            </span>
          )}
        </div>
        <blockquote className="relative flex grow items-center rounded-panel border border-primary/20 bg-background-subtle px-content py-control">
          <Quote
            aria-hidden
            className="absolute -top-2 -start-2 size-5 text-primary"
          />
          <p className="grow">{customer.summary}</p>
        </blockquote>
        <div className="flex items-center justify-between gap-control">
          <p className="min-w-0 text-caption font-semibold">
            <span aria-hidden="true" className="me-1 text-primary">
              {"{\u2060"}
            </span>
            <bdi>
              {curriculum
                ? curriculum.reviewed
                  ? curriculum.skills.join(", ")
                  : townSquare.curriculumUnreviewed
                : customer.topic}
            </bdi>
            <span aria-hidden="true" className="ms-1 text-primary">
              {"\u2060}"}
            </span>
          </p>
          {customer.isCompleted ? (
            <span
              className={`inline-flex items-center gap-1 text-label font-bold ${completedTextColor}`}
            >
              <BookOpen aria-hidden className="size-4" />
              {townSquare.review}
              <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
            </span>
          ) : customer.isStarted ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-label font-bold text-secondary-foreground">
              <Pencil aria-hidden className="size-4" />
              {startedLabel ?? townSquare.started}
              <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
            </span>
          ) : (
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 text-primary rtl:-scale-x-100"
            />
          )}
        </div>
      </Link>
    </article>
  );
};
