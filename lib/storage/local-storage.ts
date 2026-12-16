import type { z } from "zod";
import { logger } from "@/lib/logging/logger";

export const readLocalStorage = <T>(
  storage: Storage,
  key: string,
  schema: z.ZodType<T>,
  fallback: T,
): T => {
  try {
    const stored = storage.getItem(key);
    if (stored === null) return fallback;

    const result = schema.safeParse(JSON.parse(stored));
    if (result.success) return result.data;
    logger.warn("Invalid local storage value");
  } catch {
    logger.error("Failed to read local storage");
  }
  return fallback;
};

export const writeLocalStorage = <T>(
  storage: Storage,
  key: string,
  value: T,
) => {
  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) throw new Error("Value is not serializable");
    storage.setItem(key, serialized);
  } catch {
    logger.error("Failed to write local storage");
  }
};
