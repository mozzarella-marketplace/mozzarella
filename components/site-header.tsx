"use client";

import type { FC } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Leaf } from "lucide-react";
import { getMessages } from "@/lib/i18n/messages";
import { LogoutButton } from "./logout-button";

const DEMO_BASIL_LEAF_BALANCE = 240;

export const SiteHeader: FC = () => {
  const { app, navigation, marketplace } = getMessages();
  const pathname = usePathname();
  const isActivePath = (path: string) =>
    pathname === path || pathname.startsWith(`${path}/`);
  const isMarketplaceActive = isActivePath("/marketplace");
  const isFactoryShopActive = isActivePath("/factory-shop");
  const getNavigationLinkClassName = (isActive: boolean) =>
    `block rounded-control px-3 py-1.5 transition-colors duration-standard ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none ${
      isActive
        ? "bg-primary text-primary-foreground hover:bg-primary/90"
        : "text-muted hover:bg-secondary"
    }`;

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-section gap-y-control px-page-inline py-control">
        <Link
          href="/marketplace"
          className="w-48 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
        <nav aria-label={navigation.label}>
          <ul className="flex flex-wrap items-center gap-1 text-label font-medium">
            <li>
              <Link
                href="/marketplace"
                aria-current={isMarketplaceActive ? "page" : undefined}
                className={getNavigationLinkClassName(isMarketplaceActive)}
              >
                {navigation.marketplace}
              </Link>
            </li>
            <li>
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
        <div className="ms-auto flex items-center gap-control">
          <span className="inline-flex items-center gap-1 rounded-pill bg-success-soft px-3 py-1 text-label font-bold text-success-foreground">
            <Leaf aria-hidden="true" className="size-4 shrink-0 fill-current" />
            {marketplace.basilLeaves(DEMO_BASIL_LEAF_BALANCE)}
          </span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
};
