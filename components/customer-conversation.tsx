"use client";

import { useEffect, useRef, useState, type FC, type FormEvent } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MAX_CONVERSATION_MESSAGE_LENGTH,
  MAX_DAILY_MESSAGES,
} from "@/consts/conversation";
import { ConversationRole } from "@/lib/generated/prisma/enums";
import { getMessages } from "@/lib/i18n/messages";
import { z } from "zod";

type ConversationMessage = {
  id: string;
  role: ConversationRole;
  content: string;
};

type CustomerConversationProps = {
  customerId: string;
  customerName: string;
  initialMessages: ConversationMessage[];
};

const conversationResponseSchema = z.object({
  reply: z.string().optional(),
});

export const CustomerConversation: FC<CustomerConversationProps> = ({
  customerId,
  customerName,
  initialMessages,
}) => {
  const messages = getMessages().conversation;
  const [conversation, setConversation] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const conversationRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (!isSending) {
      return;
    }

    const timeout = setTimeout(() => setIsTyping(true), 500);
    return () => clearTimeout(timeout);
  }, [isSending]);

  useEffect(() => {
    const conversationElement = conversationRef.current;
    if (conversationElement) {
      conversationElement.scrollTop = conversationElement.scrollHeight;
    }
  }, [conversation, isTyping]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = draft.trim();

    if (!message || isSending) {
      return;
    }

    const messageId = crypto.randomUUID();
    let receivedReply = false;

    setConversation((current) => [
      ...current,
      { id: messageId, role: ConversationRole.user, content: message },
    ]);
    setDraft("");
    setIsSending(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/conversations/${customerId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const result = conversationResponseSchema.safeParse(
        await response.json(),
      );

      if (!response.ok || !result.success || !result.data.reply) {
        setErrorMessage(
          response.status === 429
            ? messages.dailyLimit(MAX_DAILY_MESSAGES)
            : messages.error,
        );
        return;
      }

      const reply = result.data.reply;

      setConversation((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: ConversationRole.assistant,
          content: reply,
        },
      ]);
      receivedReply = true;
    } catch {
      setErrorMessage(messages.error);
    } finally {
      if (!receivedReply) {
        setConversation((current) =>
          current.filter(({ id }) => id !== messageId),
        );
        setDraft(message);
      }
      setIsTyping(false);
      setIsSending(false);
    }
  };

  return (
    <Card className="w-full min-w-0 max-w-2xl content:!p-content lg:h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-heading font-bold">
          <MessageCircle aria-hidden className="size-6 text-primary" />
          {messages.title(customerName)}
        </CardTitle>
      </CardHeader>
      <CardContent className="lg:min-h-0 lg:flex-1">
        <div className="relative min-h-24 lg:flex-1">
          <ol
            ref={conversationRef}
            aria-live="polite"
            className="flex max-h-96 min-h-24 flex-col gap-control overflow-y-auto rounded-panel border border-border bg-background-subtle p-content lg:absolute lg:inset-0 lg:max-h-none"
          >
            {conversation.map((message) => (
              <li
                key={message.id}
                className={`max-w-[85%] whitespace-pre-wrap rounded-panel px-content py-control ${
                  message.role === ConversationRole.assistant
                    ? "self-start rounded-es-sm bg-neutral-soft rtl:self-end rtl:rounded-es-panel rtl:rounded-ee-sm"
                    : "self-end rounded-ee-sm bg-primary text-primary-foreground rtl:self-start rtl:rounded-es-sm rtl:rounded-ee-panel"
                }`}
              >
                {message.content}
              </li>
            ))}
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
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-1">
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
              placeholder={messages.placeholder(customerName)}
              maxLength={MAX_CONVERSATION_MESSAGE_LENGTH}
              rows={1}
              disabled={isSending}
              aria-label={messages.inputLabel}
              className="w-full min-w-0 flex-1 resize-y rounded-control border border-border bg-background px-content py-control text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            />
            <Button
              type="submit"
              disabled={!draft.trim() || isSending}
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
      </CardContent>
    </Card>
  );
};
