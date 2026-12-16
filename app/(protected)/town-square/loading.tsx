import React, { type FC } from "react";
import { LoadingState, SkeletonBlock } from "@/components/loading-skeleton";
import { CustomerCardsSkeleton } from "./_components/town-square-skeleton";

const TownSquareLoading: FC = () => (
  <LoadingState className="mx-auto flex w-full max-w-content flex-col gap-section px-page-inline py-section">
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-content rounded-panel border border-border bg-background bg-linear-to-br from-primary/15 from-[-10%] via-background to-primary/15 to-[110%] p-content shadow-panel content:flex content:gap-section content:px-section rtl:bg-linear-to-bl">
      <div className="w-24 shrink-0 content:w-40">
        <SkeletonBlock className="aspect-4/5 w-full rounded-panel" />
      </div>
      <div className="contents min-w-0 flex-1 content:flex content:flex-col content:gap-control">
        <div className="contents content:flex content:flex-wrap content:items-end content:justify-between content:gap-control">
          <div className="flex min-w-0 flex-1 basis-64 flex-col gap-2">
            <SkeletonBlock className="h-5 w-32" />
            <SkeletonBlock className="h-9 w-3/4 max-w-md" />
          </div>
          <SkeletonBlock className="col-span-2 h-11 w-full content:w-72 content:shrink-0" />
        </div>
        <div className="col-span-2 -m-1 flex gap-2 overflow-hidden p-1 content:flex-wrap">
          {Array.from({ length: 19 }, (_, index) => (
            <SkeletonBlock
              key={index}
              className="h-7 w-20 shrink-0 rounded-pill"
            />
          ))}
        </div>
      </div>
    </div>
    <CustomerCardsSkeleton />
  </LoadingState>
);

export default TownSquareLoading;
