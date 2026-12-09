import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { FC, ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { StudentAppearanceProvider } from "@/components/student-appearance";
import { getStudentPageUser } from "@/lib/auth/current-user";
import {
  getLoginUrl,
  getReturnTo,
  RETURN_TO_HEADER,
} from "@/lib/auth/return-to";

const ProtectedLayout: FC<Readonly<{ children: ReactNode }>> = async ({
  children,
}) => {
  const returnTo = getReturnTo((await headers()).get(RETURN_TO_HEADER));
  const user = await getStudentPageUser(returnTo);

  if (!user) {
    redirect(getLoginUrl(returnTo));
  }

  if (user.role !== "student" || !user.schoolCode) {
    notFound();
  }

  return (
    <StudentAppearanceProvider initialAppearance={user.appearance}>
      <SiteHeader
        balance={user.coins}
        personalCode={user.personalCode}
        schoolCode={user.schoolCode}
        avatarConfiguration={user.avatarConfiguration}
      />
      <main
        tabIndex={0}
        className="flex min-h-0 w-full flex-1 flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary content:overflow-y-auto"
      >
        {children}
      </main>
      <SiteFooter />
    </StudentAppearanceProvider>
  );
};

export default ProtectedLayout;
