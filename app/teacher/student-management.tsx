"use client";

import { useEffect, useRef, useState, type FC, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MAX_STUDENT_BATCH_SIZE } from "@/consts/schools-management";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import { getMessages } from "@/lib/i18n/messages";
import { teacherResultSchema } from "@/lib/schools/schemas";
import {
  runStudentBatch,
  studentBatchQueueSchema,
  studentBatchSizeSchema,
} from "@/lib/schools/student-batch";

const failureSchema = z.object({ error: z.string() });

export const StudentManagement: FC<{
  teacherId: string;
  schoolCode: string;
  students: { id: string; personalCode: string }[];
  pendingStudents: { id: string }[];
}> = ({ teacherId, schoolCode, students, pendingStudents }) => {
  const { teacher: messages, login } = getMessages();
  const router = useRouter();
  const storageKey = `mozzarella-student-batch:${teacherId}:${schoolCode}`;
  const [count, setCount] = useState("1");
  const [queue, setQueue] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inProgress = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    try {
      const stored = sessionStorage.getItem(storageKey);
      if (stored) {
        const parsed = studentBatchQueueSchema.safeParse(JSON.parse(stored));
        if (!parsed.success) throw new Error("Invalid saved batch");
        setQueue(parsed.data);
      }
      setReady(true);
    } catch {
      setError(messages.storageFailure);
    }
    return () => {
      mounted.current = false;
    };
  }, [storageKey, messages.storageFailure]);

  const run = async (requests: string[]) => {
    if (inProgress.current || !ready || requests.length === 0) return;
    inProgress.current = true;
    setBusy(true);
    setError("");
    let shouldRefresh = false;
    try {
      const outcome = await runStudentBatch(requests, {
        persist: (next) => {
          if (next.length) {
            sessionStorage.setItem(storageKey, JSON.stringify(next));
          } else {
            sessionStorage.removeItem(storageKey);
          }
        },
        onProgress: setQueue,
        isActive: () => mounted.current,
        createStudent: async (requestId) => {
          const response = await fetch("/api/teacher/students", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ requestId }),
          });
          const body: unknown = await response.json();
          if (!response.ok) {
            const failure = failureSchema.safeParse(body);
            return {
              status: response.status,
              message: getRequestErrorMessage(
                response.status,
                failure.success ? failure.data.error : messages.retryFailure,
              ),
            };
          }
          const result = teacherResultSchema.safeParse(body);
          if (
            !result.success ||
            result.data.id !== requestId ||
            result.data.schoolCode !== schoolCode
          ) {
            throw new Error("Invalid student creation response");
          }
          shouldRefresh = true;
          return null;
        },
      });
      if (mounted.current && outcome.kind === "failure") {
        setError(outcome.message);
        shouldRefresh = outcome.status !== 401;
      } else if (mounted.current && outcome.kind === "storage_failure") {
        setError(messages.storageFailure);
      }
    } catch {
      if (mounted.current) setError(messages.retryFailure);
    } finally {
      inProgress.current = false;
      if (mounted.current) {
        setBusy(false);
        if (shouldRefresh) router.refresh();
      }
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const quantity = Number(count);
    if (!studentBatchSizeSchema.safeParse(quantity).success || queue.length) {
      return;
    }
    void run(Array.from({ length: quantity }, () => crypto.randomUUID()));
  };

  const discard = () => {
    if (!window.confirm(messages.discardConfirm)) return;
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      setError(messages.storageFailure);
      return;
    }
    setQueue([]);
    setError("");
    router.refresh();
  };

  return (
    <section
      aria-labelledby="students-heading"
      aria-busy={busy}
      className="flex flex-col gap-section"
    >
      <h2 id="students-heading" className="text-title font-bold">
        {messages.students}
      </h2>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-control">
        <div className="flex flex-col gap-1">
          <label htmlFor="student-count" className="font-medium">
            {messages.count}
          </label>
          <Input
            id="student-count"
            type="number"
            min={1}
            max={MAX_STUDENT_BATCH_SIZE}
            step={1}
            value={count}
            onChange={(event) => setCount(event.target.value)}
            aria-describedby="student-count-hint"
            disabled={!ready || busy || queue.length > 0}
          />
          <p id="student-count-hint" className="text-caption text-muted">
            {messages.countHint}
          </p>
        </div>
        <Button type="submit" disabled={!ready || busy || queue.length > 0}>
          {busy ? messages.working : messages.create}
        </Button>
      </form>
      {queue.length > 0 && (
        <div className="flex flex-wrap items-center gap-control" role="status">
          <p>{messages.remaining(queue.length)}</p>
          <Button
            type="button"
            disabled={!ready || busy}
            onClick={() => void run(queue)}
          >
            {messages.resume}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={!ready || busy}
            onClick={discard}
          >
            {messages.discard}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {pendingStudents
        .filter(({ id }) => !queue.includes(id))
        .map(({ id }) => (
          <Card key={id} className="flex flex-wrap items-center gap-control">
            <p>{messages.pending}</p>
            <Button
              type="button"
              disabled={!ready || busy || queue.length > 0}
              onClick={() => void run([id])}
            >
              {messages.retry}
            </Button>
          </Card>
        ))}
      {students.length === 0 ? (
        <p className="text-muted">{messages.noStudents}</p>
      ) : (
        <>
          <p className="text-caption text-muted">{messages.distributionHint}</p>
          <ul className="grid gap-control content:grid-cols-2">
            {students.map((student) => (
              <li
                key={student.id}
                className="rounded-control bg-neutral-soft p-content"
              >
                {login.form.personalCode}:{" "}
                <bdi className="font-semibold">{student.personalCode}</bdi>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};
