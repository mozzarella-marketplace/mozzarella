import type { FC } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { getPageUser } from "@/lib/auth/current-user";
import { getLoginUrl } from "@/lib/auth/return-to";
import { isPlatformAdmin } from "@/lib/auth/user-roles";
import { PLATFORM_ADMIN_SCHOOL_CODE } from "@/consts/schools";
import { env } from "@/lib/config/env";
import { getMessages } from "@/lib/i18n/messages";
import { logger } from "@/lib/logging/logger";
import { getManagedSchool } from "@/lib/schools/get-managed-school";
import { SchoolManagement } from "@/components/school-management/school-management";
import { routes } from "@/consts/routes";

const SchoolPage: FC<{ params: Promise<{ schoolCode: string }> }> = async ({
  params,
}) => {
  const { schoolCode } = await params;
  if (
    !/^[0-9A-F]{4}$/.test(schoolCode) ||
    schoolCode === PLATFORM_ADMIN_SCHOOL_CODE
  )
    notFound();
  const returnTo = routes.school(schoolCode);
  const user = await getPageUser(returnTo);
  if (!user) redirect(getLoginUrl(returnTo));
  if (!isPlatformAdmin(user)) notFound();

  let school;
  try {
    school = await getManagedSchool(schoolCode);
  } catch (error) {
    logger.error("Admin school detail lookup failed");
    throw error;
  }
  if (!school) notFound();
  const { navigation } = getMessages();
  return (
    <section className="mx-auto flex w-full max-w-content flex-col gap-content px-page-inline pt-2 pb-section">
      <nav aria-label={navigation.breadcrumbs}>
        <ol className="flex min-h-10 flex-wrap items-center gap-2 text-label">
          <li>
            <Link
              href={routes.admin}
              className="inline-flex min-h-10 items-center rounded-control px-2 py-1 font-medium text-muted hover:bg-neutral-soft hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {navigation.controlCar}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronLeft className="size-4 text-muted ltr:rotate-180" />
          </li>
          <li>
            <span aria-current="page" className="font-medium">
              {school.name}
            </span>
          </li>
        </ol>
      </nav>
      <SchoolManagement
        schools={[]}
        appUrl={env.NEXT_PUBLIC_APP_URL}
        school={school}
      />
    </section>
  );
};

export default SchoolPage;
