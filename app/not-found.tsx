import type { FC } from "react";
import Link from "next/link";
import { StatusPage } from "@/components/status-page";
import { routes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";

const messages = getMessages().app.notFound;

const NotFound: FC = () => (
  <StatusPage
    title={messages.title}
    description={messages.description}
    code="404"
  >
    <Link
      href={routes.townSquare}
      className="rounded-control bg-primary px-content py-control font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      {messages.backToTownSquare}
    </Link>
  </StatusPage>
);

export default NotFound;
