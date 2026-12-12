import React, { type ReactNode, type FC } from "react";
import { getMessages } from "@/lib/i18n/messages";

export const TownSquareHero: FC<{
  avatar: ReactNode;
  opportunityCount?: number;
  allCompleted?: boolean;
  isCurriculumView?: boolean;
  filters?: ReactNode;
  search?: ReactNode;
}> = ({
  avatar,
  opportunityCount,
  allCompleted = false,
  isCurriculumView = false,
  filters,
  search,
}) => {
  const { townSquare } = getMessages();

  return (
    <section
      aria-labelledby="town-square-title"
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-content rounded-panel border border-border bg-background bg-linear-to-br from-primary/15 from-[-10%] via-background to-primary/15 to-[110%] p-content shadow-panel content:flex content:gap-section content:px-section rtl:bg-linear-to-bl"
    >
      <div className="w-24 shrink-0 content:w-40">{avatar}</div>
      <div className="contents min-w-0 flex-1 content:flex content:flex-col content:gap-control">
        <div className="contents content:flex content:flex-wrap content:items-end content:justify-between content:gap-control">
          <div className="min-w-0 flex-1 basis-64">
            <p className="mb-2 inline-flex items-center gap-2 rounded-pill bg-background px-2.5 py-0.5 text-caption font-medium text-foreground">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-pill bg-success motion-safe:animate-pulse"
              />
              {townSquare.status}
            </p>
            <h1
              id="town-square-title"
              className="text-heading font-bold text-balance lg:text-page-heading"
            >
              {isCurriculumView
                ? townSquare.curriculumTitle(opportunityCount)
                : allCompleted
                  ? townSquare.allCompletedTitle
                  : townSquare.title(opportunityCount)}
            </h1>
          </div>
          {search && (
            <div className="col-span-2 w-full min-w-0 content:w-auto content:shrink-0">
              {search}
            </div>
          )}
        </div>
        {filters}
      </div>
    </section>
  );
};
