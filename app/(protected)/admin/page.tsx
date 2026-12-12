import type { FC } from "react";
import { notFound, redirect } from "next/navigation";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { isPlatformAdmin } from "@/lib/auth/user-roles";
import { PLATFORM_ADMIN_SCHOOL_CODE } from "@/consts/schools";
import { getMessages } from "@/lib/i18n/messages";
import { prisma } from "@/prisma/prisma";
import { logger } from "@/lib/logging/logger";
import { SchoolManagement } from "@/components/school-management/school-management";
import { routes } from "@/consts/routes";

const AdminPage: FC = async () => {
  const user = await getPageUser(routes.admin);

  if (!user) {
    redirect(getLoginUrl(routes.admin));
  }

  if (!isPlatformAdmin(user)) {
    notFound();
  }
  const messages = getMessages().admin;

  let schools;
  try {
    schools = await prisma.school.findMany({
      where: { schoolCode: { not: PLATFORM_ADMIN_SCHOOL_CODE } },
      orderBy: [{ createdAt: "desc" }, { schoolCode: "asc" }],
      select: {
        id: true,
        schoolCode: true,
        name: true,
        city: true,
        _count: {
          select: { users: { where: { role: "student" } } },
        },
        users: {
          where: { role: "teacher" },
          select: { id: true },
        },
      },
    });
  } catch (error) {
    logger.error("Admin school list lookup failed");
    throw error;
  }

  return (
    <section className="mx-auto flex w-full max-w-content flex-col gap-content px-page-inline pt-2 pb-section">
      <h1 className="sr-only">{messages.title}</h1>
      <SchoolManagement
        schools={schools.map((school) => {
          return {
            id: school.id,
            schoolCode: school.schoolCode,
            name: school.name,
            city: school.city,
            studentCount: school._count.users,
            teacherCount: school.users.length,
          };
        })}
      />
    </section>
  );
};

export default AdminPage;
