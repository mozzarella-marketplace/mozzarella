import "server-only";
import { prisma } from "@/prisma/prisma";
import type { AdminSchool } from "./schemas";

export const getManagedSchool = async (
  schoolCode: string,
): Promise<AdminSchool | null> => {
  const school = await prisma.school.findUnique({
    where: { schoolCode },
    select: {
      id: true,
      schoolCode: true,
      name: true,
      city: true,
      users: {
        where: { role: { in: ["teacher", "student"] } },
        select: {
          id: true,
          schoolCode: true,
          personalCode: true,
          role: true,
        },
        orderBy: [
          { role: "desc" },
          { createdAt: { sort: "desc", nulls: "last" } },
          { personalCode: "asc" },
        ],
      },
      accountProvisionings: {
        where: { role: { in: ["teacher", "student"] } },
        select: { id: true, role: true },
        orderBy: { id: "asc" },
      },
    },
  });
  if (!school) return null;
  return {
    id: school.id,
    schoolCode: school.schoolCode,
    name: school.name,
    city: school.city,
    accounts: school.users.filter(
      (account): account is typeof account & { role: "teacher" | "student" } =>
        account.role !== "admin",
    ),
    pendingTeachers: school.accountProvisionings.filter(
      ({ role }) => role === "teacher",
    ),
    pendingStudents: school.accountProvisionings.filter(
      ({ role }) => role === "student",
    ),
  };
};
