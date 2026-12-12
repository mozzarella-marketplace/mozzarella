"use client";

import { useEffect, useRef, useState, type FC } from "react";
import { apiRoutes } from "@/consts/routes";
import {
  ClipboardList,
  Cloud,
  CloudAlert,
  CloudCheck,
  CloudUpload,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip } from "@/components/ui/tooltip";
import { UserStoryEditor } from "./user-story-editor";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import {
  createUserStoryAutosave,
  type UserStorySaveStatus,
} from "@/lib/user-story/autosave";

type UserStoryWorkspaceProps = {
  customerId: string;
  customerName: string;
  savedContent: string | null;
};

const autosaveDelay = 800;

export const UserStoryWorkspace: FC<UserStoryWorkspaceProps> = ({
  customerId,
  customerName,
  savedContent,
}) => {
  const messages = getMessages();
  const [status, setStatus] = useState<UserStorySaveStatus>(
    savedContent ? "saved" : "idle",
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const autosave = useRef<ReturnType<typeof createUserStoryAutosave> | null>(
    null,
  );
  const initialContent = useRef(savedContent ?? "");

  useEffect(() => {
    const controller = createUserStoryAutosave({
      initialContent: initialContent.current,
      delay: autosaveDelay,
      onStatusChange: setStatus,
      save: async (content) => {
        setSaveError(null);
        const response = await fetch(apiRoutes.userStory(customerId), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
          keepalive: true,
        });

        if (!response.ok) {
          setSaveError(
            getRequestErrorMessage(
              response.status,
              messages.userStory.status.error,
            ),
          );
          throw new Error("User story save failed");
        }
        setSaveError(null);
      },
    });
    autosave.current = controller;
    return () => {
      autosave.current = null;
      controller.dispose();
    };
  }, [customerId, messages.userStory.status.error]);

  useEffect(() => {
    if (status !== "pending" && status !== "saving" && status !== "error") {
      return;
    }

    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [status]);

  const StatusIcon = {
    idle: Cloud,
    pending: CloudUpload,
    saving: LoaderCircle,
    saved: CloudCheck,
    error: CloudAlert,
  }[status];

  return (
    <Card className="w-full min-w-0 max-w-2xl content:!p-content">
      <CardHeader>
        <div className="flex items-center justify-between gap-control">
          <CardTitle className="flex items-center gap-2 text-heading font-bold">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-secondary text-secondary-foreground">
              <ClipboardList aria-hidden className="size-5" />
            </span>
            {messages.userStory.title(customerName)}
          </CardTitle>
          <span role="status" className="sr-only">
            {messages.userStory.status[status]}
          </span>
          {status === "error" ? (
            <Tooltip content={messages.userStory.status.error}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-destructive"
                aria-label={messages.userStory.retry}
                onClick={() => autosave.current?.retry()}
              >
                <StatusIcon aria-hidden />
              </Button>
            </Tooltip>
          ) : (
            <Tooltip content={messages.userStory.status[status]}>
              <span
                tabIndex={0}
                aria-label={messages.userStory.status[status]}
                className="flex size-8 shrink-0 items-center justify-center text-muted focus-visible:outline-2 focus-visible:outline-primary"
              >
                <StatusIcon
                  aria-hidden
                  className={`size-5 ${status === "saving" ? "animate-spin motion-reduce:animate-none" : ""}`}
                />
              </span>
            </Tooltip>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        {status === "error" && saveError && (
          <p role="alert" className="mb-control text-label text-destructive">
            {saveError}
          </p>
        )}
        <span id="user-story-content-label" className="sr-only">
          {messages.userStory.label}
        </span>
        <UserStoryEditor
          labelId="user-story-content-label"
          initialContent={initialContent.current}
          placeholder={messages.userStory.placeholder(customerName)}
          onChange={({ html, isEmpty }) => {
            autosave.current?.update(isEmpty ? "" : html);
          }}
        />
      </CardContent>
    </Card>
  );
};
