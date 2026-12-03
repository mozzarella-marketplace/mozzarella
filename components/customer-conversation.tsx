"use client";

import { useEffect, useRef, useState, type FC, type FormEvent } from "react";
import { Code2, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CodeVersionDialog,
  type CodeVersionDraftFile,
} from "@/components/code-version-dialog";
import {
  MAX_CONVERSATION_MESSAGE_LENGTH,
  MAX_DAILY_MESSAGES,
} from "@/consts/conversation";
import {
  codeVersionFilesSchema,
  type CodeVersionFile,
} from "@/lib/code-version/body";
import { ConversationRole } from "@/lib/generated/prisma/enums";
import { getMessages } from "@/lib/i18n/messages";
import { z } from "zod";

type ConversationMessage = {
  id: string;
  role: ConversationRole;
  content: string;
  createdAt: string;
};

type CodeVersion = { id: string; files: CodeVersionFile[]; createdAt: string };
type ConversationItem =
  | ({ kind: "message" } & ConversationMessage)
  | ({ kind: "version" } & CodeVersion);

type CustomerConversationProps = {
  customerId: string;
  customerName: string;
  initialMessages: ConversationMessage[];
  initialVersions: CodeVersion[];
};

const conversationResponseSchema = z.object({
  reply: z.string().optional(),
});

const codeVersionResponseSchema = z.object({
  version: z.object({
    id: z.string(),
    files: codeVersionFilesSchema,
    createdAt: z.iso.datetime(),
  }),
});

const byCreatedAt = (left: ConversationItem, right: ConversationItem) =>
  left.createdAt.localeCompare(right.createdAt) ||
  left.id.localeCompare(right.id);

