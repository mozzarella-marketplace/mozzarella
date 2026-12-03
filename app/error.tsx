"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import type { FC } from "react";
import { StatusPage } from "@/components/status-page";
import { getMessages } from "@/lib/i18n/messages";

const messages = getMessages().app.error;

const ErrorPage: FC<{ reset: () => void }> = ({ reset }) => {
  const router = useRouter();

  const retry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <StatusPage title={messages.title} description={messages.description} alert>
      <button
        type="button"
        onClick={retry}
        className="rounded-control bg-primary px-content py-control font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        {messages.retry}
      </button>
    </StatusPage>
  );
};

export default ErrorPage;
