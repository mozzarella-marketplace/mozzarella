"use client";

import type { FC, RefObject } from "react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { getMessages } from "@/lib/i18n/messages";
import type { SchoolAccount } from "@/lib/schools/schemas";

export const RemoveSchoolAccountDialog: FC<{
  accountToRemove: SchoolAccount | null;
  inProgress: RefObject<boolean>;
  busy: boolean;
  error: string;
  removeTriggerRef: RefObject<HTMLButtonElement | null>;
  managementRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  onRemove: (id: string) => void;
}> = ({
  accountToRemove,
  inProgress,
  busy,
  error,
  removeTriggerRef,
  managementRef,
  onClose,
  onRemove,
}) => {
  const { admin: messages } = getMessages();
  return (
    <Dialog.Root
      open={accountToRemove !== null}
      onOpenChange={(open) => {
        if (!open && !inProgress.current) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/80" />
        <Dialog.Content
          aria-busy={busy}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (removeTriggerRef.current?.isConnected) {
              removeTriggerRef.current.focus();
            } else {
              managementRef.current?.focus();
            }
          }}
          className="fixed inset-0 z-50 m-auto flex h-fit max-h-[90dvh] w-[calc(100%-2rem)] max-w-md flex-col gap-content overflow-y-auto rounded-panel border border-border bg-background p-content shadow-floating focus:outline-none"
        >
          <Dialog.Title className="text-title font-bold">
            {messages.removeAccount}
          </Dialog.Title>
          <Dialog.Description className="text-label text-muted">
            {accountToRemove &&
              messages.removeConfirm(accountToRemove.personalCode)}
          </Dialog.Description>
          {error && (
            <p role="alert" className="text-label text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-control">
            <Dialog.Close asChild>
              <Button type="button" variant="ghost" disabled={busy}>
                {messages.cancel}
              </Button>
            </Dialog.Close>
            <Button
              type="button"
              className="bg-destructive text-background hover:bg-destructive/90"
              disabled={busy}
              onClick={() => {
                if (accountToRemove) onRemove(accountToRemove.id);
              }}
            >
              {busy ? messages.working : messages.removeAccount}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