export const CustomerConversation: FC<CustomerConversationProps> = ({
  customerId,
  customerName,
  initialMessages,
  initialVersions,
}) => {
  const messages = getMessages().conversation;
  const [conversation, setConversation] = useState<ConversationItem[]>(() =>
    [
      ...initialMessages.map((message) => ({
        ...message,
        kind: "message" as const,
      })),
      ...initialVersions.map((version) => ({
        ...version,
        kind: "version" as const,
      })),
    ].sort(byCreatedAt),
  );
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [versionDialogOpen, setVersionDialogOpen] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<{
    files: CodeVersionFile[];
    number: number;
  } | null>(null);
  const [versionDraft, setVersionDraft] = useState<CodeVersionDraftFile[]>([
    {
      id: "initial",
      name: messages.version.defaultFileName(1),
      content: "",
      isPlaceholder: true,
    },
  ]);
  const [isSubmittingVersion, setIsSubmittingVersion] = useState(false);
  const [versionError, setVersionError] = useState<string | null>(null);
  const conversationRef = useRef<HTMLOListElement>(null);
  const versionTriggerRef = useRef<HTMLElement | null>(null);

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

    if (!message || isSending || isSubmittingVersion) {
      return;
    }

    const messageId = crypto.randomUUID();
    let receivedReply = false;

    setConversation((current) => [
      ...current,
      {
        kind: "message",
        id: messageId,
        role: ConversationRole.user,
        content: message,
        createdAt: new Date().toISOString(),
      },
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
          kind: "message",
          id: crypto.randomUUID(),
          role: ConversationRole.assistant,
          content: reply,
          createdAt: new Date().toISOString(),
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

  const handleVersionSubmit = async () => {
    const files = versionDraft.map(({ name, content }) => ({ name, content }));
    if (
      !codeVersionFilesSchema.safeParse(files).success ||
      isSubmittingVersion ||
      isSending
    ) {
      return;
    }

    setIsSubmittingVersion(true);
    setVersionError(null);
    try {
      const response = await fetch(
        `/api/conversations/${customerId}/code-versions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ files }),
        },
      );
      const result = codeVersionResponseSchema.safeParse(await response.json());
      if (!response.ok || !result.success) {
        setVersionError(messages.version.error);
        return;
      }
      setConversation((current) =>
        [...current, { ...result.data.version, kind: "version" as const }].sort(
          byCreatedAt,
        ),
      );
      setVersionDraft([
        {
          id: "initial",
          name: messages.version.defaultFileName(1),
          content: "",
          isPlaceholder: true,
        },
      ]);
      setVersionDialogOpen(false);
    } catch {
      setVersionError(messages.version.error);
    } finally {
      setIsSubmittingVersion(false);
    }
  };

  let versionNumber = 0;

  return (
    <Card className="w-full min-w-0 max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-heading font-bold">
          <MessageCircle aria-hidden className="size-6 text-primary" />
          {messages.title(customerName)}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol
          ref={conversationRef}
          aria-live="polite"
          className="flex max-h-96 min-h-24 flex-col gap-control overflow-y-auto"
        >
          {conversation.map((message) => {
            if (message.kind === "version") {
              const number = ++versionNumber;
              return (
                <li key={`version:${message.id}`} className="self-center">
                  <button
                    type="button"
                    onClick={(event) => {
                      versionTriggerRef.current = event.currentTarget;
                      setSelectedVersion({ files: message.files, number });
                      setVersionDialogOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-pill border border-border bg-background-subtle px-content py-control text-label font-medium text-muted transition-colors duration-standard hover:border-primary hover:bg-secondary hover:text-secondary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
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
                    ? "self-start bg-neutral-soft rtl:self-end"
                    : "self-end bg-primary text-primary-foreground rtl:self-start"
                }`}
              >
                {message.content}
              </li>
            );
          })}
          {conversation.length === 0 && (
            <li className="self-start rounded-panel bg-neutral-soft px-content py-control text-muted rtl:self-end">
              {messages.empty}
            </li>
          )}
          {isTyping && (
            <li
              role="status"
              className="flex w-fit items-center gap-1 self-start rounded-panel bg-neutral-soft px-content py-control rtl:self-end"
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
        <form onSubmit={handleSubmit} className="flex flex-col gap-control">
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
            placeholder={messages.placeholder}
            maxLength={MAX_CONVERSATION_MESSAGE_LENGTH}
            rows={3}
            disabled={isSending}
            aria-label={messages.inputLabel}
            className="w-full resize-y rounded-control border border-border bg-background px-content py-control text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
          />
          {errorMessage && (
            <p role="alert" className="text-label text-destructive">
              {errorMessage}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-control">
            <span className="text-label text-muted">
              {messages.aiDisclaimer}
            </span>
            <div className="flex flex-wrap gap-control">
              <Button
                type="button"
                variant="ghost"
                className="text-primary hover:bg-secondary hover:text-secondary-foreground"
                disabled={isSending || isSubmittingVersion}
                onClick={(event) => {
                  versionTriggerRef.current = event.currentTarget;
                  setSelectedVersion(null);
                  setVersionError(null);
                  setVersionDialogOpen(true);
                }}
              >
                <Code2 aria-hidden />
                {messages.version.action}
              </Button>
              <Button
                type="submit"
                disabled={!draft.trim() || isSending || isSubmittingVersion}
                className="bg-primary font-bold text-primary-foreground hover:bg-primary/90"
              >
                <Send aria-hidden />
                {isSending ? messages.sending : messages.send}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
      <CodeVersionDialog
        open={versionDialogOpen}
        onOpenChange={(open) => {
          if (!isSubmittingVersion) {
            setVersionDialogOpen(open);
          }
        }}
        selectedVersion={selectedVersion}
        files={versionDraft}
        onFilesChange={setVersionDraft}
        onRevise={() => {
          if (selectedVersion) {
            setVersionDraft(
              selectedVersion.files.map((file) => ({
                ...file,
                id: crypto.randomUUID(),
              })),
            );
            setSelectedVersion(null);
            setVersionError(null);
          }
        }}
        onSubmit={handleVersionSubmit}
        isSubmitting={isSubmittingVersion}
        error={versionError}
        returnFocusRef={versionTriggerRef}
      />
    </Card>
  );
};
