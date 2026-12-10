"use client";

import { IdCard, UserGroup } from "lucide-react";
import { Popover } from "radix-ui";
import type { FC } from "react";
import { defaultLocale } from "@/consts/locales";
import { getMessages } from "@/lib/i18n/messages";
import { Button } from "./ui/button";
import { Tooltip } from "./ui/tooltip";
import { StudentAvatar } from "./student-avatar";
import type { AvatarConfiguration } from "@/types/avatar";
import { LogoutButton } from "./logout-button";

export const StudentProfileMenu: FC<{
  personalCode: string;
  schoolCode: string;
  avatarConfiguration: AvatarConfiguration;
}> = ({ personalCode, schoolCode, avatarConfiguration }) => {
  const { auth, login } = getMessages();

  return (
    <Popover.Root>
      <Tooltip content={auth.profile.label}>
        <Popover.Trigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-10 rounded-tile border-border bg-background p-0 text-foreground"
            aria-label={auth.profile.label}
          >
            <StudentAvatar
              configuration={avatarConfiguration}
              className="size-auto h-10 w-8"
            />
          </Button>
        </Popover.Trigger>
      </Tooltip>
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
                  {login.form.schoolCode}
                </dt>
                <dd>
                  <bdi className="font-medium">{schoolCode}</bdi>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-control">
                <dt className="flex items-center gap-2 text-muted">
                  <IdCard aria-hidden="true" className="size-4 shrink-0" />
                  {login.form.personalCode}
                </dt>
                <dd>
                  <bdi className="font-medium">{personalCode}</bdi>
                </dd>
              </div>
            </dl>
          </div>
          <LogoutButton
            variant="ghost"
            className="mt-1 min-h-10 w-full justify-start gap-2 px-content py-2 text-foreground hover:bg-destructive/15 hover:text-destructive"
            errorClassName="px-content py-2 text-caption text-destructive"
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};
