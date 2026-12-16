import React, { type FC } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CircleCheck,
  CircleDashed,
  CodeXml,
  House,
  MessageCircle,
  UserRoundPlus,
} from "lucide-react";
import { StudentAvatar } from "@/components/avatar/student-avatar";
import { routes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";
import { sortCustomersByProgress } from "@/lib/town-square/customer-filters";
import type { AvatarConfiguration } from "@/types/avatar";
import type { TownSquareCustomer } from "@/types/customer";
import { CustomerCard } from "../../town-square/_components/customer-card";
import { townSquareGridClassName } from "../../town-square/_components/town-square-grid";

export const HomeOffice: FC<{
  customers: TownSquareCustomer[];
  avatarConfiguration: AvatarConfiguration;
}> = ({ customers, avatarConfiguration }) => {
  const { homeOffice } = getMessages();
  const ordered = sortCustomersByProgress(customers);
  const inProgress = ordered.filter(
    (customer) => customer.isStarted && !customer.isCompleted,
  );
  const completed = ordered.filter((customer) => customer.isCompleted);

  return (
    <div className="mx-auto flex w-full max-w-content flex-col gap-section px-page-inline py-section">
      <header className="flex shrink-0 flex-col gap-content rounded-panel border border-border bg-background bg-linear-to-br from-primary/15 from-[-10%] via-background to-primary/15 to-[110%] p-content shadow-panel content:flex-row content:items-center content:justify-between content:gap-section content:px-section rtl:bg-linear-to-bl">
        <div className="flex min-w-0 items-start gap-control">
          <span
            aria-hidden="true"
            className="relative flex size-18 shrink-0 items-center justify-center rounded-tile bg-secondary text-secondary-foreground shadow-panel"
          >
            <House className="size-9" />
          </span>
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-page-heading font-extrabold">
              {homeOffice.title}
            </h1>
            <p className="max-w-prose text-muted">{homeOffice.description}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-control self-start content:self-center">
          <span className="inline-flex items-center gap-2 rounded-control bg-secondary px-content py-control text-label font-medium text-secondary-foreground">
            <CircleDashed aria-hidden="true" className="size-4" />
            <bdi>{homeOffice.inProgressCount(inProgress.length)}</bdi>
          </span>
          <span className="inline-flex items-center gap-2 rounded-control bg-success-soft px-content py-control text-label font-medium text-success-foreground">
            <CircleCheck aria-hidden="true" className="size-4" />
            <bdi>{homeOffice.completedCount(completed.length)}</bdi>
          </span>
        </div>
      </header>
      {inProgress.length === 0 && completed.length === 0 ? (
        <div className="flex flex-col items-center gap-control rounded-panel border border-border bg-background bg-linear-to-br from-primary/10 via-background to-accent/10 px-content py-section text-center shadow-panel motion-safe:animate-[office-reveal_600ms_ease-out]">
          <div
            aria-hidden="true"
            className="relative flex size-48 items-center justify-center"
          >
            <span className="absolute size-40 rounded-pill bg-secondary/60" />
            <span className="absolute size-48 rounded-pill border border-dashed border-primary/20 motion-safe:animate-[office-orbit_2s_ease-out]" />
            <span className="absolute start-2 top-4 flex size-10 items-center justify-center rounded-pill bg-secondary text-secondary-foreground shadow-panel motion-safe:animate-[office-reveal_900ms_ease-out]">
              <MessageCircle className="size-5" />
            </span>
            <StudentAvatar
              configuration={avatarConfiguration}
              size={112}
              className="relative motion-safe:animate-[office-welcome_1s_ease-in-out_2]"
            />
            <span className="absolute end-2 bottom-4 flex size-10 items-center justify-center rounded-pill bg-accent-soft text-accent-foreground shadow-panel motion-safe:animate-[office-reveal_1s_ease-out]">
              <CodeXml className="size-5" />
            </span>
          </div>
          <h2 className="text-heading font-bold">{homeOffice.emptyTitle}</h2>
          <p className="max-w-prose text-muted">
            {homeOffice.emptyDescription}
          </p>
          <Link
            href={routes.townSquare}
            className="mt-control inline-flex min-h-10 items-center justify-center gap-2 rounded-control bg-primary px-content py-control text-label font-medium text-primary-foreground transition-colors duration-standard ease-standard hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
          >
            {homeOffice.findCustomers}
            <ArrowLeft aria-hidden="true" className="size-4 ltr:rotate-180" />
          </Link>
        </div>
      ) : (
        <>
          <section
            aria-labelledby="office-in-progress"
            className="flex flex-col gap-content"
          >
            <div className="flex flex-wrap items-center gap-control">
              <h2
                id="office-in-progress"
                className="flex items-center gap-2 text-heading font-bold"
              >
                {homeOffice.inProgress}
                <span
                  aria-label={homeOffice.inProgressCount(inProgress.length)}
                  className="inline-flex min-w-7 items-center justify-center rounded-pill bg-secondary px-2 py-1 text-label text-secondary-foreground"
                >
                  <bdi>{inProgress.length}</bdi>
                </span>
              </h2>
              {inProgress.length === 0 && (
                <Link
                  href={routes.townSquare}
                  className="ms-auto inline-flex min-h-10 items-center justify-center gap-2 rounded-control bg-primary px-content py-control text-label font-medium text-primary-foreground transition-colors duration-standard ease-standard hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                >
                  <UserRoundPlus aria-hidden="true" className="size-4" />
                  {homeOffice.findNewCustomer}
                </Link>
              )}
            </div>
            {inProgress.length === 0 ? (
              <p className="text-muted">{homeOffice.noProgress}</p>
            ) : (
              <ul className={townSquareGridClassName}>
                {inProgress.map((customer) => (
                  <li key={customer.id} className="flex">
                    <CustomerCard
                      customer={customer}
                      headingLevel="h3"
                      startedLabel={homeOffice.continue}
                      fromHomeOffice
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section
            aria-labelledby="office-completed"
            className="flex flex-col gap-content"
          >
            <h2
              id="office-completed"
              className="flex items-center gap-2 text-heading font-bold"
            >
              {homeOffice.completed}
              <span
                aria-label={homeOffice.completedCount(completed.length)}
                className="inline-flex min-w-7 items-center justify-center rounded-pill bg-success-soft px-2 py-1 text-label text-success-foreground"
              >
                <bdi>{completed.length}</bdi>
              </span>
            </h2>
            {completed.length === 0 ? (
              <p className="text-muted">{homeOffice.noCompleted}</p>
            ) : (
              <ul className={townSquareGridClassName}>
                {completed.map((customer) => (
                  <li key={customer.id} className="flex">
                    <CustomerCard
                      customer={customer}
                      headingLevel="h3"
                      fromHomeOffice
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
};
