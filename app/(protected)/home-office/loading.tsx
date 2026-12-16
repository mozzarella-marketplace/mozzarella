import React, { type FC } from "react";
import { House } from "lucide-react";
import { LoadingState, SkeletonBlock } from "@/components/loading-skeleton";
import { getMessages } from "@/lib/i18n/messages";
import { CustomerCardsSkeleton } from "../town-square/_components/town-square-skeleton";

const HomeOfficeLoading: FC = () => {
  const { homeOffice } = getMessages();
  return (
    <LoadingState className="mx-auto flex w-full max-w-content flex-col gap-section px-page-inline py-section">
      <header className="flex shrink-0 flex-col gap-content rounded-panel border border-border bg-background bg-linear-to-br from-primary/15 from-[-10%] via-background to-primary/15 to-[110%] p-content shadow-panel content:flex-row content:items-center content:justify-between content:gap-section content:px-section rtl:bg-linear-to-bl">
        <div className="flex min-w-0 items-start gap-control">
          <span className="flex size-18 shrink-0 items-center justify-center rounded-tile bg-secondary text-secondary-foreground shadow-panel">
            <House className="size-9" />
          </span>
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-page-heading font-extrabold">
              {homeOffice.title}
            </h1>
            <p className="max-w-prose text-muted">{homeOffice.description}</p>
          </div>
        </div>
        <div className="flex gap-control">
          <SkeletonBlock className="h-10 w-28" />
          <SkeletonBlock className="h-10 w-28 bg-success-soft" />
        </div>
      </header>
      <div className="flex flex-col gap-content">
        <SkeletonBlock className="h-8 w-40" />
        <CustomerCardsSkeleton />
        <SkeletonBlock className="h-8 w-40" />
      </div>
    </LoadingState>
  );
};

export default HomeOfficeLoading;
