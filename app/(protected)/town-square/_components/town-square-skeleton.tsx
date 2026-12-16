import React, { type FC } from "react";
import { ArrowRight, Quote, Search } from "lucide-react";
import { getMessages } from "@/lib/i18n/messages";
import { townSquareGridClassName } from "./town-square-grid";
import { TownSquareHero } from "./town-square-hero";

const placeholderCardCount = 6;
const placeholderFilterCount = 19;
const pulseClassName = "animate-pulse motion-reduce:animate-none";

export const CustomerCardsSkeleton: FC<{ isCurriculumView?: boolean }> = ({
  isCurriculumView = false,
}) => (
  <ul aria-hidden="true" className={townSquareGridClassName}>
    {Array.from({ length: placeholderCardCount }, (_, index) => (
      <li
        key={index}
        className={`flex flex-col gap-content rounded-panel border border-border bg-background p-content shadow-panel ${pulseClassName}`}
      >
        <div className="flex items-center justify-between gap-control">
          <div className="flex min-w-0 flex-1 items-center gap-control">
            <div className="size-14 shrink-0 rounded-tile bg-secondary" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="h-7 w-3/4 rounded-control bg-secondary" />
              <div className="h-10 w-full rounded-control bg-secondary xl:h-5" />
            </div>
          </div>
          <div className="h-8 w-16 shrink-0 rounded-tile border border-success/50 bg-success-soft content:w-18" />
        </div>
        <div className="relative flex grow flex-col justify-center gap-2 rounded-panel border border-primary/20 bg-background-subtle px-content py-control">
          <Quote className="absolute -top-2 -start-2 size-5 text-primary" />
          <div className="h-4 w-full rounded-control bg-secondary" />
          <div className="h-4 w-full rounded-control bg-secondary" />
          <div className="h-4 w-5/6 rounded-control bg-secondary" />
          <div className="h-4 w-2/3 rounded-control bg-secondary" />
        </div>
        <div className="flex items-center justify-between gap-control">
          <div
            className={`h-4 rounded-control bg-secondary ${isCurriculumView ? "w-3/4" : "w-24"}`}
          />
          <ArrowRight className="size-4 shrink-0 text-primary rtl:-scale-x-100" />
        </div>
      </li>
    ))}
  </ul>
);

export const TownSquareSkeleton: FC<{ isCurriculumView?: boolean }> = ({
  isCurriculumView = false,
}) => {
  const { townSquare } = getMessages();

  return (
    <div role="status" className="flex flex-col gap-section">
      <span className="sr-only">{townSquare.loading}</span>
      <TownSquareHero
        isCurriculumView={isCurriculumView}
        avatar={
          <div
            aria-hidden="true"
            className={`aspect-4/5 w-full rounded-panel bg-secondary ${pulseClassName}`}
          />
        }
        filters={
          <div
            aria-hidden="true"
            className={`-m-1 flex gap-2 overflow-x-auto p-1 content:flex-wrap content:overflow-visible ${pulseClassName}`}
          >
            {isCurriculumView && (
              <div className="h-9 w-40 shrink-0 rounded-control border border-border bg-background" />
            )}
            {Array.from({ length: placeholderFilterCount }, (_, index) => (
              <div
                key={index}
                className="h-7 w-16 shrink-0 rounded-pill bg-secondary nth-[3n]:w-20 nth-[3n+2]:w-24"
              />
            ))}
          </div>
        }
        search={
          isCurriculumView ? (
            <div className="flex w-full flex-col gap-1 content:w-72">
              <span className="text-caption">
                {townSquare.curriculumCutoff}
              </span>
              <div
                aria-hidden="true"
                className={`h-11 rounded-control border border-border bg-background ${pulseClassName}`}
              />
            </div>
          ) : (
            <div
              aria-hidden="true"
              className={`flex items-center gap-control rounded-control border border-border bg-background px-content py-2 text-label shadow-panel ${pulseClassName}`}
            >
              <Search className="size-4 shrink-0 text-muted" />
              <div className="h-lh w-2/3 rounded-control bg-secondary" />
            </div>
          )
        }
      />
      <CustomerCardsSkeleton isCurriculumView={isCurriculumView} />
    </div>
  );
};
