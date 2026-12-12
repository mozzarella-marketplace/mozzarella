"use client";

import { useEffect, useRef, useState, type FC } from "react";
import { useRouter } from "next/navigation";
import { Tabs } from "radix-ui";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { defaultLocale } from "@/consts/locales";
import { apiRoutes, routes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import { getVisibleSchools, type SchoolSort } from "@/lib/schools/school-list";
import {
  schoolResultSchema,
  schoolAccountResultSchema,
  type AdminSchool,
  type AdminSchoolSummary,
  type SchoolAccount,
} from "@/lib/schools/schemas";
import { SchoolRoleTabs } from "./school-role-tabs";
import { useSchoolAccountBatch } from "./use-school-account-batch";
import { SchoolsList } from "./schools-list";
import { SchoolHeader } from "./school-header";
import { CreateSchoolForm } from "./create-school-form";
import { SchoolAccountPanels } from "./school-account-panels";
import { SchoolBatchControls } from "./school-batch-controls";
import { RemoveSchoolAccountDialog } from "./remove-school-account-dialog";

type SchoolOperation =
  | { kind: "school"; name: string; city: string }
  | { kind: "updateSchool"; schoolCode: string; name: string; city: string }
  | { kind: "teacher" | "student"; schoolCode: string; pendingId?: string }
  | { kind: "removeAccount"; schoolCode: string; accountId: string };

export const SchoolManagement: FC<{
  schools: AdminSchoolSummary[];
  school?: AdminSchool;
  appUrl?: string;
  teacherId?: string;
}> = ({ schools, school, appUrl, teacherId }) => {
  const router = useRouter();
  const { admin: messages } = getMessages();
  const inProgress = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [schoolQuery, setSchoolQuery] = useState("");
  const [schoolSort, setSchoolSort] = useState<SchoolSort>("default");
  const visibleSchools = getVisibleSchools(schools, schoolQuery, schoolSort);
  const [activeRole, setActiveRole] = useState<"teacher" | "student">(
    "student",
  );
  const [accountToRemove, setAccountToRemove] = useState<SchoolAccount | null>(
    null,
  );
  const managementRef = useRef<HTMLElement>(null);
  const removeTriggerRef = useRef<HTMLButtonElement>(null);
  const [name, setName] = useState(school?.name ?? "");
  const [city, setCity] = useState(school?.city ?? "");
  const [editingSchool, setEditingSchool] = useState(false);
  const schoolNameInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editingSchool) schoolNameInput.current?.focus();
  }, [editingSchool]);
  const [newAccountIds, setNewAccountIds] = useState<Set<string>>(
    () => new Set(),
  );
  const managementEndpoint = teacherId
    ? apiRoutes.teacher.school
    : apiRoutes.admin.schools;
  const {
    batch,
    batchReady,
    batchRunning,
    count,
    setCount,
    maxBatchSize,
    batchSizeSchema,
    runBatch,
    submitBatch,
    discardBatch,
  } = useSchoolAccountBatch({
    school,
    teacherId,
    activeRole,
    managementEndpoint,
    inProgress,
    setBusy,
    setError,
    setNewAccountIds,
  });

  const run = async (operation: SchoolOperation) => {
    if (inProgress.current) return;
    inProgress.current = true;
    setBusy(true);
    setError("");
    try {
      const creatingAccount =
        operation.kind === "teacher" || operation.kind === "student";
      const storageKey =
        operation.kind === "school"
          ? `mozzarella-school-request:${encodeURIComponent(operation.name)}:${encodeURIComponent(operation.city)}`
          : creatingAccount
            ? `mozzarella-${operation.kind}-request:${operation.schoolCode}`
            : null;
      const requestId = storageKey
        ? ((creatingAccount ? operation.pendingId : undefined) ??
          sessionStorage.getItem(storageKey) ??
          crypto.randomUUID())
        : undefined;
      if (storageKey && requestId)
        sessionStorage.setItem(storageKey, requestId);
      const payload = creatingAccount
        ? { kind: operation.kind, schoolCode: operation.schoolCode }
        : operation;
      const response = await fetch(managementEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          ...(requestId ? { requestId } : {}),
        }),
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
      if (operation.kind === "school" || operation.kind === "updateSchool") {
        const result = schoolResultSchema.parse(body);
        if (storageKey) sessionStorage.removeItem(storageKey);
        if (operation.kind === "school")
          router.push(routes.school(result.schoolCode));
        setEditingSchool(false);
      } else if (creatingAccount) {
        const result = schoolAccountResultSchema.parse(body);
        if (
          result.id !== requestId ||
          result.schoolCode !== operation.schoolCode
        )
          throw new Error("Invalid account response");
        setNewAccountIds((previous) => new Set(previous).add(result.id));
        if (storageKey) sessionStorage.removeItem(storageKey);
      } else {
        z.object({ success: z.literal(true) }).parse(body);
        removeTriggerRef.current = null;
        setAccountToRemove(null);
      }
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
      ref={managementRef}
      tabIndex={-1}
      aria-labelledby={school ? undefined : "schools-heading"}
      aria-label={school ? messages.manageSchool : undefined}
      aria-busy={busy}
      className="flex w-full flex-col gap-section"
    >
      {error && !accountToRemove && (
        <p role="alert" className="text-body text-destructive">
          {error}
        </p>
      )}
      {school && (
        <SchoolHeader
          school={school}
          name={name}
          city={city}
          editingSchool={editingSchool}
          busy={busy}
          schoolNameInput={schoolNameInput}
          setName={setName}
          setCity={setCity}
          setEditingSchool={setEditingSchool}
          onSave={() =>
            void run({
              kind: "updateSchool",
              schoolCode: school.schoolCode,
              name,
              city,
            })
          }
        />
      )}
      {!school && (
        <CreateSchoolForm
          name={name}
          city={city}
          busy={busy}
          setName={setName}
          setCity={setCity}
          onCreate={() => void run({ kind: "school", name, city })}
        />
      )}
      {!school ? (
        <SchoolsList
          schools={schools}
          visibleSchools={visibleSchools}
          schoolQuery={schoolQuery}
          setSchoolQuery={setSchoolQuery}
          schoolSort={schoolSort}
          setSchoolSort={setSchoolSort}
        />
      ) : (
        <>
          <Tabs.Root
            value={activeRole}
            onValueChange={(value) => {
              if (value === "teacher" || value === "student") {
                setActiveRole(value);
                setCount("1");
              }
            }}
            dir={defaultLocale.direction}
            className="flex flex-col gap-content"
          >
            <SchoolRoleTabs
              school={school}
              activeRole={activeRole}
              appUrl={appUrl}
            />
            <SchoolBatchControls
              activeRole={activeRole}
              count={count}
              setCount={setCount}
              maxBatchSize={maxBatchSize}
              busy={busy}
              batchReady={batchReady}
              batchRunning={batchRunning}
              batch={batch}
              isCountValid={batchSizeSchema.safeParse(Number(count)).success}
              submitBatch={submitBatch}
              runBatch={runBatch}
              discardBatch={discardBatch}
            />
            {(["teacher", "student"] as const).flatMap((role) =>
              school[role === "teacher" ? "pendingTeachers" : "pendingStudents"]
                .filter((pending) => !batch?.requests.includes(pending.id))
                .map((pending) => (
                  <Card key={pending.id}>
                    <p>
                      {role === "teacher"
                        ? messages.pendingTeacher
                        : messages.pendingStudent}
                    </p>
                    <Button
                      type="button"
                      disabled={busy || batch !== null}
                      onClick={() =>
                        void run({
                          kind: role,
                          schoolCode: school.schoolCode,
                          pendingId: pending.id,
                        })
                      }
                    >
                      {role === "teacher"
                        ? messages.retryTeacher
                        : messages.retryStudent}
                    </Button>
                  </Card>
                )),
            )}
            <SchoolAccountPanels
              school={school}
              appUrl={appUrl}
              teacherId={teacherId}
              busy={busy}
              newAccountIds={newAccountIds}
              onCopied={(id) =>
                setNewAccountIds((previous) => {
                  const next = new Set(previous);
                  next.delete(id);
                  return next;
                })
              }
              onRemoveAccount={(trigger, account) => {
                removeTriggerRef.current = trigger;
                setError("");
                setAccountToRemove(account);
              }}
            />
          </Tabs.Root>
          <RemoveSchoolAccountDialog
            accountToRemove={accountToRemove}
            inProgress={inProgress}
            busy={busy}
            error={error}
            removeTriggerRef={removeTriggerRef}
            managementRef={managementRef}
            onClose={() => setAccountToRemove(null)}
            onRemove={(id) =>
              void run({
                kind: "removeAccount",
                schoolCode: school.schoolCode,
                accountId: id,
              })
            }
          />
        </>
      )}
    </section>
  );
};
