"use client";

import type { FC, FormEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_CONVERSATION_MESSAGE_LENGTH } from "@/consts/conversation";
import { getMessages } from "@/lib/i18n/messages";

export const ConversationForm: FC<{
  customerName: string;
  draft: string;
  setDraft: (draft: string) => void;
  isSending: boolean;
  isSubmittingVersion: boolean;
  isCompleted: boolean;
  errorMessage: string | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}> = ({
  customerName,
  draft,
  setDraft,
  isSending,
  isSubmittingVersion,
  isCompleted,
  errorMessage,
  onSubmit,
}) => {
  const messages = getMessages().conversation;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-1">
      <div className="flex flex-col gap-control rounded-panel border border-border bg-background-subtle p-control sm:flex-row sm:items-end">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder={
            isCompleted
              ? messages.api.conversationCompleted
              : messages.placeholder(customerName)
          }
          maxLength={MAX_CONVERSATION_MESSAGE_LENGTH}
          rows={1}
          disabled={isCompleted}
          aria-label={messages.inputLabel}
          className="w-full min-w-0 flex-1 resize-y rounded-control border border-border bg-background px-content py-control text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        />
        <Button
          type="submit"
          disabled={
            !draft.trim() || isSending || isSubmittingVersion || isCompleted
          }
          aria-label={isSending ? messages.sending : messages.send}
          className="self-end bg-primary font-bold text-primary-foreground hover:bg-primary/90 sm:self-stretch"
        >
          <Send aria-hidden />
        </Button>
      </div>
      {errorMessage && (
        <p role="alert" className="text-label text-destructive">
          {errorMessage}
        </p>
      )}
      <span className="text-center text-caption text-muted">
        {messages.aiDisclaimer}
      </span>
    </form>
  );
};
