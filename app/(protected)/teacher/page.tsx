import type { FC } from "react";
import { notFound, redirect } from "next/navigation";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { isSchoolTeacher } from "@/lib/auth/user-roles";
import { env } from "@/lib/config/env";
import { getManagedSchool } from "@/lib/schools/get-managed-school";
import { logger } from "@/lib/logging/logger";
import { SchoolManagement } from "@/components/school-management/school-management";
import { routes } from "@/consts/routes";

const TeacherPage: FC = async () => {
  const user = await getPageUser(routes.teacher);
  if (!user) redirect(getLoginUrl(routes.teacher));
  if (!isSchoolTeacher(user)) notFound();

  let school;
  try {
    school = await getManagedSchool(user.schoolCode);
  } catch (error) {
    logger.error("Teacher school detail lookup failed");
    throw error;
  }
  if (!school) notFound();

  return (
    <section className="mx-auto flex w-full max-w-content flex-col gap-content px-page-inline pt-2 pb-section">
      <SchoolManagement
        schools={[]}
        school={school}
        teacherId={user.id}
        appUrl={env.NEXT_PUBLIC_APP_URL}
      />
    </section>
  );
};

export default TeacherPage;
