"use client";

import { useEffect, useState } from "react";
import type { z } from "zod";
import { logger } from "@/lib/logging/logger";
import { readLocalStorage, writeLocalStorage } from "./local-storage";

// Pass a stable schema and fallback; values must be JSON-serializable.
export const useLocalStorage = <T>(
  key: string,
  fallback: T,
  schema: z.ZodType<T>,
) => {
  const [value, setValue] = useState(fallback);

  useEffect(() => {
    const restore = () => {
      try {
        setValue(readLocalStorage(window.localStorage, key, schema, fallback));
      } catch {
        logger.error("Failed to access local storage");
        setValue(fallback);
      }
    };

    restore();
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) restore();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, fallback, schema]);

  const updateValue = (next: T) => {
    setValue(next);
    try {
      writeLocalStorage(window.localStorage, key, next);
    } catch {
      logger.error("Failed to access local storage");
    }
  };

  return [value, updateValue] as const;
};
