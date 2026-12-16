import React, { type FC } from "react";
import { LoadingState, SkeletonBlock } from "@/components/loading-skeleton";

const CustomerLoading: FC = () => (
  <LoadingState className="mx-auto flex w-full max-w-content flex-1 flex-col gap-content px-page-inline pt-2 pb-section">
    <div className="flex flex-col gap-1">
      <SkeletonBlock className="h-10 w-48" />
      <div className="flex flex-col gap-control rounded-panel border border-border bg-background p-content shadow-panel md:flex-row md:items-center">
        <div className="flex items-center gap-control md:w-1/3 md:shrink-0 xl:w-3/10">
          <SkeletonBlock className="size-14 shrink-0 rounded-tile" />
          <div className="flex w-full flex-col gap-2">
            <SkeletonBlock className="h-7 w-2/3" />
            <SkeletonBlock className="h-4 w-full" />
          </div>
        </div>
        <SkeletonBlock className="h-16 flex-1 bg-background-subtle" />
      </div>
    </div>
    <div className="grid items-start gap-content lg:flex-1 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)_auto] lg:items-stretch">
      <div className="flex min-h-96 w-full min-w-0 max-w-2xl flex-col gap-content rounded-panel border border-border bg-background p-content shadow-panel lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:h-full">
        <SkeletonBlock className="h-7 w-40" />
        <SkeletonBlock className="h-20 w-4/5" />
        <SkeletonBlock className="ms-auto h-16 w-3/5" />
        <SkeletonBlock className="mt-auto h-24 w-full" />
      </div>
      <div className="grid min-w-0 gap-content lg:col-start-2 lg:row-start-1 lg:grid-rows-[auto_1fr]">
        <div className="flex flex-col gap-control rounded-panel border border-accent/40 border-s-4 border-s-accent bg-accent-soft/50 p-content">
          <SkeletonBlock className="h-7 w-36 bg-accent/20" />
          <SkeletonBlock className="h-4 w-full bg-accent/20" />
          <SkeletonBlock className="h-4 w-4/5 bg-accent/20" />
        </div>
        <div className="flex min-h-56 w-full min-w-0 max-w-2xl flex-col gap-control rounded-panel border border-border bg-background p-content shadow-panel">
          <SkeletonBlock className="h-7 w-40" />
          <SkeletonBlock className="h-32 w-full" />
        </div>
      </div>
      <div className="order-last flex w-full min-w-0 max-w-2xl items-center justify-between gap-control rounded-panel border border-border bg-background p-control shadow-panel lg:col-start-2 lg:order-none lg:row-start-2">
        <SkeletonBlock className="h-9 w-40" />
        <SkeletonBlock className="h-9 w-28" />
      </div>
    </div>
  </LoadingState>
);

export default CustomerLoading;
