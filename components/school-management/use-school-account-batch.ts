"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type RefObject,
  type SetStateAction,
} from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  MAX_ACCOUNT_BATCH_SIZE,
  MAX_ADMIN_ACCOUNT_BATCH_SIZE,
} from "@/consts/schools-management";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import {
  adminAccountBatchSizeSchema,
  accountBatchSizeSchema,
  restoreSchoolAccountBatch,
  runAccountBatch,
  schoolAccountBatchSchema,
} from "@/lib/schools/account-batch";
import {
  schoolAccountResultSchema,
  type AdminSchool,
} from "@/lib/schools/schemas";

export const useSchoolAccountBatch = ({
  school,
  teacherId,
  activeRole,
  managementEndpoint,
  inProgress,
  setBusy,
  setError,
  setNewAccountIds,
}: {
  school?: AdminSchool;
  teacherId?: string;
  activeRole: "teacher" | "student";
  managementEndpoint: string;
  inProgress: RefObject<boolean>;
  setBusy: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string>>;
  setNewAccountIds: Dispatch<SetStateAction<Set<string>>>;
}) => {
  const router = useRouter();
  const { admin: messages } = getMessages();
  const [batchRunning, setBatchRunning] = useState(false);
  const [batch, setBatch] = useState<z.infer<
    typeof schoolAccountBatchSchema
  > | null>(null);
  const [batchReady, setBatchReady] = useState(false);
  const [count, setCount] = useState("1");
  const mounted = useRef(false);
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

  return {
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
  };
};
