import type { ReactNode, FC } from "react";
import { getMessages } from "@/lib/i18n/messages";

export const TownSquareHero: FC<{
  opportunityCount?: number;
  allCompleted?: boolean;
  filters?: ReactNode;
  search?: ReactNode;
}> = ({ opportunityCount, allCompleted = false, filters, search }) => {
  const { townSquare } = getMessages();

  return (
    <section
      aria-labelledby="town-square-title"
      className="flex flex-col gap-section rounded-panel border border-border bg-linear-to-bl from-secondary via-background to-secondary p-content content:flex-row content:items-end content:justify-between content:p-section"
    >
      <div className="flex flex-col gap-control">
        <p className="inline-flex items-center gap-2 self-start rounded-pill bg-background px-3 py-1 text-caption font-semibold shadow-panel">
          <span aria-hidden="true" className="size-2 rounded-pill bg-success" />
          <span className="text-secondary-foreground">{townSquare.status}</span>
          {opportunityCount !== undefined && (
            <span>{townSquare.opportunities(opportunityCount)}</span>
          )}
        </p>
        <h1
          id="town-square-title"
          className="text-heading font-extrabold content:text-display"
        >
          {allCompleted ? townSquare.allCompletedTitle : townSquare.title}
        </h1>
        {filters}
      </div>
      {search && <div className="w-full content:max-w-sm">{search}</div>}
    </section>
  );
};
