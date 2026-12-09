import type { FC } from "react";
import { notFound, redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { isSchoolTeacher } from "@/lib/auth/user-roles";
import { getMessages } from "@/lib/i18n/messages";
import { prisma } from "@/prisma/prisma";
import { logger } from "@/lib/logging/logger";
import { StudentManagement } from "./student-management";

const TeacherPage: FC = async () => {
  const user = await getPageUser("/teacher");
  if (!user) redirect(getLoginUrl("/teacher"));
  if (!isSchoolTeacher(user) || !user.schoolCode) notFound();
  const messages = getMessages().teacher;

  let school;
  try {
    school = await prisma.school.findUnique({
      where: { schoolCode: user.schoolCode },
      select: {
        users: {
          where: { role: "student" },
          select: { id: true, personalCode: true },
          orderBy: { personalCode: "asc" },
        },
        accountProvisionings: {
          where: { role: "student" },
          select: { id: true },
          orderBy: { id: "asc" },
        },
      },
    });
  } catch (error) {
    logger.error("Teacher student list lookup failed");
    throw error;
  }
  if (!school) notFound();

  return (
    <main className="min-h-dvh bg-background-subtle px-page-inline py-section">
      <div className="mx-auto flex w-full max-w-content flex-col gap-section">
        <header className="flex flex-wrap items-center justify-between gap-content">
          <div className="flex flex-col gap-control">
            <h1 className="text-heading font-bold">{messages.title}</h1>
            <p className="text-body text-muted">{messages.description}</p>
            <p>
              {getMessages().login.form.schoolCode}:{" "}
              <bdi>{user.schoolCode}</bdi>
            </p>
          </div>
          <LogoutButton />
        </header>
        <StudentManagement
          teacherId={user.id}
          schoolCode={user.schoolCode}
          students={school.users}
          pendingStudents={school.accountProvisionings}
        />
      </div>
    </main>
  );
};

export default TeacherPage;
