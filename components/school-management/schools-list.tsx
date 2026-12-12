"use client";

import type { Dispatch, FC, SetStateAction } from "react";
import {
  ArrowDownWideNarrow,
  ChevronDown,
  ChevronLeft,
  GraduationCap,
  MapPin,
  Presentation,
  Search,
  School,
} from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getMessages } from "@/lib/i18n/messages";
import { routes } from "@/consts/routes";
import type { SchoolSort } from "@/lib/schools/school-list";
import type { AdminSchoolSummary } from "@/lib/schools/schemas";

export const SchoolsList: FC<{
  schools: AdminSchoolSummary[];
  visibleSchools: AdminSchoolSummary[];
  schoolQuery: string;
  setSchoolQuery: Dispatch<SetStateAction<string>>;
  schoolSort: SchoolSort;
  setSchoolSort: Dispatch<SetStateAction<SchoolSort>>;
}> = ({
  schools,
  visibleSchools,
  schoolQuery,
  setSchoolQuery,
  schoolSort,
  setSchoolSort,
}) => {
  const { admin: messages, login } = getMessages();
  return (
    <div className="flex flex-col gap-content">
      <h2 id="schools-heading" className="sr-only">
        {messages.schools}
      </h2>
      {schools.length === 0 ? (
        <Card>
          <p>{messages.noSchools}</p>
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-content rounded-panel border border-border bg-background p-content shadow-panel content:flex-row content:items-end">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="school-search" className="sr-only">
                {messages.schoolSearch}
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 start-4 my-auto size-5 text-muted"
              />
              <Input
                id="school-search"
                type="search"
                className="h-12 ps-11"
                placeholder={messages.schoolSearchPlaceholder}
                value={schoolQuery}
                onChange={(event) => setSchoolQuery(event.target.value)}
              />
            </div>
            <div className="relative min-w-0 content:w-56">
              <label htmlFor="school-sort" className="sr-only">
                {messages.schoolSort}
              </label>
              <ArrowDownWideNarrow
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-secondary-foreground"
              />
              <select
                id="school-sort"
                value={schoolSort}
                onChange={(event) => {
                  const value = event.target.value;
                  if (
                    value === "default" ||
                    value === "name" ||
                    value === "city" ||
                    value === "teacherCount" ||
                    value === "studentCount"
                  )
                    setSchoolSort(value);
                }}
                className="h-12 w-full cursor-pointer appearance-none rounded-control border border-border bg-secondary ps-10 pe-10 text-label font-semibold text-secondary-foreground hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <option value="default">{messages.schoolSortDefault}</option>
                <option value="name">{messages.schoolSortName}</option>
                <option value="city">{messages.schoolSortCity}</option>
                <option value="teacherCount">
                  {messages.schoolSortTeachers}
                </option>
                <option value="studentCount">
                  {messages.schoolSortStudents}
                </option>
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 end-3 my-auto size-4 text-secondary-foreground"
              />
            </div>
          </div>
          {visibleSchools.length === 0 ? (
            <p
              role="status"
              className="rounded-panel border border-border bg-background p-content text-muted"
            >
              {messages.noSchoolsMatch}
            </p>
          ) : (
            <div className="grid gap-content content:grid-cols-2">
              {visibleSchools.map((summary) => (
                <Link
                  key={summary.id}
                  href={routes.school(summary.schoolCode)}
                  className="group min-w-0 rounded-panel outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <div className="flex h-full flex-col gap-control rounded-panel border border-border bg-background p-content shadow-panel transition-colors duration-standard group-hover:border-primary group-hover:bg-secondary/40 motion-reduce:transition-none">
                    <div className="flex min-w-0 items-start gap-control">
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-tile bg-secondary text-secondary-foreground">
                        <School className="size-6" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <h3 className="text-title font-bold break-words">
                          {summary.name}
                        </h3>
                        <p className="flex items-start gap-1 text-label text-muted">
                          <MapPin
                            className="mt-1 size-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 break-words">
                            {summary.city}
                          </span>
                        </p>
                      </div>
                      <span className="shrink-0 rounded-control bg-neutral-soft px-control py-1 text-label text-muted">
                        {login.form.schoolCode}:{" "}
                        <bdi className="font-bold text-foreground">
                          {summary.schoolCode}
                        </bdi>
                      </span>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-control border-t border-border pt-control">
                      <div className="flex flex-wrap gap-control text-label text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Presentation className="size-4" aria-hidden="true" />
                          {messages.teacherCount(summary.teacherCount)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GraduationCap
                            className="size-4"
                            aria-hidden="true"
                          />
                          {messages.studentCount(summary.studentCount)}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-label font-bold text-secondary-foreground">
                        {messages.manageSchool}
                        <ChevronLeft
                          aria-hidden="true"
                          className="size-4 ltr:rotate-180"
                        />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
