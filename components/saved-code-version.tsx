"use client";

import { useMemo, type FC } from "react";
import { FileCode2 } from "lucide-react";
import { Dialog, Tabs } from "radix-ui";
import { Button } from "@/components/ui/button";
import {
  fileTabClassName,
  fileTabsClassName,
} from "@/components/code-version-file-tabs";
import { defaultLocale } from "@/consts/locales";
import type { CodeVersionFile } from "@/lib/code-version/body";
import { highlightCode } from "@/lib/conversation/highlight-code";
import { getMessages } from "@/lib/i18n/messages";

const CodeFileView: FC<{ file: CodeVersionFile }> = ({ file }) => {
  const highlighted = useMemo(
    () => highlightCode(file.content),
    [file.content],
  );

  return (
    <section className="min-w-0">
      <pre
        dir="ltr"
        tabIndex={0}
        className="code-highlight max-h-96 min-h-40 overflow-auto rounded-control border border-border bg-background-subtle p-content text-start font-mono text-code focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {highlighted === null ? (
          <code>{file.content}</code>
        ) : (
          <code dangerouslySetInnerHTML={{ __html: highlighted }} />
        )}
      </pre>
    </section>
  );
};

export const SavedCodeVersion: FC<{
  version: { files: CodeVersionFile[]; number: number };
  isCompleted: boolean;
  onRevise: () => void;
}> = ({ version, isCompleted, onRevise }) => {
  const messages = getMessages().conversation.version;

  return (
    <>
      <div className="min-h-0 overflow-y-auto">
        <Tabs.Root
          key={version.number}
          defaultValue="0"
          dir={defaultLocale.direction}
        >
          <Tabs.List
            aria-label={messages.filesTabs}
            className={fileTabsClassName}
          >
            {version.files.map((file, index) => (
              <Tabs.Trigger
                key={index}
                value={String(index)}
                className={fileTabClassName}
              >
                <FileCode2 aria-hidden className="size-4 shrink-0" />
                <bdi dir="auto" className="block translate-y-px truncate">
                  {file.name}
                </bdi>
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {version.files.map((file, index) => (
            <Tabs.Content
              key={index}
              value={String(index)}
              className="pt-control"
            >
              <CodeFileView file={file} />
            </Tabs.Content>
          ))}
        </Tabs.Root>
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-control border-t border-border pt-control">
        {!isCompleted && (
          <Button type="button" variant="ghost" onClick={onRevise}>
            {messages.revise}
          </Button>
        )}
        <Dialog.Close asChild>
          <Button type="button">{messages.close}</Button>
        </Dialog.Close>
      </div>
    </>
  );
};
