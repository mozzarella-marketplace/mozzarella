"use client";

import type { FC } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Leaf } from "lucide-react";
import { getMessages } from "@/lib/i18n/messages";
import { LogoutButton } from "./logout-button";

export const SiteHeader: FC<{ balance: number }> = ({ balance }) => {
  const { app, navigation, marketplace } = getMessages();
  const pathname = usePathname();
  const isActivePath = (path: string) =>
    pathname === path || pathname.startsWith(`${path}/`);
  const isMarketplaceActive = isActivePath("/marketplace");
  const isFactoryShopActive = isActivePath("/factory-shop");
  const getNavigationLinkClassName = (isActive: boolean) =>
    `flex min-h-10 items-center justify-center rounded-control px-3 py-1.5 text-center font-medium transition-colors duration-standard ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none ${
      isActive
        ? "bg-background text-primary shadow-panel hover:bg-background"
        : "text-muted hover:bg-background hover:text-foreground"
    }`;

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto grid max-w-content grid-cols-[minmax(0,1fr)_auto] items-center gap-x-control gap-y-control px-page-inline py-control content:grid-cols-[1fr_auto_1fr] content:gap-x-section">
        <Link
          href="/marketplace"
          className="col-start-1 row-start-1 w-28 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary min-[24rem]:w-32 content:w-40"
        >
          <Image
            src="/logo-horizontal.svg"
            alt={app.title}
            width={984}
            height={244}
            sizes="192px"
            className="h-auto w-full"
          />
        </Link>
        <nav
          aria-label={navigation.label}
          className="col-span-full row-start-2 w-full max-w-md justify-self-center content:col-span-1 content:col-start-2 content:row-start-1 content:w-auto"
        >
          <ul className="flex items-center gap-1 rounded-control bg-neutral-soft px-1 py-0.5 text-label content:w-fit">
            <li className="flex-1 content:flex-none">
              <Link
                href="/marketplace"
                aria-current={isMarketplaceActive ? "page" : undefined}
                className={getNavigationLinkClassName(isMarketplaceActive)}
              >
                {navigation.marketplace}
              </Link>
            </li>
            <li className="flex-1 content:flex-none">
              <Link
                href="/factory-shop"
                aria-current={isFactoryShopActive ? "page" : undefined}
                className={getNavigationLinkClassName(isFactoryShopActive)}
              >
                {navigation.factoryShop}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="col-start-2 row-start-1 flex items-center justify-self-end gap-control content:col-start-3">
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
              {marketplace.basilLeaves(balance)}
            </span>
            <span className="sr-only content:hidden">
              {marketplace.basilLeaves(balance)}
            </span>
          </span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
};
