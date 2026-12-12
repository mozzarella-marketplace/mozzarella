"use client";

import type { FC } from "react";
import { GraduationCap, Presentation, Trash2 } from "lucide-react";
import { Tabs } from "radix-ui";
import { CopyLoginDetails } from "@/components/copy-login-details";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { getMessages } from "@/lib/i18n/messages";
import type { AdminSchool, SchoolAccount } from "@/lib/schools/schemas";

export const SchoolAccountPanels: FC<{
  school: AdminSchool;
  appUrl?: string;
  teacherId?: string;
  busy: boolean;
  newAccountIds: ReadonlySet<string>;
  onCopied: (id: string) => void;
  onRemoveAccount: (trigger: HTMLButtonElement, account: SchoolAccount) => void;
}> = ({
  school,
  appUrl,
  teacherId,
  busy,
  newAccountIds,
  onCopied,
  onRemoveAccount,
}) => {
  const { admin: messages, login } = getMessages();
  return (
    <>
      {(["teacher", "student"] as const).map((role) => {
        const isTeacher = role === "teacher";
        const RoleIcon = isTeacher ? Presentation : GraduationCap;
        const accounts = school.accounts.filter(
          (account) => account.role === role,
        );
        return (
          <Tabs.Content key={role} value={role} className="min-w-0">
            {accounts.length === 0 ? (
              <p className="text-label text-muted">
                {isTeacher ? messages.noTeachers : messages.noStudents}
              </p>
            ) : (
              <ul className="grid gap-control content:grid-cols-3">
                {accounts.map((account) => (
                  <li
                    key={account.id}
                    className={`group/card relative flex min-w-0 flex-col gap-control rounded-panel border bg-background p-content transition-[border-color,box-shadow,translate] duration-standard ease-standard hover:border-primary/40 hover:shadow-panel active:translate-y-0 motion-safe:hover:-translate-y-px motion-reduce:transition-none ${newAccountIds.has(account.id) ? "border-primary" : "border-border"}`}
                  >
                    <CopyLoginDetails
                      {...account}
                      appUrl={appUrl}
                      onCopied={() => onCopied(account.id)}
                    />
                    <div className="flex min-h-8 items-center justify-between gap-control">
                      <span className="flex items-center gap-2 text-caption text-muted">
                        <RoleIcon className="size-4" aria-hidden="true" />
                        <span>
                          {isTeacher
                            ? messages.teacherRole
                            : messages.studentRole}
                        </span>
                        {newAccountIds.has(account.id) && (
                          <span className="rounded-control bg-secondary px-2 py-1 font-semibold text-secondary-foreground">
                            {messages.newAccount}
                          </span>
                        )}
                        {account.id === teacherId && (
                          <span className="rounded-control bg-secondary px-2 py-1 font-semibold text-secondary-foreground">
                            {messages.self}
                          </span>
                        )}
                      </span>
                      {account.id !== teacherId && (
                        <Tooltip
                          content={messages.removeAccountByRole[account.role]}
                        >
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={busy}
                            className="relative z-20 text-destructive"
                            aria-label={`${messages.removeAccountByRole[account.role]}: ${account.personalCode}`}
                            aria-haspopup="dialog"
                            onClick={(event) => {
                              onRemoveAccount(event.currentTarget, account);
                            }}
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </Tooltip>
                      )}
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-caption text-muted">
                        {login.form.personalCode}
                      </span>
                      <bdi className="font-mono text-heading font-extrabold tracking-widest">
                        {account.personalCode}
                      </bdi>
                    </div>
                    <div className="flex items-center justify-between gap-control border-t border-dashed border-border pt-control">
                      <span className="text-caption text-muted">
                        {login.form.schoolCode}
                      </span>
                      <bdi className="font-mono text-label font-semibold">
                        {school.schoolCode}
                      </bdi>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Tabs.Content>
        );
      })}
    </>
  );
};
