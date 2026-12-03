import { headers } from "next/headers";
import type { FC, ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ScrollArea } from "@/components/ui/scroll-area";
import { defaultLocale } from "@/consts/locales";
import { getPageUser } from "@/lib/auth/current-user";
import {
  getLoginUrl,
  getReturnTo,
  RETURN_TO_HEADER,
} from "@/lib/auth/return-to";
import { redirect } from "next/navigation";

const ProtectedLayout: FC<Readonly<{ children: ReactNode }>> = async ({
  children,
}) => {
  const returnTo = getReturnTo((await headers()).get(RETURN_TO_HEADER));
  const user = await getPageUser(returnTo);

  if (!user) {
    redirect(getLoginUrl(returnTo));
  }

  return (
    <div className="flex h-dvh w-full flex-col">
      <SiteHeader balance={user.coins} />
      <div className="flex min-h-0 w-full grow">
        <ScrollArea className="size-full" dir={defaultLocale.direction}>
          <main className="flex min-h-full flex-col">{children}</main>
        </ScrollArea>
      </div>
      <SiteFooter />
    </div>
  );
};

export default ProtectedLayout;
