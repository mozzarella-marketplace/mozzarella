import { z } from "zod";
import {
  MAX_ACCOUNT_BATCH_SIZE,
  MAX_ADMIN_ACCOUNT_BATCH_SIZE,
} from "@/consts/schools-management";

export const accountBatchSizeSchema = z
  .number()
  .int()
  .min(1)
  .max(MAX_ACCOUNT_BATCH_SIZE);
export const adminAccountBatchSizeSchema = accountBatchSizeSchema.max(
  MAX_ADMIN_ACCOUNT_BATCH_SIZE,
);
export const accountBatchQueueSchema = z
  .array(z.uuid())
  .max(MAX_ACCOUNT_BATCH_SIZE);
export const schoolAccountBatchSchema = z.strictObject({
  role: z.enum(["teacher", "student"]),
  requests: accountBatchQueueSchema.min(1),
});

export const restoreSchoolAccountBatch = (
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  key: string,
  legacyKey?: string,
) => {
  const stored = storage.getItem(key);
  if (stored !== null)
    return schoolAccountBatchSchema.parse(JSON.parse(stored));
  if (!legacyKey) return null;
  const legacy = storage.getItem(legacyKey);
  if (legacy === null) return null;
  const requests = accountBatchQueueSchema.parse(JSON.parse(legacy));
  const batch = requests.length ? { role: "student" as const, requests } : null;
  if (batch) storage.setItem(key, JSON.stringify(batch));
  storage.removeItem(legacyKey);
  return batch;
};

export const runAccountBatch = async (
  requests: string[],
  dependencies: {
    persist: (requests: string[]) => void;
    createAccount: (
      requestId: string,
    ) => Promise<{ status: number; message: string } | null>;
    onProgress: (remaining: string[]) => void;
    isActive: () => boolean;
  },
) => {
  const save = (remaining: string[]) => {
    try {
      dependencies.persist(remaining);
      dependencies.onProgress(remaining);
      return true;
    } catch {
      return false;
    }
  };

  if (!save(requests)) return { kind: "storage_failure" } as const;
  for (
    let index = 0;
    index < requests.length && dependencies.isActive();
    index++
  ) {
    const failure = await dependencies.createAccount(requests[index]);
    if (!dependencies.isActive()) return { kind: "interrupted" } as const;
    if (failure) return { kind: "failure", ...failure } as const;
    if (!save(requests.slice(index + 1)))
      return { kind: "storage_failure" } as const;
  }
  return { kind: "complete" } as const;
};
