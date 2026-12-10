"use client";

import {
  ArrowDownWideNarrow,
  Check,
  ChevronDown,
  ChevronLeft,
  GraduationCap,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  Presentation,
  Search,
  School,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FC, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Dialog, Tabs } from "radix-ui";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CopyLoginDetails } from "@/components/copy-login-details";
import { Input } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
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
  const { admin: messages, login } = getMessages();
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
        <header className="flex flex-col gap-content rounded-panel border border-border bg-background bg-linear-to-br from-secondary/60 to-background p-content shadow-panel content:flex-row content:items-center rtl:bg-linear-to-bl">
          <div className="flex min-w-0 flex-1 items-start gap-control">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-tile bg-accent-soft text-accent-foreground">
              <School aria-hidden="true" className="size-6" />
            </span>
            <form
              id="school-details"
              className="flex min-w-0 items-start gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (editingSchool)
                  void run({
                    kind: "updateSchool",
                    schoolCode: school.schoolCode,
                    name,
                    city,
                  });
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && !busy) setEditingSchool(false);
              }}
            >
              <div className="flex min-w-0 flex-col">
                <h1 className="relative text-heading font-extrabold">
                  {editingSchool ? (
                    <span className="invisible block truncate" aria-hidden>
                      {name || school.name}
                    </span>
                  ) : (
                    <Tooltip content={school.name}>
                      <span
                        tabIndex={0}
                        className="block truncate focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        {school.name}
                      </span>
                    </Tooltip>
                  )}
                  {editingSchool && (
                    <Input
                      variant="inline"
                      ref={schoolNameInput}
                      aria-label={messages.schoolName}
                      className="absolute inset-0 h-full text-heading font-extrabold"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      maxLength={100}
                      required
                      disabled={busy}
                    />
                  )}
                </h1>
                <div className="relative text-muted">
                  {editingSchool ? (
                    <p className="invisible truncate" aria-hidden>
                      {city || school.city}
                    </p>
                  ) : (
                    <Tooltip content={school.city}>
                      <p
                        tabIndex={0}
                        className="truncate focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        {school.city}
                      </p>
                    </Tooltip>
                  )}
                  {editingSchool && (
                    <Input
                      variant="inline"
                      aria-label={messages.schoolCity}
                      className="absolute inset-0 h-full text-muted"
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      maxLength={100}
                      required
                      disabled={busy}
                    />
                  )}
                </div>
              </div>
              <div className="grid shrink-0 grid-cols-2 gap-1">
                {/* Distinct keys prevent the edit click from submitting the newly shown save button. */}
                {editingSchool ? (
                  <>
                    <Tooltip key="save-school" content={messages.saveSchool}>
                      <Button
                        type="submit"
                        form="school-details"
                        variant="ghost"
                        size="icon-sm"
                        disabled={busy}
                        aria-label={messages.saveSchool}
                      >
                        <Check aria-hidden="true" />
                      </Button>
                    </Tooltip>
                    <Tooltip key="cancel-school" content={messages.cancel}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={busy}
                        aria-label={messages.cancel}
                        onClick={() => setEditingSchool(false)}
                      >
                        <X aria-hidden="true" />
                      </Button>
                    </Tooltip>
                  </>
                ) : (
                  <Tooltip key="edit-school" content={messages.editSchool}>
                    <Button
                      type="button"
                      className="col-start-1"
                      variant="ghost"
                      size="icon-sm"
                      disabled={busy}
                      aria-label={messages.editSchool}
                      onClick={() => {
                        setName(school.name);
                        setCity(school.city);
                        setEditingSchool(true);
                      }}
                    >
                      <Pencil aria-hidden="true" />
                    </Button>
                  </Tooltip>
                )}
              </div>
            </form>
          </div>
          <div className="ms-auto flex shrink-0 flex-col items-end gap-1">
            <span className="text-caption text-muted">
              {login.form.schoolCode}
            </span>
            <bdi className="text-heading font-extrabold tracking-widest text-primary">
              {school.schoolCode}
            </bdi>
          </div>
        </header>
      )}
      {!school && (
        <form
          className="overflow-hidden rounded-panel border border-border bg-background shadow-panel content:grid content:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            void run({ kind: "school", name, city });
          }}
        >
          <div className="flex flex-col items-start gap-content bg-secondary p-content content:p-section">
            <span className="flex size-12 items-center justify-center rounded-tile bg-background text-secondary-foreground shadow-panel">
              <School aria-hidden="true" className="size-6" />
            </span>
            <div className="flex flex-col gap-2">
              <h2 className="text-heading font-extrabold">
                {messages.newSchool}
              </h2>
              <p className="text-muted">{messages.newSchoolDescription}</p>
            </div>
          </div>
          <div className="flex flex-col gap-section p-content content:col-span-2 content:p-section">
            <div className="grid gap-content content:grid-cols-2">
              <label
                htmlFor="school-name"
                className="flex flex-col gap-2 text-label font-semibold"
              >
                {messages.schoolName}
                <Input
                  id="school-name"
                  className="h-12"
                  placeholder={messages.schoolNamePlaceholder}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  required
                  disabled={busy}
                />
              </label>
              <label
                htmlFor="school-city"
                className="flex flex-col gap-2 text-label font-semibold"
              >
                {messages.schoolCity}
                <Input
                  id="school-city"
                  className="h-12"
                  placeholder={messages.schoolCityPlaceholder}
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  maxLength={100}
                  required
                  disabled={busy}
                />
              </label>
            </div>
            <div className="flex flex-col items-start gap-control border-t border-border pt-content content:flex-row content:items-center content:justify-between">
              <p className="text-label text-muted">
                {messages.newSchoolNextStep}
              </p>
              <Button
                type="submit"
                disabled={busy}
                className="w-full content:w-auto"
              >
                <Plus aria-hidden="true" />
                {busy ? messages.working : messages.createSchool}
              </Button>
            </div>
          </div>
        </form>
      )}
      {!school ? (
        <div className="flex flex-col gap-content">
          <h2 id="schools-heading" className="sr-only">
            {messages.schools}
          </h2>
          {schools.length === 0 ? (
            <Card>
              <p>{messages.noSchools}</p>
            </Card>
          ) : (
            <>
              <div className="flex flex-col gap-content rounded-panel border border-border bg-background p-content shadow-panel content:flex-row content:items-end">
                <div className="relative min-w-0 flex-1">
                  <label htmlFor="school-search" className="sr-only">
                    {messages.schoolSearch}
                  </label>
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 start-4 my-auto size-5 text-muted"
                  />
                  <Input
                    id="school-search"
                    type="search"
                    className="h-12 ps-11"
                    placeholder={messages.schoolSearchPlaceholder}
                    value={schoolQuery}
                    onChange={(event) => setSchoolQuery(event.target.value)}
                  />
                </div>
                <div className="relative min-w-0 content:w-56">
                  <label htmlFor="school-sort" className="sr-only">
                    {messages.schoolSort}
                  </label>
                  <ArrowDownWideNarrow
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-secondary-foreground"
                  />
                  <select
                    id="school-sort"
                    value={schoolSort}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (
                        value === "default" ||
                        value === "name" ||
                        value === "city" ||
                        value === "teacherCount" ||
                        value === "studentCount"
                      )
                        setSchoolSort(value);
                    }}
                    className="h-12 w-full cursor-pointer appearance-none rounded-control border border-border bg-secondary ps-10 pe-10 text-label font-semibold text-secondary-foreground hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <option value="default">
                      {messages.schoolSortDefault}
                    </option>
                    <option value="name">{messages.schoolSortName}</option>
                    <option value="city">{messages.schoolSortCity}</option>
                    <option value="teacherCount">
                      {messages.schoolSortTeachers}
                    </option>
                    <option value="studentCount">
                      {messages.schoolSortStudents}
                    </option>
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 end-3 my-auto size-4 text-secondary-foreground"
                  />
                </div>
              </div>
              {visibleSchools.length === 0 ? (
                <p
                  role="status"
                  className="rounded-panel border border-border bg-background p-content text-muted"
                >
                  {messages.noSchoolsMatch}
                </p>
              ) : (
                <div className="grid gap-content content:grid-cols-2">
                  {visibleSchools.map((summary) => (
                    <Link
                      key={summary.id}
                      href={`/admin/schools/${summary.schoolCode}`}
                      className="group min-w-0 rounded-panel outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <div className="flex h-full flex-col gap-control rounded-panel border border-border bg-background p-content shadow-panel transition-colors duration-standard group-hover:border-primary group-hover:bg-secondary/40 motion-reduce:transition-none">
                        <div className="flex min-w-0 items-start gap-control">
                          <span className="flex size-12 shrink-0 items-center justify-center rounded-tile bg-secondary text-secondary-foreground">
                            <School className="size-6" aria-hidden="true" />
                          </span>
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <h3 className="text-title font-bold break-words">
                              {summary.name}
                            </h3>
                            <p className="flex items-start gap-1 text-label text-muted">
                              <MapPin
                                className="mt-1 size-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="min-w-0 break-words">
                                {summary.city}
                              </span>
                            </p>
                          </div>
                          <span className="shrink-0 rounded-control bg-neutral-soft px-control py-1 text-label text-muted">
                            {login.form.schoolCode}:{" "}
                            <bdi className="font-bold text-foreground">
                              {summary.schoolCode}
                            </bdi>
                          </span>
                        </div>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-control border-t border-border pt-control">
                          <div className="flex flex-wrap gap-control text-label text-muted">
                            <span className="inline-flex items-center gap-1">
                              <Presentation
                                className="size-4"
                                aria-hidden="true"
                              />
                              {messages.teacherCount(summary.teacherCount)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <GraduationCap
                                className="size-4"
                                aria-hidden="true"
                              />
                              {messages.studentCount(summary.studentCount)}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 text-label font-bold text-secondary-foreground">
                            {messages.manageSchool}
                            <ChevronLeft
                              aria-hidden="true"
                              className="size-4 ltr:rotate-180"
                            />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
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
              <SchoolExports school={school} role={activeRole} />
            </div>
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
                  disabled={
                    busy ||
                    !batchReady ||
                    batch !== null ||
                    !batchSizeSchema.safeParse(Number(count)).success
                  }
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
                      ? messages.batchRemaining(
                          batch.role,
                          batch.requests.length,
                        )
                      : messages.working
                    : activeRole === "teacher"
                      ? Number(count) === 1
                        ? messages.createTeacher
                        : messages.createTeachers
                      : Number(count) === 1
                        ? messages.createStudent
                        : messages.createStudents}
                </Button>
              </div>
            </form>
            {batch && !batchRunning && (
              <div
                className="flex flex-wrap items-center gap-control"
                role="status"
              >
                <p>
                  {messages.batchRemaining(batch.role, batch.requests.length)}
                </p>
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
            {(["teacher", "student"] as const).map((role) => {
              const isTeacher = role === "teacher";
              const RoleIcon = isTeacher ? Presentation : GraduationCap;
              const accounts = school.accounts.filter(
                (account) => account.role === role,
              );
              return (
                <Tabs.Content key={role} value={role} className="min-w-0">
                  {accounts.length === 0 ? (
                    <p className="text-label text-muted">
                      {isTeacher ? messages.noTeachers : messages.noStudents}
                    </p>
                  ) : (
                    <ul className="grid gap-control content:grid-cols-3">
                      {accounts.map((account) => (
                        <li
                          key={account.id}
                          className={`group/card relative flex min-w-0 flex-col gap-control rounded-panel border bg-background p-content transition-[border-color,box-shadow,translate] duration-standard ease-standard hover:border-primary/40 hover:shadow-panel active:translate-y-0 motion-safe:hover:-translate-y-px motion-reduce:transition-none ${newAccountIds.has(account.id) ? "border-primary" : "border-border"}`}
                        >
                          <CopyLoginDetails
                            {...account}
                            appUrl={appUrl}
                            onCopied={() =>
                              setNewAccountIds((previous) => {
                                const next = new Set(previous);
                                next.delete(account.id);
                                return next;
                              })
                            }
                          />
                          <div className="flex min-h-8 items-center justify-between gap-control">
                            <span className="flex items-center gap-2 text-caption text-muted">
                              <RoleIcon className="size-4" aria-hidden="true" />
                              <span>
                                {isTeacher
                                  ? messages.teacherRole
                                  : messages.studentRole}
                              </span>
                              {newAccountIds.has(account.id) && (
                                <span className="rounded-control bg-secondary px-2 py-1 font-semibold text-secondary-foreground">
                                  {messages.newAccount}
                                </span>
                              )}
                              {account.id === teacherId && (
                                <span className="rounded-control bg-secondary px-2 py-1 font-semibold text-secondary-foreground">
                                  {messages.self}
                                </span>
                              )}
                            </span>
                            {account.id !== teacherId && (
                              <Tooltip
                                content={
                                  messages.removeAccountByRole[account.role]
                                }
                              >
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  disabled={busy}
                                  className="relative z-20 text-destructive"
                                  aria-label={`${messages.removeAccountByRole[account.role]}: ${account.personalCode}`}
                                  aria-haspopup="dialog"
                                  onClick={(event) => {
                                    removeTriggerRef.current =
                                      event.currentTarget;
                                    setError("");
                                    setAccountToRemove(account);
                                  }}
                                >
                                  <Trash2 aria-hidden="true" />
                                </Button>
                              </Tooltip>
                            )}
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-caption text-muted">
                              {login.form.personalCode}
                            </span>
                            <bdi className="font-mono text-heading font-extrabold tracking-widest">
                              {account.personalCode}
                            </bdi>
                          </div>
                          <div className="flex items-center justify-between gap-control border-t border-dashed border-border pt-control">
                            <span className="text-caption text-muted">
                              {login.form.schoolCode}
                            </span>
                            <bdi className="font-mono text-label font-semibold">
                              {school.schoolCode}
                            </bdi>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Tabs.Content>
              );
            })}
          </Tabs.Root>
          <Dialog.Root
            open={accountToRemove !== null}
            onOpenChange={(open) => {
              if (!open && !inProgress.current) setAccountToRemove(null);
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
                      if (accountToRemove)
                        void run({
                          kind: "removeAccount",
                          schoolCode: school.schoolCode,
                          accountId: accountToRemove.id,
                        });
                    }}
                  >
                    {busy ? messages.working : messages.removeAccount}
                  </Button>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </>
      )}
    </section>
  );
};
