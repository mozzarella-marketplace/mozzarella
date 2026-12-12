"use client";

import type { FC } from "react";
import { GraduationCap, Presentation } from "lucide-react";
import { Tabs } from "radix-ui";
import { Button } from "@/components/ui/button";
import { getMessages } from "@/lib/i18n/messages";
import type { AdminSchool } from "@/lib/schools/schemas";
import { SchoolExports } from "./school-exports";

export const SchoolRoleTabs: FC<{
  school: AdminSchool;
  activeRole: "teacher" | "student";
  appUrl?: string;
}> = ({ school, activeRole, appUrl }) => {
  const { admin: messages } = getMessages();

  return (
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
                  activeRole === role ? undefined : "hover:bg-background"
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
      <SchoolExports school={school} role={activeRole} appUrl={appUrl} />
    </div>
  );
};
