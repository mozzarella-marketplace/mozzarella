"use client";

import { useEffect, useRef, useState, type FC } from "react";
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
import { UserStoryEditor } from "@/components/user-story-editor";
import { getMessages } from "@/lib/i18n/messages";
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
        const response = await fetch(`/api/user-story/${customerId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
          keepalive: true,
        });

        if (!response.ok) {
          throw new Error("User story save failed");
        }
      },
    });
    autosave.current = controller;
    return () => {
      autosave.current = null;
      controller.dispose();
    };
  }, [customerId]);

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
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-destructive"
              aria-label={messages.userStory.retry}
              title={messages.userStory.status.error}
              onClick={() => autosave.current?.retry()}
            >
              <StatusIcon aria-hidden />
            </Button>
          ) : (
            <span
              title={messages.userStory.status[status]}
              className="flex size-8 shrink-0 items-center justify-center text-muted"
            >
              <StatusIcon
                aria-hidden
                className={`size-5 ${status === "saving" ? "animate-spin motion-reduce:animate-none" : ""}`}
              />
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1">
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
