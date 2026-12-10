import { defaultLocale } from "@/consts/locales";
import type { AdminSchoolSummary } from "./schemas";

export type SchoolSort =
  | "default"
  | "name"
  | "city"
  | "teacherCount"
  | "studentCount";

export const getVisibleSchools = (
  schools: AdminSchoolSummary[],
  query: string,
  sort: SchoolSort,
) => {
  const normalizedQuery = query.trim().toLocaleLowerCase(defaultLocale.code);
  const visible = schools.filter((school) =>
    [school.name, school.city, school.schoolCode].some((value) =>
      value.toLocaleLowerCase(defaultLocale.code).includes(normalizedQuery),
    ),
  );

  if (sort === "default") return visible;

  const collator = new Intl.Collator(defaultLocale.code, {
    sensitivity: "base",
    numeric: true,
  });
  return visible.sort(
    (first, second) =>
      (sort === "name" || sort === "city"
        ? collator.compare(first[sort], second[sort])
        : second[sort] - first[sort]) ||
      collator.compare(first.name, second.name) ||
      collator.compare(first.schoolCode, second.schoolCode),
  );
};
