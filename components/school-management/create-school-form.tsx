"use client";

import type { Dispatch, FC, SetStateAction } from "react";
import { Plus, School } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getMessages } from "@/lib/i18n/messages";

export const CreateSchoolForm: FC<{
  name: string;
  city: string;
  busy: boolean;
  setName: Dispatch<SetStateAction<string>>;
  setCity: Dispatch<SetStateAction<string>>;
  onCreate: () => void;
}> = ({ name, city, busy, setName, setCity, onCreate }) => {
  const { admin: messages } = getMessages();
  return (
    <form
      className="overflow-hidden rounded-panel border border-border bg-background shadow-panel content:grid content:grid-cols-3"
      onSubmit={(event) => {
        event.preventDefault();
        onCreate();
      }}
    >
      <div className="flex flex-col items-start gap-content bg-secondary p-content content:p-section">
        <span className="flex size-12 items-center justify-center rounded-tile bg-background text-secondary-foreground shadow-panel">
          <School aria-hidden="true" className="size-6" />
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="text-heading font-extrabold">{messages.newSchool}</h2>
          <p className="text-muted">{messages.newSchoolDescription}</p>
        </div>
      </div>
      <div className="flex flex-col gap-section p-content content:col-span-2 content:p-section">
        <div className="grid gap-content content:grid-cols-2">
          <label
            htmlFor="school-name"
            className="flex flex-col gap-2 text-label font-semibold"
          >
            {messages.schoolName}
            <Input
              id="school-name"
              className="h-12"
              placeholder={messages.schoolNamePlaceholder}
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              required
              disabled={busy}
            />
          </label>
          <label
            htmlFor="school-city"
            className="flex flex-col gap-2 text-label font-semibold"
          >
            {messages.schoolCity}
            <Input
              id="school-city"
              className="h-12"
              placeholder={messages.schoolCityPlaceholder}
              value={city}
              onChange={(event) => setCity(event.target.value)}
              maxLength={100}
              required
              disabled={busy}
            />
          </label>
        </div>
        <div className="flex flex-col items-start gap-control border-t border-border pt-content content:flex-row content:items-center content:justify-between">
          <p className="text-label text-muted">{messages.newSchoolNextStep}</p>
          <Button
            type="submit"
            disabled={busy || !name.trim() || !city.trim()}
            className="w-full content:w-auto"
          >
            <Plus aria-hidden="true" />
            {busy ? messages.working : messages.createSchool}
          </Button>
        </div>
      </div>
    </form>
  );
};
