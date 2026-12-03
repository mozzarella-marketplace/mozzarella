"use client";

import { useEffect, useRef, useState, type FC, type FormEvent } from "react";
import { Code2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CodeVersionSubmissionCard } from "@/components/code-version-submission-card";
import {
  CodeVersionDialog,
  type CodeVersionDraftFile,
} from "@/components/code-version-dialog";
import {
  MAX_CONVERSATION_MESSAGE_LENGTH,
  MAX_DAILY_MESSAGES,
} from "@/consts/conversation";
import { defaultLocale } from "@/consts/locales";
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
  initialCompleted: boolean;
};

const conversationResponseSchema = z.object({
  reply: z.string().optional(),
  error: z.string().optional(),
});

const errorResponseSchema = z.object({ error: z.string() });

const codeVersionResponseSchema = z
  .object({
    version: z.object({
      id: z.string(),
      files: codeVersionFilesSchema,
      createdAt: z.iso.datetime(),
    }),
    review: z.object({
      id: z.string(),
      content: z.string().min(1),
      createdAt: z.iso.datetime(),
    }),
    accepted: z.boolean(),
    rewardCoinsAwarded: z.number().int().nonnegative().nullable(),
    completionReward: z.number().int().nonnegative().nullable(),
  })
  .refine(
    (result) =>
      result.accepted === (result.completionReward !== null) &&
      (result.rewardCoinsAwarded === null ||
        result.rewardCoinsAwarded === result.completionReward),
  );

const byCreatedAt = (left: ConversationItem, right: ConversationItem) =>
  left.createdAt.localeCompare(right.createdAt) ||
  left.id.localeCompare(right.id);

const createInitialVersionDraft = (name: string): CodeVersionDraftFile[] => [
  { id: "initial", name, content: "", isPlaceholder: true },
];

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

