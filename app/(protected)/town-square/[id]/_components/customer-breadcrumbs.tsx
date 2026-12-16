import React, { type FC } from "react";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { routes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";

export const CustomerBreadcrumbs: FC<{
  customerName: string;
  fromHomeOffice: boolean;
}> = ({ customerName, fromHomeOffice }) => {
  const { navigation } = getMessages();
  return (
    <nav aria-label={navigation.breadcrumbs}>
      <ol className="flex min-h-10 min-w-0 flex-wrap items-center gap-2 text-label">
        <li>
          <Link
            href={fromHomeOffice ? routes.homeOffice : routes.townSquare}
            className="inline-flex min-h-10 items-center rounded-control px-2 py-1 font-medium text-muted transition-colors duration-standard hover:bg-neutral-soft hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
          >
            {fromHomeOffice ? navigation.homeOffice : navigation.townSquare}
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronLeft className="size-4 text-muted ltr:rotate-180" />
        </li>
        <li className="min-w-0">
          <span aria-current="page" className="font-medium text-foreground">
            {customerName}
          </span>
        </li>
      </ol>
    </nav>
  );
};
