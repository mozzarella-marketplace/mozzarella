"use client";

import { useCallback, useEffect, useRef, useState, type FC } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Leaf } from "lucide-react";
import { routes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";
import { getCustomerSource } from "@/lib/town-square/customer-source";
import { StudentProfileMenu } from "./student-profile-menu";
import { BrandLogo } from "@/components/brand-logo";
import { TownSquareIntro } from "../town-square/_components/town-square-intro";
import type { AvatarConfiguration } from "@/types/avatar";
import type { UserRole } from "@/lib/generated/prisma/enums";

export const SiteHeader: FC<{
  balance: number;
  hasDarkMode: boolean;
  avatarConfiguration: AvatarConfiguration;
  role: UserRole;
  hasSeenIntro: boolean;
  initialFromHomeOffice: boolean;
}> = ({
  balance,
  hasDarkMode,
  avatarConfiguration,
  role,
  hasSeenIntro,
  initialFromHomeOffice,
}) => {
  const { navigation, townSquare } = getMessages();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [introSeen, setIntroSeen] = useState(hasSeenIntro);
  const [introOpen, setIntroOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const autoIntroShown = useRef(false);
  const replayingIntro = useRef(false);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (
      pathname === routes.townSquare &&
      !introSeen &&
      !autoIntroShown.current
    ) {
      autoIntroShown.current = true;
      setIntroOpen(true);
    }
  }, [pathname, introSeen]);

  const closeIntro = useCallback((saved: boolean) => {
    if (saved) setIntroSeen(true);
    setIntroOpen(false);
    if (replayingIntro.current) {
      replayingIntro.current = false;
      requestAnimationFrame(() => profileTriggerRef.current?.focus());
    }
  }, []);
  const isActivePath = (path: string) =>
    pathname === path || pathname.startsWith(`${path}/`);
  const fromHomeOffice = hydrated
    ? pathname.startsWith(`${routes.townSquare}/`) &&
      getCustomerSource(searchParams.getAll("from")) === "home-office"
    : initialFromHomeOffice;
  const isTownSquareActive = isActivePath(routes.townSquare) && !fromHomeOffice;
  const isFactoryShopActive = isActivePath(routes.factoryShop);
  const isHomeOfficeActive = isActivePath(routes.homeOffice) || fromHomeOffice;
  const controlPath =
    role === "admin"
      ? routes.admin
      : role === "teacher"
        ? routes.teacher
        : null;
  const getNavigationLinkClassName = (isActive: boolean) =>
    `flex min-h-10 items-center justify-center rounded-control px-2 py-1.5 text-center font-medium transition-colors duration-standard ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none content:px-3 ${
      isActive
        ? "bg-background text-primary shadow-panel hover:bg-background"
        : "text-muted hover:bg-background hover:text-foreground"
    }`;

  return (
    <>
      <header className="border-b border-border bg-background">
        <div className="mx-auto grid max-w-content grid-cols-[minmax(0,1fr)_auto] items-center gap-x-control gap-y-control px-page-inline py-control content:grid-cols-[1fr_auto_1fr] content:gap-x-section">
          <BrandLogo
            gradientId="header-logo-gradient"
            href={routes.townSquare}
            className="col-start-1 row-start-1 w-28 min-[24rem]:w-32 content:w-40"
          />
          <nav
            aria-label={navigation.label}
            className="col-span-full row-start-2 w-full max-w-md justify-self-center content:col-span-1 content:col-start-2 content:row-start-1 content:w-auto"
          >
            <ul className="flex items-center gap-1 rounded-control bg-neutral-soft px-1 py-0.5 text-label content:w-fit">
              <li className="min-w-0 flex-1 content:flex-none">
                <Link
                  href={routes.townSquare}
                  aria-current={isTownSquareActive ? "page" : undefined}
                  className={getNavigationLinkClassName(isTownSquareActive)}
                >
                  {navigation.townSquare}
                </Link>
              </li>
              <li className="min-w-0 flex-1 content:flex-none">
                <Link
                  href={routes.homeOffice}
                  aria-current={isHomeOfficeActive ? "page" : undefined}
                  className={getNavigationLinkClassName(isHomeOfficeActive)}
                >
                  {navigation.homeOffice}
                </Link>
              </li>
              <li className="min-w-0 flex-1 content:flex-none">
                <Link
                  href={routes.factoryShop}
                  aria-current={isFactoryShopActive ? "page" : undefined}
                  className={getNavigationLinkClassName(isFactoryShopActive)}
                >
                  {navigation.factoryShop}
                </Link>
              </li>
              {controlPath && (
                <li className="min-w-0 flex-1 content:flex-none">
                  <Link
                    href={controlPath}
                    aria-current={
                      isActivePath(controlPath) ? "page" : undefined
                    }
                    className={getNavigationLinkClassName(
                      isActivePath(controlPath),
                    )}
                  >
                    {navigation.controlCar}
                  </Link>
                </li>
              )}
            </ul>
          </nav>
          <div className="col-start-2 row-start-1 flex items-center justify-self-end gap-1 rounded-panel bg-neutral-soft p-1 content:col-start-3 content:gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-tile border border-success/50 bg-success-soft px-2.5 py-1 text-label font-bold text-success-foreground content:gap-2 content:px-3">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-control bg-background/70"
              >
                <Leaf className="size-4 fill-current" />
              </span>
              <bdi aria-hidden="true" className="content:hidden">
                {balance}
              </bdi>
              <span className="hidden content:inline">
                {townSquare.basilLeaves(balance)}
              </span>
              <span className="sr-only content:hidden">
                {townSquare.basilLeaves(balance)}
              </span>
            </span>
            <StudentProfileMenu
              avatarConfiguration={avatarConfiguration}
              hasDarkMode={hasDarkMode}
              triggerRef={profileTriggerRef}
              onReplayIntro={() => {
                replayingIntro.current = true;
                setIntroOpen(true);
              }}
            />
          </div>
        </div>
      </header>
      {introOpen && (
        <TownSquareIntro hasSeenIntro={introSeen} onClose={closeIntro} />
      )}
    </>
  );
};
