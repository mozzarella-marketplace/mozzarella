import { LoginForm } from "./_components/login-form";
import { BrandLogo } from "@/components/brand-logo";
import { redirect } from "next/navigation";
import { getPageUser } from "@/lib/auth/current-user";
import { getReturnTo } from "@/lib/auth/return-to";
import { getLoginDestination } from "@/lib/auth/user-roles";
import type { FC } from "react";

const LoginPage: FC<{
  searchParams: Promise<{ returnTo?: string | string[] }>;
}> = async ({ searchParams }) => {
  const requestedReturnTo = (await searchParams).returnTo;
  const returnTo = getReturnTo(
    typeof requestedReturnTo === "string" ? requestedReturnTo : undefined,
  );
  const user = await getPageUser(returnTo);

  if (user) {
    redirect(getLoginDestination(user.role, returnTo));
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-section bg-background-subtle px-page-inline py-section text-center">
      <header className="flex flex-col items-center">
        <BrandLogo
          gradientId="login-logo-gradient"
          className="w-64 cursor-default"
          priority
        />
      </header>

      <section className="relative flex w-full max-w-lg flex-col items-center">
        <LoginForm returnTo={returnTo} />
      </section>
    </main>
  );
};

export default LoginPage;
