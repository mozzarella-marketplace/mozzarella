import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { FC, ReactNode } from "react";
import { SiteHeader } from "./_components/site-header";
import { SiteFooter } from "./_components/site-footer";
import { StudentAppearanceProvider } from "./_components/student-appearance";
import { getPageUser } from "@/lib/auth/current-user";
import { routes } from "@/consts/routes";
import { getCustomerSource } from "@/lib/town-square/customer-source";
import {
  getLoginUrl,
  getReturnTo,
  RETURN_TO_HEADER,
} from "@/lib/auth/return-to";

const ProtectedLayout: FC<Readonly<{ children: ReactNode }>> = async ({
  children,
}) => {
  const returnTo = getReturnTo((await headers()).get(RETURN_TO_HEADER));
  const requestUrl = new URL(returnTo, "https://mozzarella.invalid");
  const user = await getPageUser(returnTo);

  if (!user) {
    redirect(getLoginUrl(returnTo));
  }

  return (
    <StudentAppearanceProvider initialAppearance={user.appearance}>
      <SiteHeader
        balance={user.coins}
        hasDarkMode={user.ownedShopItems.includes("dark")}
        avatarConfiguration={user.avatarConfiguration}
        role={user.role}
        hasSeenIntro={user.hasSeenIntro}
        initialFromHomeOffice={
          requestUrl.pathname.startsWith(`${routes.townSquare}/`) &&
          getCustomerSource(requestUrl.searchParams.getAll("from")) ===
            "home-office"
        }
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
