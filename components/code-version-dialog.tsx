"use client";

import {
  type ChangeEvent,
  type FC,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Code2, FileCode2, Plus, Send, Trash2, Upload, X } from "lucide-react";
import { Dialog, Tabs } from "radix-ui";
import { Button } from "@/components/ui/button";
import {
  MAX_CODE_VERSION_FILES,
  MAX_CODE_VERSION_LENGTH,
} from "@/consts/conversation";
import { defaultLocale } from "@/consts/locales";
import {
  codeVersionFilesSchema,
  type CodeVersionFile,
} from "@/lib/code-version/body";
import { readUploadedCodeFile } from "@/lib/code-version/upload";
import { getMessages } from "@/lib/i18n/messages";
import { highlightCode } from "@/lib/conversation/highlight-code";

export type CodeVersionDraftFile = CodeVersionFile & {
  id: string;
  isPlaceholder?: boolean;
};
type VersionView = { files: CodeVersionFile[]; number: number };

const CODE_INDENT = "    ";
const fileTabsClassName =
  "flex min-w-0 gap-1 overflow-x-auto border-b border-border";
const fileTabClassName =
  "inline-flex max-w-40 shrink-0 items-center gap-2 rounded-t-control border-b-2 border-transparent px-content py-control text-label text-muted hover:bg-neutral-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[state=active]:border-primary data-[state=active]:font-bold data-[state=active]:text-primary disabled:opacity-60";
const placeholderDirectionClassName =
  defaultLocale.direction === "rtl"
    ? "placeholder:[direction:rtl] placeholder:text-right"
    : "placeholder:[direction:ltr] placeholder:text-left";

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

