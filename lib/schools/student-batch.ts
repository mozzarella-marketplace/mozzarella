import { z } from "zod";
import { MAX_STUDENT_BATCH_SIZE } from "@/consts/schools-management";

export const studentBatchSizeSchema = z
  .number()
  .int()
  .min(1)
  .max(MAX_STUDENT_BATCH_SIZE);
export const studentBatchQueueSchema = z
  .array(z.uuid())
  .max(MAX_STUDENT_BATCH_SIZE);

export const runStudentBatch = async (
  requests: string[],
  dependencies: {
    persist: (requests: string[]) => void;
    createStudent: (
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
    const failure = await dependencies.createStudent(requests[index]);
    if (!dependencies.isActive()) return { kind: "interrupted" } as const;
    if (failure) return { kind: "failure", ...failure } as const;
    if (!save(requests.slice(index + 1)))
      return { kind: "storage_failure" } as const;
  }
  return { kind: "complete" } as const;
};
