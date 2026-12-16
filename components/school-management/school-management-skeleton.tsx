import React, { type FC } from "react";
import { LoadingState, SkeletonBlock } from "@/components/loading-skeleton";

export const SchoolManagementSkeleton: FC<{
  view: "list" | "school";
  breadcrumbs?: boolean;
}> = ({ view, breadcrumbs = false }) => (
  <LoadingState className="mx-auto flex w-full max-w-content flex-col gap-content px-page-inline pt-2 pb-section">
    {breadcrumbs && <SkeletonBlock className="h-10 w-48" />}
    {view === "list" ? (
      <>
        <div className="overflow-hidden rounded-panel border border-border bg-background shadow-panel content:grid content:grid-cols-3">
          <div className="flex flex-col gap-content bg-secondary p-content content:p-section">
            <SkeletonBlock className="size-12 bg-background/70" />
            <SkeletonBlock className="h-7 w-3/4 bg-background/70" />
            <SkeletonBlock className="h-5 w-full bg-background/70" />
          </div>
          <div className="flex flex-col gap-section p-content content:col-span-2 content:p-section">
            <div className="grid gap-content content:grid-cols-2">
              {[0, 1].map((index) => (
                <div key={index} className="flex flex-col gap-2">
                  <SkeletonBlock className="h-5 w-24" />
                  <SkeletonBlock className="h-12 w-full" />
                </div>
              ))}
            </div>
            <SkeletonBlock className="h-12 w-full" />
          </div>
        </div>
        <div className="flex flex-col gap-content rounded-panel border border-border bg-background p-content shadow-panel content:flex-row">
          <SkeletonBlock className="h-12 flex-1" />
          <SkeletonBlock className="h-12 w-full content:w-56" />
        </div>
        <div className="grid gap-content content:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="flex flex-col gap-control rounded-panel border border-border bg-background p-content shadow-panel"
            >
              <SkeletonBlock className="h-12 w-3/4" />
              <SkeletonBlock className="h-10 w-full" />
            </div>
          ))}
        </div>
      </>
    ) : (
      <>
        <div className="flex flex-col gap-content rounded-panel border border-border bg-background bg-linear-to-br from-secondary/60 to-background p-content shadow-panel content:flex-row content:items-center rtl:bg-linear-to-bl">
          <div className="flex flex-1 items-center gap-control">
            <SkeletonBlock className="size-12 shrink-0 rounded-tile" />
            <div className="flex flex-1 flex-col gap-2">
              <SkeletonBlock className="h-7 w-48 max-w-full" />
              <SkeletonBlock className="h-5 w-28" />
            </div>
          </div>
          <SkeletonBlock className="h-12 w-24" />
        </div>
        <div className="flex flex-wrap justify-between gap-control">
          <SkeletonBlock className="h-12 w-64" />
          <SkeletonBlock className="h-12 w-32" />
        </div>
        <div className="flex flex-col gap-content rounded-panel border border-border bg-background p-content shadow-panel content:flex-row content:items-center content:justify-between">
          <SkeletonBlock className="h-12 w-64 max-w-full" />
          <SkeletonBlock className="h-12 w-48 max-w-full" />
        </div>
        <div className="grid gap-control content:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="flex min-h-40 flex-col gap-control rounded-panel border border-border bg-background p-content"
            >
              <SkeletonBlock className="h-5 w-1/2" />
              <SkeletonBlock className="mx-auto mt-auto h-8 w-1/2" />
              <SkeletonBlock className="mt-auto h-5 w-full" />
            </div>
          ))}
        </div>
      </>
    )}
  </LoadingState>
);
