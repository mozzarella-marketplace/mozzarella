import React, { type FC } from "react";
import Link from "next/link";
import { Users } from "lucide-react";
import { routes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";

export const CustomerEmptyState: FC<{ allCompleted?: boolean }> = ({
  allCompleted = false,
}) => {
  const { homeOffice, townSquare } = getMessages();

  return (
    <div className="flex flex-col items-center gap-control rounded-panel border border-dashed border-border bg-background px-content py-section text-center">
      <span className="flex size-14 items-center justify-center rounded-tile bg-secondary text-primary">
        <Users aria-hidden="true" className="size-7" />
      </span>
      <h2 className="text-title font-bold">{townSquare.emptyState.title}</h2>
      <p className="text-muted">
        {allCompleted
          ? townSquare.emptyState.completedDescription
          : townSquare.emptyState.description}
      </p>
      {allCompleted && (
        <Link
          href={routes.homeOffice}
          className="font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {homeOffice.title}
        </Link>
      )}
    </div>
  );
};
