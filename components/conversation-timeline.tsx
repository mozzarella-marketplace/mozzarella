"use client";

import { useState, useEffect, type FC, type RefObject } from "react";
import { Code2 } from "lucide-react";
import { defaultLocale } from "@/consts/locales";
import type { CodeVersionFile } from "@/lib/code-version/body";
import { ConversationRole } from "@/lib/generated/prisma/enums";
import { getMessages } from "@/lib/i18n/messages";

export type ConversationMessage = {
  id: string;
  role: ConversationRole;
  content: string;
  createdAt: string;
};
export type CodeVersion = {
  id: string;
  files: CodeVersionFile[];
  createdAt: string;
};
export type ConversationItem =
  | ({ kind: "message" } & ConversationMessage)
  | ({ kind: "version" } & CodeVersion);

const messageTimeFormatter = new Intl.DateTimeFormat(defaultLocale.code, {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const MessageTimestamp: FC<{ createdAt: string }> = ({ createdAt }) => {
  const [time, setTime] = useState("");

  useEffect(() => {
    setTime(messageTimeFormatter.format(new Date(createdAt)));
  }, [createdAt]);

  return (
    <time
      dateTime={createdAt}
      className="mt-1 block text-end text-caption opacity-70"
    >
      {time}
    </time>
  );
};

export const ConversationTimeline: FC<{
  conversation: ConversationItem[];
  customerName: string;
  isSubmittingVersion: boolean;
  isTyping: boolean;
  conversationRef: RefObject<HTMLOListElement | null>;
  onOpenVersion: (
    trigger: HTMLButtonElement,
    files: CodeVersionFile[],
    number: number,
  ) => void;
}> = ({
  conversation,
  customerName,
  isSubmittingVersion,
  isTyping,
  conversationRef,
  onOpenVersion,
}) => {
  const messages = getMessages().conversation;
  let versionNumber = 0;
  return (
    <ol
      ref={conversationRef}
      tabIndex={-1}
      aria-live="polite"
      className="flex max-h-96 min-h-24 flex-col gap-control overflow-y-auto rounded-panel border border-border bg-background-subtle p-content lg:absolute lg:inset-0 lg:max-h-none"
    >
      {conversation.map((message) => {
        if (message.kind === "version") {
          const number = ++versionNumber;
          return (
            <li key={`version:${message.id}`} className="self-center">
              <button
                type="button"
                disabled={isSubmittingVersion}
                onClick={(event) => {
                  onOpenVersion(event.currentTarget, message.files, number);
                }}
                className="inline-flex items-center gap-2 rounded-pill border border-border bg-background-subtle px-content py-control text-label font-medium text-muted transition-colors duration-standard hover:border-primary hover:bg-secondary hover:text-secondary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
              >
                <Code2 aria-hidden className="size-4" />
                {messages.version.capsule(number)}
              </button>
            </li>
          );
        }

        return (
          <li
            key={`message:${message.id}`}
            className={`max-w-[85%] whitespace-pre-wrap rounded-panel px-content py-control ${
              message.role === ConversationRole.assistant
                ? "self-start rounded-es-sm bg-neutral-soft rtl:self-end rtl:rounded-es-panel rtl:rounded-ee-sm"
                : "self-end rounded-ee-sm bg-primary text-primary-foreground rtl:self-start rtl:rounded-es-sm rtl:rounded-ee-panel"
            }`}
          >
            <span>{message.content}</span>
            <MessageTimestamp createdAt={message.createdAt} />
          </li>
        );
      })}
      {conversation.length === 0 && (
        <li className="m-auto text-center text-label text-muted">
          {messages.empty(customerName)}
        </li>
      )}
      {isTyping && (
        <li
          role="status"
          className="flex w-fit items-center gap-1 self-start rounded-panel rounded-es-sm bg-neutral-soft px-content py-control rtl:self-end rtl:rounded-es-panel rtl:rounded-ee-sm"
        >
          <span className="sr-only">{messages.waiting}</span>
          <span
            aria-hidden
            className="size-2 animate-bounce rounded-full bg-muted motion-reduce:animate-none"
          />
          <span
            aria-hidden
            className="size-2 animate-bounce rounded-full bg-muted [animation-delay:-0.2s] motion-reduce:animate-none"
          />
          <span
            aria-hidden
            className="size-2 animate-bounce rounded-full bg-muted [animation-delay:-0.4s] motion-reduce:animate-none"
          />
        </li>
      )}
    </ol>
  );
};
