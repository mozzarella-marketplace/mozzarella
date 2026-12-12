"use client";

import { GraduationCap, Presentation } from "lucide-react";
import { useEffect, useRef, useState, type FC, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Tabs } from "radix-ui";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { defaultLocale } from "@/consts/locales";
import {
  MAX_ACCOUNT_BATCH_SIZE,
  MAX_ADMIN_ACCOUNT_BATCH_SIZE,
} from "@/consts/schools-management";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import { getVisibleSchools, type SchoolSort } from "@/lib/schools/school-list";
import {
  adminAccountBatchSizeSchema,
  accountBatchSizeSchema,
  restoreSchoolAccountBatch,
  runAccountBatch,
  schoolAccountBatchSchema,
} from "@/lib/schools/account-batch";
import {
  schoolResultSchema,
  schoolAccountResultSchema,
  type AdminSchool,
  type AdminSchoolSummary,
  type SchoolAccount,
} from "@/lib/schools/schemas";
import { SchoolExports } from "./school-exports";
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
  const [batchRunning, setBatchRunning] = useState(false);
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
  const [batch, setBatch] = useState<z.infer<
    typeof schoolAccountBatchSchema
  > | null>(null);
  const [batchReady, setBatchReady] = useState(false);
  const [count, setCount] = useState("1");
  const mounted = useRef(false);
  const managementEndpoint = teacherId
    ? "/api/teacher/school"
    : "/api/admin/schools";
  const maxBatchSize = teacherId
    ? MAX_ACCOUNT_BATCH_SIZE
    : MAX_ADMIN_ACCOUNT_BATCH_SIZE;
  const batchSizeSchema = teacherId
    ? accountBatchSizeSchema
    : adminAccountBatchSizeSchema;
  const batchStorageKey = school
    ? teacherId
      ? `mozzarella-teacher-account-batch:${teacherId}:${school.schoolCode}`
      : `mozzarella-admin-account-batch:${school.schoolCode}`
    : null;
  const legacyBatchStorageKey =
    teacherId && school
      ? `mozzarella-student-batch:${teacherId}:${school.schoolCode}`
      : undefined;

  useEffect(() => {
    mounted.current = true;
    if (batchStorageKey) {
      try {
        setBatch(
          restoreSchoolAccountBatch(
            sessionStorage,
            batchStorageKey,
            legacyBatchStorageKey,
          ),
        );
        setBatchReady(true);
      } catch {
        setBatchReady(false);
        setError(messages.batchStorageFailure);
      }
    }
    return () => {
      mounted.current = false;
    };
  }, [batchStorageKey, legacyBatchStorageKey, messages.batchStorageFailure]);

  const runBatch = async (role: "teacher" | "student", requests: string[]) => {
    if (
      inProgress.current ||
      !batchReady ||
      !batchStorageKey ||
      !school ||
      requests.length === 0
    )
      return;
    inProgress.current = true;
    setBusy(true);
    setBatchRunning(true);
    setError("");
    let shouldRefresh = false;
    try {
      const outcome = await runAccountBatch(requests, {
        persist: (remaining) => {
          if (remaining.length) {
            sessionStorage.setItem(
              batchStorageKey,
              JSON.stringify({ role, requests: remaining }),
            );
          } else {
            sessionStorage.removeItem(batchStorageKey);
          }
        },
        onProgress: (remaining) =>
          setBatch(remaining.length ? { role, requests: remaining } : null),
        isActive: () => mounted.current,
        createAccount: async (requestId) => {
          const response = await fetch(managementEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              kind: role,
              schoolCode: school.schoolCode,
              requestId,
            }),
          });
          const body: unknown = await response.json();
          if (!response.ok) {
            const failure = z.object({ error: z.string() }).safeParse(body);
            return {
              status: response.status,
              message: getRequestErrorMessage(
                response.status,
                failure.success ? failure.data.error : messages.retryFailure,
              ),
            };
          }
          const result = schoolAccountResultSchema.parse(body);
          if (
            result.id !== requestId ||
            result.schoolCode !== school.schoolCode
          )
            throw new Error("Invalid account response");
          const previousRequestKey = `mozzarella-${role}-request:${school.schoolCode}`;
          if (sessionStorage.getItem(previousRequestKey) === requestId)
            sessionStorage.removeItem(previousRequestKey);
          if (mounted.current)
            setNewAccountIds((previous) => new Set(previous).add(result.id));
          shouldRefresh = true;
          return null;
        },
      });
      if (mounted.current && outcome.kind === "failure") {
        setError(outcome.message);
        shouldRefresh = shouldRefresh || outcome.status !== 401;
      } else if (mounted.current && outcome.kind === "storage_failure") {
        setError(messages.batchStorageFailure);
      }
    } catch {
      if (mounted.current) {
        setError(messages.retryFailure);
        shouldRefresh = true;
      }
    } finally {
      inProgress.current = false;
      if (mounted.current) {
        setBusy(false);
        setBatchRunning(false);
        if (shouldRefresh) router.refresh();
      }
    }
  };

  const submitBatch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const quantity = Number(count);
    if (!batchSizeSchema.safeParse(quantity).success || batch || !school)
      return;
    let previousRequest: string | null;
    try {
      previousRequest = sessionStorage.getItem(
        `mozzarella-${activeRole}-request:${school.schoolCode}`,
      );
      if (previousRequest) z.uuid().parse(previousRequest);
    } catch {
      setError(messages.batchStorageFailure);
      return;
    }
    setCount("1");
    void runBatch(
      activeRole,
      Array.from({ length: quantity }, (_, index) =>
        index === 0 && previousRequest ? previousRequest : crypto.randomUUID(),
      ),
    );
  };

  const discardBatch = () => {
    if (!batchStorageKey || !window.confirm(messages.discardBatchConfirm))
      return;
    try {
      sessionStorage.removeItem(batchStorageKey);
    } catch {
      setError(messages.batchStorageFailure);
      return;
    }
    setBatch(null);
    setError("");
    router.refresh();
  };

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
          router.push(`/admin/schools/${result.schoolCode}`);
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
            <div className="flex flex-wrap items-start justify-between gap-control">
              <Tabs.List
                aria-label={messages.role}
                className="flex max-w-full flex-nowrap gap-2 overflow-x-auto rounded-control bg-neutral-soft p-1"
              >
                {(["teacher", "student"] as const).map((role) => {
                  const isTeacher = role === "teacher";
                  const RoleIcon = isTeacher ? Presentation : GraduationCap;
                  const accountCount = school.accounts.filter(
                    (account) => account.role === role,
                  ).length;
                  return (
                    <Tabs.Trigger key={role} value={role} asChild>
                      <Button
                        type="button"
                        variant={activeRole === role ? "default" : "ghost"}
                        className={
                          activeRole === role
                            ? undefined
                            : "hover:bg-background"
                        }
                      >
                        <RoleIcon aria-hidden="true" />
                        {isTeacher
                          ? messages.teacherCount(accountCount)
                          : messages.studentCount(accountCount)}
                      </Button>
                    </Tabs.Trigger>
                  );
                })}
              </Tabs.List>
              <SchoolExports
                school={school}
                role={activeRole}
                appUrl={appUrl}
              />
            </div>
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
