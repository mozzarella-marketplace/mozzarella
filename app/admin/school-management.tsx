"use client";

import { useRef, useState, type FC } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import {
  schoolResultSchema,
  teacherResultSchema,
  type AdminSchool,
} from "@/lib/schools/schemas";

export const SchoolManagement: FC<{ schools: AdminSchool[] }> = ({
  schools,
}) => {
  const router = useRouter();
  const { admin: messages, login } = getMessages();
  const inProgress = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    schoolCode: string;
    personalCode?: string;
  } | null>(null);

  const create = async (schoolCode?: string, pendingId?: string) => {
    if (inProgress.current) return;
    inProgress.current = true;
    setBusy(true);
    setError("");
    setResult(null);
    const storageKey = schoolCode
      ? `mozzarella-teacher-request:${schoolCode}`
      : "mozzarella-school-request";

    try {
      const requestId =
        pendingId ?? sessionStorage.getItem(storageKey) ?? crypto.randomUUID();
      sessionStorage.setItem(storageKey, requestId);
      const response = await fetch("/api/admin/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          schoolCode
            ? { kind: "teacher", requestId, schoolCode }
            : { kind: "school", requestId },
        ),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const failure = z.object({ error: z.string() }).safeParse(body);
        setError(
          getRequestErrorMessage(
            response.status,
            failure.success ? failure.data.error : messages.retryFailure,
          ),
        );
        if (response.status !== 401) router.refresh();
        return;
      }
      const parsed = (
        schoolCode ? teacherResultSchema : schoolResultSchema
      ).safeParse(body);
      if (!parsed.success) throw new Error("Invalid management response");
      setResult(parsed.data);
      sessionStorage.removeItem(storageKey);
      router.refresh();
    } catch {
      setError(messages.retryFailure);
    } finally {
      inProgress.current = false;
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby="schools-heading"
      aria-busy={busy}
      className="flex w-full flex-col gap-section"
    >
      <div className="flex flex-wrap items-center justify-between gap-content">
        <h2 id="schools-heading" className="text-title font-bold">
          {messages.schools}
        </h2>
        <Button disabled={busy} onClick={() => void create()}>
          {busy ? messages.working : messages.createSchool}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-body text-destructive">
          {error}
        </p>
      )}
      {result && (
        <Card
          className="flex flex-col gap-control border-success bg-success-soft"
          role="status"
        >
          <h3 className="text-title font-semibold">
            {result.personalCode
              ? messages.teacherCreated
              : messages.schoolCreated}
          </h3>
          <p>
            {login.form.schoolCode}:{" "}
            <bdi className="font-bold">{result.schoolCode}</bdi>
          </p>
          {result.personalCode && (
            <>
              <p>
                {login.form.personalCode}:{" "}
                <bdi className="font-bold">{result.personalCode}</bdi>
              </p>
              <p className="text-caption">{messages.distributionHint}</p>
            </>
          )}
        </Card>
      )}
      {schools.length === 0 && (
        <p className="text-muted">{messages.noSchools}</p>
      )}
      <div className="grid gap-content content:grid-cols-2">
        {schools.map((school) => (
          <Card key={school.id} className="flex flex-col gap-content">
            <h3 className="text-title font-bold">
              {login.form.schoolCode}: <bdi>{school.schoolCode}</bdi>
            </h3>
            <h4 className="font-semibold">{messages.teachers}</h4>
            {school.teachers.length === 0 && (
              <p className="text-muted">{messages.noTeachers}</p>
            )}
            <ul className="flex flex-col gap-control">
              {school.teachers.map((teacher) => (
                <li
                  key={teacher.id}
                  className="rounded-control bg-neutral-soft p-content"
                >
                  {login.form.personalCode}:{" "}
                  <bdi className="font-semibold">{teacher.personalCode}</bdi>
                </li>
              ))}
            </ul>
            {school.teachers.length > 0 && (
              <p className="text-caption text-muted">
                {messages.distributionHint}
              </p>
            )}
            {school.pendingTeachers.map((pending) => (
              <div
                key={pending.id}
                className="flex flex-col gap-control rounded-control border border-border p-content"
              >
                <p className="text-caption">{messages.pendingTeacher}</p>
                <Button
                  disabled={busy}
                  onClick={() => void create(school.schoolCode, pending.id)}
                >
                  {messages.retryTeacher}
                </Button>
              </div>
            ))}
            <Button
              disabled={busy}
              onClick={() => void create(school.schoolCode)}
            >
              {messages.createTeacher}
            </Button>
          </Card>
        ))}
      </div>
    </section>
  );
};