const SavedVersionView: FC<{
  version: VersionView;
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

export const CodeVersionDialog: FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerName: string;
  selectedVersion: VersionView | null;
  files: CodeVersionDraftFile[];
  onFilesChange: (files: CodeVersionDraftFile[]) => void;
  onRevise: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  isCompleted: boolean;
  error: string | null;
  returnFocusRef: RefObject<HTMLElement | null>;
}> = ({
  open,
  onOpenChange,
  customerName,
  selectedVersion,
  files,
  onFilesChange,
  onRevise,
  onSubmit,
  isSubmitting,
  isCompleted,
  error,
  returnFocusRef,
}) => {
  const messages = getMessages().conversation.version;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const pendingCaret = useRef<{ fileId: string; position: number } | null>(
    null,
  );
  const focusDraftAfterRevise = useRef(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const activeFile = files.find((file) => file.id === activeFileId) ?? files[0];
  const activeTabRef = useRef<HTMLButtonElement>(null);
  const focusTabAfterRemoval = useRef(false);
  const totalLength = files.reduce(
    (total, file) => total + file.content.length,
    0,
  );
  const hasCode = files.some((file) => file.content.trim().length > 0);
  const fileContents = files.map(({ name, content }) => ({ name, content }));
  const isValid = codeVersionFilesSchema.safeParse(fileContents).success;
  const hasEmptyFile = files.some((file) => file.content.trim().length === 0);
  const busy = isSubmitting || isReading;

  useLayoutEffect(() => {
    if (pendingCaret.current?.fileId === activeFile?.id && draftRef.current) {
      const { position } = pendingCaret.current;
      draftRef.current.setSelectionRange(position, position);
      pendingCaret.current = null;
    }
  });

  useEffect(() => {
    if (open && !selectedVersion && focusDraftAfterRevise.current) {
      draftRef.current?.focus();
      focusDraftAfterRevise.current = false;
    }
  }, [open, selectedVersion]);

  useEffect(() => {
    if (!open) {
      setUploadError(null);
    }
  }, [open]);

  useEffect(() => {
    if (focusTabAfterRemoval.current) {
      activeTabRef.current?.focus();
      focusTabAfterRemoval.current = false;
    }
  }, [activeFile?.id]);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (selectedFiles.length === 0) {
      return;
    }

    if (selectedFiles.some((file) => file.size === 0)) {
      setUploadError(messages.emptyUpload);
      return;
    }

    const existing = files.length === 1 && files[0].isPlaceholder ? [] : files;

    if (existing.length + selectedFiles.length > MAX_CODE_VERSION_FILES) {
      setUploadError(messages.tooManyFiles(MAX_CODE_VERSION_FILES));
      return;
    }

    setUploadError(null);
    setIsReading(true);
    try {
      const uploaded = await Promise.all(
        selectedFiles.map(readUploadedCodeFile),
      );
      const uploadedFiles = uploaded.map((file) => ({
        ...file,
        id: crypto.randomUUID(),
      }));
      onFilesChange([...existing, ...uploadedFiles]);
      setActiveFileId(uploadedFiles[0].id);
    } catch {
      setUploadError(messages.uploadError(MAX_CODE_VERSION_LENGTH));
    } finally {
      setIsReading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isValid && !busy) {
      onSubmit();
    }
  };

  const handleEditorKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>,
    file: CodeVersionDraftFile,
  ) => {
    if (
      event.key !== "Tab" ||
      event.shiftKey ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.nativeEvent.isComposing
    ) {
      return;
    }

    event.preventDefault();
    // insertText preserves the browser's undo history; use controlled insertion
    // when the browser does not support the command.
    if (document.execCommand("insertText", false, CODE_INDENT)) {
      return;
    }

    const { selectionStart, selectionEnd } = event.currentTarget;
    const content =
      file.content.slice(0, selectionStart) +
      CODE_INDENT +
      file.content.slice(selectionEnd);
    pendingCaret.current = {
      fileId: file.id,
      position: selectionStart + CODE_INDENT.length,
    };
    onFilesChange(
      files.map((item) =>
        item.id === file.id ? { ...item, content, isPlaceholder: false } : item,
      ),
    );
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isReading) {
          onOpenChange(nextOpen);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/80" />
        <Dialog.Content
          onOpenAutoFocus={(event) => {
            if (titleRef.current) {
              event.preventDefault();
              titleRef.current.focus();
            }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocusRef.current?.focus();
          }}
          className="fixed inset-0 z-50 m-auto flex h-fit max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-content overflow-hidden rounded-panel border border-border bg-background p-content shadow-floating focus:outline-none"
        >
          <div className="shrink-0">
            <div className="flex items-center gap-control">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-secondary text-secondary-foreground">
                <Code2 aria-hidden className="size-5" />
              </span>
              <Dialog.Title
                ref={titleRef}
                tabIndex={-1}
                className="text-title font-bold focus:outline-none"
              >
                {selectedVersion
                  ? messages.viewTitle(selectedVersion.number)
                  : messages.title(customerName)}
              </Dialog.Title>
              <Dialog.Close asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy}
                  aria-label={messages.close}
                  className="ms-auto"
                >
                  <X aria-hidden />
                </Button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="mt-2 text-label text-muted">
              {selectedVersion
                ? isCompleted
                  ? messages.viewCompletedDescription
                  : messages.viewDescription
                : messages.description}
            </Dialog.Description>
          </div>
          {selectedVersion ? (
            <SavedVersionView
              version={selectedVersion}
              isCompleted={isCompleted}
              onRevise={() => {
                focusDraftAfterRevise.current = true;
                onRevise();
              }}
            />
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-col gap-control"
            >
              <div className="flex min-h-0 flex-col gap-control overflow-y-auto p-1">
                <div className="flex flex-wrap items-center gap-1">
                  <label className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-control border border-border px-2 py-control text-label font-medium hover:bg-neutral-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
                    <Upload aria-hidden className="size-4" />
                    {isReading ? messages.uploading : messages.upload}
                    <input
                      type="file"
                      multiple
                      aria-label={messages.uploadLabel}
                      disabled={busy}
                      onChange={handleUpload}
                      className="sr-only"
                    />
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    className="!gap-1 !border-border !px-2"
                    disabled={busy || files.length >= MAX_CODE_VERSION_FILES}
                    onClick={() => {
                      const id = crypto.randomUUID();
                      onFilesChange([
                        ...files,
                        {
                          id,
                          name: messages.defaultFileName(files.length + 1),
                          content: "",
                        },
                      ]);
                      setActiveFileId(id);
                    }}
                  >
                    <Plus aria-hidden />
                    {messages.addFile}
                  </Button>
                </div>
                <Tabs.Root
                  value={activeFile?.id}
                  onValueChange={setActiveFileId}
                  dir={defaultLocale.direction}
                >
                  <Tabs.List
                    aria-label={messages.filesTabs}
                    className={fileTabsClassName}
                  >
                    {files.map((file, index) => (
                      <Tabs.Trigger
                        key={file.id}
                        ref={
                          file.id === activeFile?.id ? activeTabRef : undefined
                        }
                        value={file.id}
                        disabled={busy}
                        className={fileTabClassName}
                      >
                        <FileCode2 aria-hidden className="size-4 shrink-0" />
                        <bdi
                          dir="auto"
                          className="block translate-y-px truncate"
                        >
                          {file.name.trim()
                            ? file.name
                            : messages.fileNumber(index + 1)}
                        </bdi>
                      </Tabs.Trigger>
                    ))}
                  </Tabs.List>
                  {files.map((file, index) => (
                    <Tabs.Content
                      key={file.id}
                      value={file.id}
                      className="pt-control"
                    >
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
                              const remaining = files.filter(
                                (item) => item.id !== file.id,
                              );
                              setActiveFileId(
                                remaining[Math.min(index, remaining.length - 1)]
                                  .id,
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
                            onKeyDown={(event) =>
                              handleEditorKeyDown(event, file)
                            }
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
                {totalLength > MAX_CODE_VERSION_LENGTH && (
                  <p
                    id="code-version-too-long"
                    role="alert"
                    className="text-label text-destructive"
                  >
                    {messages.tooLong(MAX_CODE_VERSION_LENGTH)}
                  </p>
                )}
                {hasCode &&
                  totalLength <= MAX_CODE_VERSION_LENGTH &&
                  !isValid && (
                    <p role="alert" className="text-label text-destructive">
                      {hasEmptyFile
                        ? messages.emptyFiles
                        : messages.invalidFiles}
                    </p>
                  )}
                {(uploadError || error) && (
                  <p role="alert" className="text-label text-destructive">
                    {uploadError || error}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-control border-t border-border pt-control">
                <Dialog.Close asChild>
                  <Button type="button" variant="ghost" disabled={busy}>
                    {messages.cancel}
                  </Button>
                </Dialog.Close>
                <Button type="submit" disabled={!isValid || busy}>
                  <Send aria-hidden />
                  {isSubmitting ? messages.submitting : messages.submit}
                </Button>
              </div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
