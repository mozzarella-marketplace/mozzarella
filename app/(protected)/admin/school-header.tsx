"use client";

import type { Dispatch, FC, RefObject, SetStateAction } from "react";
import { Check, Pencil, School, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { getMessages } from "@/lib/i18n/messages";
import type { AdminSchool } from "@/lib/schools/schemas";

export const SchoolHeader: FC<{
  school: AdminSchool;
  name: string;
  city: string;
  editingSchool: boolean;
  busy: boolean;
  schoolNameInput: RefObject<HTMLInputElement | null>;
  setName: Dispatch<SetStateAction<string>>;
  setCity: Dispatch<SetStateAction<string>>;
  setEditingSchool: Dispatch<SetStateAction<boolean>>;
  onSave: () => void;
}> = ({
  school,
  name,
  city,
  editingSchool,
  busy,
  schoolNameInput,
  setName,
  setCity,
  setEditingSchool,
  onSave,
}) => {
  const { admin: messages, login } = getMessages();
  return (
    <header className="flex flex-col gap-content rounded-panel border border-border bg-background bg-linear-to-br from-secondary/60 to-background p-content shadow-panel content:flex-row content:items-center rtl:bg-linear-to-bl">
      <div className="flex min-w-0 flex-1 items-start gap-control">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-tile bg-accent-soft text-accent-foreground">
          <School aria-hidden="true" className="size-6" />
        </span>
        <form
          id="school-details"
          className="flex min-w-0 items-start gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (editingSchool) onSave();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !busy) setEditingSchool(false);
          }}
        >
          <div className="flex min-w-0 flex-col">
            <h1 className="relative text-heading font-extrabold">
              {editingSchool ? (
                <span className="invisible block truncate" aria-hidden>
                  {name || school.name}
                </span>
              ) : (
                <Tooltip content={school.name}>
                  <span
                    tabIndex={0}
                    className="block truncate focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {school.name}
                  </span>
                </Tooltip>
              )}
              {editingSchool && (
                <Input
                  variant="inline"
                  ref={schoolNameInput}
                  aria-label={messages.schoolName}
                  className="absolute inset-0 h-full text-heading font-extrabold"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  required
                  disabled={busy}
                />
              )}
            </h1>
            <div className="relative text-muted">
              {editingSchool ? (
                <p className="invisible truncate" aria-hidden>
                  {city || school.city}
                </p>
              ) : (
                <Tooltip content={school.city}>
                  <p
                    tabIndex={0}
                    className="truncate focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {school.city}
                  </p>
                </Tooltip>
              )}
              {editingSchool && (
                <Input
                  variant="inline"
                  aria-label={messages.schoolCity}
                  className="absolute inset-0 h-full text-muted"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  maxLength={100}
                  required
                  disabled={busy}
                />
              )}
            </div>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-1">
            {/* Distinct keys prevent the edit click from submitting the newly shown save button. */}
            {editingSchool ? (
              <>
                <Tooltip key="save-school" content={messages.saveSchool}>
                  <Button
                    type="submit"
                    form="school-details"
                    variant="ghost"
                    size="icon-sm"
                    disabled={busy}
                    aria-label={messages.saveSchool}
                  >
                    <Check aria-hidden="true" />
                  </Button>
                </Tooltip>
                <Tooltip key="cancel-school" content={messages.cancel}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={busy}
                    aria-label={messages.cancel}
                    onClick={() => setEditingSchool(false)}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </Tooltip>
              </>
            ) : (
              <Tooltip key="edit-school" content={messages.editSchool}>
                <Button
                  type="button"
                  className="col-start-1"
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy}
                  aria-label={messages.editSchool}
                  onClick={() => {
                    setName(school.name);
                    setCity(school.city);
                    setEditingSchool(true);
                  }}
                >
                  <Pencil aria-hidden="true" />
                </Button>
              </Tooltip>
            )}
          </div>
        </form>
      </div>
      <div className="ms-auto flex shrink-0 flex-col items-end gap-1">
        <span className="text-caption text-muted">{login.form.schoolCode}</span>
        <bdi className="text-heading font-extrabold tracking-widest text-primary">
          {school.schoolCode}
        </bdi>
      </div>
    </header>
  );
};
