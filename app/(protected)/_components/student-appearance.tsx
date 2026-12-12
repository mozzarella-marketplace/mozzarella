"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { apiRoutes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import { createUserStoryAutosave } from "@/lib/user-story/autosave";
import {
  resolveAppearance,
  type Appearance,
} from "@/lib/appearance/appearance";
import { Button } from "@/components/ui/button";

const StudentAppearanceContext = createContext<{
  appearance: Appearance;
  resolvedAppearance: "default" | "dark";
  selectAppearance: (appearance: Appearance) => void;
  toggleAppearance: (appearance: Appearance) => void;
} | null>(null);

export const useStudentAppearance = () => {
  const context = useContext(StudentAppearanceContext);
  if (!context) throw new Error("Student appearance provider is missing");
  return context;
};

export const StudentAppearanceProvider: FC<{
  initialAppearance: Appearance;
  children: ReactNode;
}> = ({ initialAppearance, children }) => {
  const router = useRouter();
  const messages = getMessages().factoryShop;
  const [appearance, setAppearance] = useState(initialAppearance);
  const [resolvedAppearance, setResolvedAppearance] = useState<
    "default" | "dark"
  >(resolveAppearance(initialAppearance, false));
  const appearanceRef = useRef(initialAppearance);
  const initialAppearanceRef = useRef(initialAppearance);
  const [hasError, setHasError] = useState(false);
  const [saveError, setSaveError] = useState<string>(messages.appearanceError);
  const saveController = useRef<ReturnType<
    typeof createUserStoryAutosave
  > | null>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    const applyAppearance = () => {
      const resolved = resolveAppearance(appearance, preference.matches);
      setResolvedAppearance(resolved);
      document.documentElement.dataset.theme = resolved;
    };
    applyAppearance();
    preference.addEventListener("change", applyAppearance);
    return () => preference.removeEventListener("change", applyAppearance);
  }, [appearance]);

  useEffect(
    () => () => {
      delete document.documentElement.dataset.theme;
    },
    [],
  );

  useEffect(() => {
    const controller = createUserStoryAutosave({
      initialContent: initialAppearanceRef.current,
      delay: 0,
      onStatusChange: (status) => setHasError(status === "error"),
      save: async (content) => {
        setSaveError(messages.appearanceError);
        const response = await fetch(apiRoutes.student.appearance, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ appearance: content }),
          keepalive: true,
        });
        if (!response.ok) {
          setSaveError(
            getRequestErrorMessage(response.status, messages.appearanceError),
          );
          throw new Error("Student appearance save failed");
        }
        router.refresh();
      },
    });
    saveController.current = controller;
    return () => {
      saveController.current = null;
      controller.dispose();
    };
  }, [router, messages.appearanceError]);

  const selectAppearance = (next: Appearance) => {
    if (appearanceRef.current === next) return;
    appearanceRef.current = next;
    setAppearance(next);
    saveController.current?.update(next);
  };

  const toggleAppearance = (selection: Appearance) => {
    selectAppearance(
      appearanceRef.current === selection ? "default" : selection,
    );
  };

  return (
    <StudentAppearanceContext.Provider
      value={{
        appearance,
        resolvedAppearance,
        selectAppearance,
        toggleAppearance,
      }}
    >
      <div
        data-theme={resolvedAppearance}
        className="flex min-h-dvh w-full flex-col bg-background-subtle text-foreground content:h-dvh"
      >
        {hasError && (
          <div
            role="alert"
            className="flex items-center justify-center gap-2 p-2 text-label text-destructive"
          >
            <p>{saveError}</p>
            <Button
              type="button"
              variant="ghost"
              onClick={() => saveController.current?.retry()}
            >
              {messages.status.retry}
            </Button>
          </div>
        )}
        {children}
      </div>
    </StudentAppearanceContext.Provider>
  );
};
