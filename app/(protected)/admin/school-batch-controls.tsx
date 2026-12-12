"use client";

import type { Dispatch, FC, FormEvent, SetStateAction } from "react";
import { GraduationCap, LoaderCircle, Plus, Presentation } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getMessages } from "@/lib/i18n/messages";
import { schoolAccountBatchSchema } from "@/lib/schools/account-batch";

export const SchoolBatchControls: FC<{
  activeRole: "teacher" | "student";
  count: string;
  setCount: Dispatch<SetStateAction<string>>;
  maxBatchSize: number;
  busy: boolean;
  batchReady: boolean;
  batchRunning: boolean;
  batch: z.infer<typeof schoolAccountBatchSchema> | null;
  isCountValid: boolean;
  submitBatch: (event: FormEvent<HTMLFormElement>) => void;
  runBatch: (role: "teacher" | "student", requests: string[]) => Promise<void>;
  discardBatch: () => void;
}> = ({
  activeRole,
  count,
  setCount,
  maxBatchSize,
  busy,
  batchReady,
  batchRunning,
  batch,
  isCountValid,
  submitBatch,
  runBatch,
  discardBatch,
}) => {
  const { admin: messages } = getMessages();
  return (
    <>
      <form
        onSubmit={submitBatch}
        className="flex flex-col gap-content rounded-panel border border-border bg-background p-content shadow-panel content:flex-row content:items-center content:justify-between"
      >
        <div className="flex min-w-0 items-start gap-control">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-tile bg-secondary text-secondary-foreground">
            {activeRole === "teacher" ? (
              <Presentation className="size-6" aria-hidden="true" />
            ) : (
              <GraduationCap className="size-6" aria-hidden="true" />
            )}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-title font-bold">
              {activeRole === "teacher"
                ? messages.createTeachers
                : messages.createStudents}
            </h2>
            <p className="text-label text-muted">
              {messages.createAccountsDescription}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-control content:flex-row content:items-center">
          <Input
            id="account-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={maxBatchSize}
            step={1}
            value={count}
            onChange={(event) =>
              setCount(
                event.target.valueAsNumber > maxBatchSize
                  ? String(maxBatchSize)
                  : event.target.value,
              )
            }
            aria-label={messages.accountCount}
            aria-description={messages.accountCountHint(maxBatchSize)}
            className="h-12 w-full text-center content:w-24"
            disabled={busy || !batchReady || batch !== null}
            required
          />
          <Button
            type="submit"
            className="min-h-12 whitespace-normal"
            aria-busy={batchRunning}
            disabled={busy || !batchReady || batch !== null || !isCountValid}
          >
            {batchRunning ? (
              <LoaderCircle
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            ) : (
              <Plus aria-hidden="true" />
            )}
            {batchRunning
              ? batch
                ? messages.batchRemaining(batch.role, batch.requests.length)
                : messages.working
              : activeRole === "teacher"
                ? messages.addTeachers
                : messages.addStudents}
          </Button>
        </div>
      </form>
      {batch && !batchRunning && (
        <div className="flex flex-wrap items-center gap-control" role="status">
          <p>{messages.batchRemaining(batch.role, batch.requests.length)}</p>
          <Button
            type="button"
            disabled={!batchReady || busy}
            onClick={() => void runBatch(batch.role, batch.requests)}
          >
            {messages.resumeBatch}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={!batchReady || busy}
            onClick={discardBatch}
          >
            {messages.discardBatch}
          </Button>
        </div>
      )}
    </>
  );
};