export const CustomerConversation: FC<CustomerConversationProps> = ({
  customerId,
  customerName,
  initialMessages,
  initialVersions,
  initialCompleted,
}) => {
  const messages = getMessages().conversation;
  const router = useRouter();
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
  const [versionDraft, setVersionDraft] = useState<CodeVersionDraftFile[]>(() =>
    createInitialVersionDraft(messages.version.defaultFileName(1)),
  );
  const [isSubmittingVersion, setIsSubmittingVersion] = useState(false);
  const [versionError, setVersionError] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(initialCompleted);
  const [completionReward, setCompletionReward] = useState<number | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const conversationRef = useRef<HTMLOListElement>(null);
  const completionStatusRef = useRef<HTMLParagraphElement>(null);
  const versionActionRef = useRef<HTMLButtonElement>(null);
  const versionTriggerRef = useRef<HTMLElement | null>(null);
  const pendingVersionRef = useRef<{ id: string; files: string } | null>(null);

  useEffect(() => {
    if (initialCompleted) {
      setIsCompleted(true);
    }
  }, [initialCompleted]);

  useEffect(() => {
    if (!celebrating) {
      return;
    }
    const timeout = setTimeout(() => setCelebrating(false), 3500);
    return () => clearTimeout(timeout);
  }, [celebrating]);

  useEffect(() => {
    if (!isSending) {
      return;
    }

    const timeout = setTimeout(() => setIsTyping(true), 500);
    return () => clearTimeout(timeout);
  }, [isSending]);

  useEffect(() => {
    if (isSubmittingVersion) {
      conversationRef.current?.focus();
    }
  }, [isSubmittingVersion]);

  useEffect(() => {
    const conversationElement = conversationRef.current;
    if (conversationElement) {
      conversationElement.scrollTop = conversationElement.scrollHeight;
    }
  }, [conversation, isTyping]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = draft.trim();

    if (!message || isSending || isSubmittingVersion || isCompleted) {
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
        if (response.status === 409) {
          router.refresh();
        }
        setErrorMessage(
          response.status === 429
            ? messages.dailyLimit(MAX_DAILY_MESSAGES)
            : response.status === 409 && result.success && result.data.error
              ? result.data.error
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
      isSending ||
      isCompleted
    ) {
      return;
    }

    setIsSubmittingVersion(true);
    setVersionError(null);
    const serializedFiles = JSON.stringify(files);
    if (pendingVersionRef.current?.files !== serializedFiles) {
      pendingVersionRef.current = {
        id: crypto.randomUUID(),
        files: serializedFiles,
      };
    }
    const submittedVersionId = pendingVersionRef.current.id;
    setConversation((current) =>
      [
        ...current,
        {
          id: submittedVersionId,
          files,
          createdAt: new Date().toISOString(),
          kind: "version" as const,
        },
      ].sort(byCreatedAt),
    );
    setVersionDialogOpen(false);
    setIsTyping(true);

    let receivedReview = false;
    try {
      const response = await fetch(
        `/api/conversations/${customerId}/code-versions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            files,
            versionId: submittedVersionId,
          }),
        },
      );
      const body: unknown = await response.json();
      const result = codeVersionResponseSchema.safeParse(body);
      if (!response.ok || !result.success) {
        const errorResult = errorResponseSchema.safeParse(body);
        setVersionError(
          response.status === 429
            ? messages.dailyLimit(MAX_DAILY_MESSAGES)
            : response.status === 409 && errorResult.success
              ? errorResult.data.error
              : messages.version.error,
        );
        return;
      }
      receivedReview = true;
      setConversation((current) =>
        [
          ...current.filter(({ id }) => id !== submittedVersionId),
          { ...result.data.version, kind: "version" as const },
          {
            ...result.data.review,
            role: ConversationRole.assistant,
            kind: "message" as const,
          },
        ].sort(byCreatedAt),
      );
      if (result.data.completionReward !== null) {
        setIsCompleted(true);
        setCompletionReward(result.data.completionReward);
        setCelebrating(result.data.rewardCoinsAwarded !== null);
        router.refresh();
      }
      pendingVersionRef.current = null;
      setVersionDraft(
        createInitialVersionDraft(messages.version.defaultFileName(1)),
      );
      setVersionDialogOpen(false);
    } catch {
      setVersionError(messages.version.error);
    } finally {
      if (!receivedReview) {
        setConversation((current) =>
          current.filter(({ id }) => id !== submittedVersionId),
        );
        setVersionDialogOpen(true);
      }
      setIsTyping(false);
      setIsSubmittingVersion(false);
    }
  };

  let versionNumber = 0;

  return (
    <>
      <Card className="w-full min-w-0 max-w-2xl content:!p-content lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:h-full">
        {celebrating && (
          <div aria-hidden className="completion-confetti">
            {Array.from({ length: 18 }, (_, index) => (
              <span
                key={index}
                style={{
                  insetInlineStart: `${5 + index * 5}%`,
                  animationDelay: `${(index % 6) * 0.1}s`,
                }}
              />
            ))}
          </div>
        )}
        <CardContent className="lg:min-h-0 lg:flex-1">
          {isCompleted && (
            <p
              ref={completionStatusRef}
              role="status"
              tabIndex={-1}
              className="mb-control rounded-control bg-success-soft px-content py-control text-label font-bold text-success-foreground"
            >
              {completionReward === null
                ? messages.completedPreviously
                : messages.completed(completionReward)}
            </p>
          )}
          <div className="relative min-h-24 lg:flex-1">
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
                          versionTriggerRef.current = event.currentTarget;
                          setSelectedVersion({ files: message.files, number });
                          setVersionDialogOpen(true);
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
                placeholder={
                  isCompleted
                    ? messages.api.conversationCompleted
                    : messages.placeholder(customerName)
                }
                maxLength={MAX_CONVERSATION_MESSAGE_LENGTH}
                rows={1}
                disabled={isSending || isSubmittingVersion || isCompleted}
                aria-label={messages.inputLabel}
                className="w-full min-w-0 flex-1 resize-y rounded-control border border-border bg-background px-content py-control text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
              />
              <Button
                type="submit"
                disabled={
                  !draft.trim() ||
                  isSending ||
                  isSubmittingVersion ||
                  isCompleted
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
        </CardContent>
      </Card>
      <CodeVersionSubmissionCard
        buttonRef={versionActionRef}
        customerName={customerName}
        disabled={isSending || isSubmittingVersion || isCompleted}
        onOpen={(event) => {
          versionTriggerRef.current = event.currentTarget;
          setSelectedVersion(null);
          setVersionError(null);
          setVersionDialogOpen(true);
        }}
      />
      <CodeVersionDialog
        open={versionDialogOpen}
        customerName={customerName}
        onOpenChange={(open) => {
          if (!isSubmittingVersion) {
            setVersionDialogOpen(open);
          }
        }}
        selectedVersion={selectedVersion}
        files={versionDraft}
        onFilesChange={setVersionDraft}
        onRevise={() => {
          if (selectedVersion && !isCompleted) {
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
        isCompleted={isCompleted}
        error={versionError}
        returnFocusRef={
          isCompleted && !selectedVersion
            ? completionStatusRef
            : versionTriggerRef
        }
      />
    </>
  );
};
