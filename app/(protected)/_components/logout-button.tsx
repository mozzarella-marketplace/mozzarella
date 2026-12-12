"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FC } from "react";
import { apiRoutes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";
import { routes } from "@/consts/routes";
import { Button } from "@/components/ui/button";

export const LogoutButton: FC<{
  variant?: "default" | "ghost";
  className?: string;
  errorClassName?: string;
}> = ({ variant, className, errorClassName }) => {
  const router = useRouter();
  const messages = getMessages().auth.logout;
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [hasError, setHasError] = useState(false);

  const logout = async () => {
    setIsLoggingOut(true);
    setHasError(false);

    try {
      const response = await fetch(apiRoutes.auth.logout, { method: "POST" });

      if (!response.ok) {
        setHasError(true);
        return;
      }

      router.replace(routes.login);
      router.refresh();
    } catch {
      setHasError(true);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant={variant}
        className={className}
        onClick={logout}
        disabled={isLoggingOut}
        aria-busy={isLoggingOut}
      >
        <LogOut aria-hidden="true" />
        {isLoggingOut ? messages.submitting : messages.submit}
      </Button>
      {hasError && (
        <p
          role="alert"
          className={errorClassName ?? "text-caption text-destructive"}
        >
          {messages.unavailable}
        </p>
      )}
    </>
  );
};
