import type { FC } from "react";
import { notFound, redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { isPlatformAdmin } from "@/lib/auth/user-roles";
import { getMessages } from "@/lib/i18n/messages";
import { prisma } from "@/prisma/prisma";
import { logger } from "@/lib/logging/logger";
import { SchoolManagement } from "./school-management";

const AdminPage: FC = async () => {
  const user = await getPageUser("/admin");

  if (!user) {
    redirect(getLoginUrl("/admin"));
  }

  if (!isPlatformAdmin(user)) {
    notFound();
  }

  const messages = getMessages().admin;
  let schools;
  try {
    schools = await prisma.school.findMany({
      orderBy: { schoolCode: "asc" },
      select: {
        id: true,
        schoolCode: true,
        users: {
          where: { role: "teacher" },
          select: { id: true, schoolCode: true, personalCode: true },
          orderBy: { personalCode: "asc" },
        },
        accountProvisionings: {
          where: { role: "teacher" },
          select: { id: true },
          orderBy: { id: "asc" },
        },
      },
    });
  } catch (error) {
    logger.error("Admin school list lookup failed");
    throw error;
  }

  return (
    <main className="min-h-dvh bg-background-subtle px-page-inline py-section">
      <div className="mx-auto flex w-full max-w-content flex-col gap-section">
        <header className="flex flex-wrap items-center justify-between gap-content">
          <div className="flex flex-col gap-control">
            <h1 className="text-heading font-bold">{messages.title}</h1>
            <p className="text-body text-muted">{messages.description}</p>
          </div>
          <LogoutButton />
        </header>
        <SchoolManagement
          schools={schools.map((school) => ({
            id: school.id,
            schoolCode: school.schoolCode,
            teachers: school.users.map((teacher) => ({
              ...teacher,
              schoolCode: school.schoolCode,
            })),
            pendingTeachers: school.accountProvisionings,
          }))}
        />
      </div>
    </main>
  );
};

export default AdminPage;
