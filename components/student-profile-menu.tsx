"use client";

import { IdCard, LogOut, UserGroup } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FC } from "react";
import { Popover } from "radix-ui";
import { defaultLocale } from "@/consts/locales";
import { getMessages } from "@/lib/i18n/messages";
import { Button } from "./ui/button";
import { StudentAvatar } from "./student-avatar";
import type { AvatarConfiguration } from "@/types/avatar";

export const StudentProfileMenu: FC<{
  userId: string;
  classId: string;
  avatarConfiguration: AvatarConfiguration;
}> = ({ userId, classId, avatarConfiguration }) => {
  const router = useRouter();
  const { auth, login } = getMessages();
  const messages = auth.logout;
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [hasError, setHasError] = useState(false);

  const logout = async () => {
    setIsLoggingOut(true);
    setHasError(false);

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });

      if (!response.ok) {
        setHasError(true);
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setHasError(true);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-10 rounded-tile border-border bg-background p-0 text-foreground"
          aria-label={auth.profile.label}
          title={auth.profile.label}
        >
          <StudentAvatar
            configuration={avatarConfiguration}
            className="size-auto h-10 w-8"
          />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          dir={defaultLocale.direction}
          aria-label={auth.profile.label}
          className="z-50 w-56 max-w-(--radix-popover-content-available-width) rounded-panel border border-border bg-background p-1 shadow-floating data-[side=bottom]:translate-y-2 data-[side=top]:-translate-y-2"
        >
          <div className="border-b border-border px-content py-control">
            <h2 className="mb-2 text-center text-label font-medium">
              {auth.profile.avatarHeading}
            </h2>
            <StudentAvatar
              configuration={avatarConfiguration}
              size={96}
              className="mx-auto mb-control block"
            />
            <dl className="flex flex-col gap-1 text-label">
              <div className="flex items-center justify-between gap-control">
                <dt className="flex items-center gap-2 text-muted">
                  <UserGroup aria-hidden="true" className="size-4 shrink-0" />
                  {login.form.classCode}
                </dt>
                <dd>
                  <bdi className="font-medium">{classId}</bdi>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-control">
                <dt className="flex items-center gap-2 text-muted">
                  <IdCard aria-hidden="true" className="size-4 shrink-0" />
                  {login.form.studentCode}
                </dt>
                <dd>
                  <bdi className="font-medium">{userId}</bdi>
                </dd>
              </div>
            </dl>
          </div>
          <Button
            type="button"
            variant="ghost"
            className="mt-1 min-h-10 w-full justify-start gap-2 px-content py-2 text-foreground hover:bg-destructive/15 hover:text-destructive"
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
              className="px-content py-2 text-caption text-destructive"
            >
              {messages.unavailable}
            </p>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};
