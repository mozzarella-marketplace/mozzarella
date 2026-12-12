"use client";

import type {
  Dispatch,
  FC,
  KeyboardEvent,
  RefObject,
  SetStateAction,
} from "react";
import { FileCode2, Trash2 } from "lucide-react";
import { Tabs } from "radix-ui";
import { Button } from "@/components/ui/button";
import type { CodeVersionDraftFile } from "@/components/code-version-dialog";
import {
  fileTabClassName,
  fileTabsClassName,
} from "@/components/code-version-file-tabs";
import { MAX_CODE_VERSION_LENGTH } from "@/consts/conversation";
import { defaultLocale } from "@/consts/locales";
import { getMessages } from "@/lib/i18n/messages";

const placeholderDirectionClassName =
  defaultLocale.direction === "rtl"
    ? "placeholder:[direction:rtl] placeholder:text-right"
    : "placeholder:[direction:ltr] placeholder:text-left";

export const CodeDraftFiles: FC<{
  files: CodeVersionDraftFile[];
  activeFile: CodeVersionDraftFile | undefined;
  setActiveFileId: Dispatch<SetStateAction<string | null>>;
  activeTabRef: RefObject<HTMLButtonElement | null>;
  draftRef: RefObject<HTMLTextAreaElement | null>;
  focusTabAfterRemoval: RefObject<boolean>;
  busy: boolean;
  totalLength: number;
  onFilesChange: (files: CodeVersionDraftFile[]) => void;
  handleEditorKeyDown: (
    event: KeyboardEvent<HTMLTextAreaElement>,
    file: CodeVersionDraftFile,
  ) => void;
}> = ({
  files,
  activeFile,
  setActiveFileId,
  activeTabRef,
  draftRef,
  focusTabAfterRemoval,
  busy,
  totalLength,
  onFilesChange,
  handleEditorKeyDown,
}) => {
  const messages = getMessages().conversation.version;
  return (
    <Tabs.Root
      value={activeFile?.id}
      onValueChange={setActiveFileId}
      dir={defaultLocale.direction}
    >
      <Tabs.List aria-label={messages.filesTabs} className={fileTabsClassName}>
        {files.map((file, index) => (
          <Tabs.Trigger
            key={file.id}
            ref={file.id === activeFile?.id ? activeTabRef : undefined}
            value={file.id}
            disabled={busy}
            className={fileTabClassName}
          >
            <FileCode2 aria-hidden className="size-4 shrink-0" />
            <bdi dir="auto" className="block translate-y-px truncate">
              {file.name.trim() ? file.name : messages.fileNumber(index + 1)}
            </bdi>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {files.map((file, index) => (
        <Tabs.Content key={file.id} value={file.id} className="pt-control">
          <fieldset className="flex min-w-0 flex-col gap-control">
            <legend className="sr-only">
              {messages.fileNumber(index + 1)}
            </legend>
            <div className="flex flex-wrap items-end gap-control">
              <input
                dir="auto"
                aria-label={messages.filenameLabel}
                value={file.name}
                onChange={(event) =>
                  onFilesChange(
                    files.map((item) =>
                      item.id === file.id
                        ? {
                            ...item,
                            name: event.target.value,
                            isPlaceholder: false,
                          }
                        : item,
                    ),
                  )
                }
                disabled={busy}
                className="min-w-0 flex-1 rounded-control border border-border bg-background px-content py-control text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
              />
              <Button
                type="button"
                variant="ghost"
                className="!py-4"
                disabled={busy || files.length === 1}
                aria-label={messages.removeFile(index + 1)}
                onClick={() => {
                  const remaining = files.filter((item) => item.id !== file.id);
                  setActiveFileId(
                    remaining[Math.min(index, remaining.length - 1)].id,
                  );
                  focusTabAfterRemoval.current = true;
                  onFilesChange(remaining);
                }}
              >
                <Trash2 aria-hidden />
              </Button>
            </div>
            <label className="flex min-w-0 flex-col gap-1 text-label font-medium">
              <textarea
                ref={draftRef}
                dir="ltr"
                aria-label={messages.inputLabel(index + 1)}
                aria-invalid={totalLength > MAX_CODE_VERSION_LENGTH}
                aria-describedby={
                  totalLength > MAX_CODE_VERSION_LENGTH
                    ? "code-version-editor-hint code-version-too-long"
                    : "code-version-editor-hint"
                }
                placeholder={messages.placeholder}
                value={file.content}
                onKeyDown={(event) => handleEditorKeyDown(event, file)}
                onChange={(event) =>
                  onFilesChange(
                    files.map((item) =>
                      item.id === file.id
                        ? {
                            ...item,
                            content: event.target.value,
                            isPlaceholder: false,
                          }
                        : item,
                    ),
                  )
                }
                rows={8}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                wrap="off"
                disabled={busy}
                className={`w-full resize-y rounded-control border border-border bg-background-subtle px-content py-control text-start font-mono text-code focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 ${placeholderDirectionClassName}`}
              />
            </label>
            <p
              id="code-version-editor-hint"
              className="text-label text-muted"
            ></p>
          </fieldset>
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
};
