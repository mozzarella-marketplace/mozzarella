"use client";

import { Popover, Switch } from "radix-ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FC, type RefObject } from "react";
import { CirclePlay } from "lucide-react";
import { defaultLocale } from "@/consts/locales";
import { routes } from "@/consts/routes";
import { getMessages } from "@/lib/i18n/messages";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { StudentAvatar } from "@/components/avatar/student-avatar";
import { NightSauce } from "./night-sauce";
import type { AvatarConfiguration } from "@/types/avatar";
import { LogoutButton } from "./logout-button";
import { useStudentAppearance } from "./student-appearance";

const switchClassName =
  "inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-pill bg-muted p-0.5 transition-colors duration-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[state=checked]:bg-primary motion-reduce:transition-none";
const switchThumbClassName =
  "block size-5 rounded-pill bg-background shadow-panel transition-transform duration-standard rtl:data-[state=checked]:-translate-x-5 ltr:data-[state=checked]:translate-x-5 motion-reduce:transition-none";

export const StudentProfileMenu: FC<{
  avatarConfiguration: AvatarConfiguration;
  hasDarkMode: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onReplayIntro: () => void;
}> = ({ avatarConfiguration, hasDarkMode, triggerRef, onReplayIntro }) => {
  const { auth, factoryShop } = getMessages();
  const { resolvedAppearance, selectAppearance } = useStudentAppearance();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [attemptingPurchase, setAttemptingPurchase] = useState(false);
  const profileHeadingRef = useRef<HTMLHeadingElement>(null);
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const replayingIntro = useRef(false);
  const shopUrl = `${routes.factoryShop}?category=sauces&highlight=dark`;

  useEffect(() => {
    if (!open) {
      setAttemptingPurchase(false);
    }
    return () => {
      if (navigationTimer.current) {
        clearTimeout(navigationTimer.current);
        navigationTimer.current = null;
      }
    };
  }, [open]);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Tooltip
        content={auth.profile.label}
        disabled={open}
        side="top"
        align="start"
      >
        <Popover.Trigger asChild>
          <Button
            type="button"
            ref={triggerRef}
            variant="ghost"
            size="icon-sm"
            className="size-10 rounded-tile border-border bg-background p-0 text-foreground"
            aria-label={auth.profile.label}
          >
            <StudentAvatar
              configuration={avatarConfiguration}
              className="size-auto h-10 w-8"
            />
          </Button>
        </Popover.Trigger>
      </Tooltip>
      <Popover.Portal>
        <Popover.Content
          align="end"
          dir={defaultLocale.direction}
          aria-label={auth.profile.label}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            profileHeadingRef.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            if (replayingIntro.current) {
              event.preventDefault();
              replayingIntro.current = false;
              onReplayIntro();
            }
          }}
          className="z-50 w-56 max-w-(--radix-popover-content-available-width) rounded-panel border border-border bg-background p-1 shadow-floating data-[side=bottom]:translate-y-2 data-[side=top]:-translate-y-2"
        >
          <div className="relative border-b border-border px-content py-control">
            <h2
              ref={profileHeadingRef}
              tabIndex={-1}
              className="mb-2 text-center text-label font-medium"
            >
              {auth.profile.avatarHeading}
            </h2>
            <Tooltip
              content={auth.profile.replayIntro}
              side="top"
              align="start"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1 end-1 size-9 text-muted"
                aria-label={auth.profile.replayIntro}
                onClick={() => {
                  replayingIntro.current = true;
                  setOpen(false);
                }}
              >
                <CirclePlay aria-hidden="true" />
              </Button>
            </Tooltip>
            <div className="relative mx-auto w-fit">
              <StudentAvatar
                configuration={avatarConfiguration}
                size={96}
                className="block"
              />
              {resolvedAppearance === "dark" && (
                <>
                  <span className="sr-only">
                    {factoryShop.activeSauce(factoryShop.darkMode)}
                  </span>
                  <NightSauce className="absolute -end-3 bottom-1 size-8" />
                </>
              )}
            </div>
          </div>
          <div className="border-b border-border px-content py-control">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-label text-muted">
                <NightSauce className="size-6" />
                {factoryShop.darkMode}
              </span>
              {hasDarkMode ? (
                <Switch.Root
                  aria-label={factoryShop.darkMode}
                  checked={resolvedAppearance === "dark"}
                  onCheckedChange={(checked) =>
                    selectAppearance(checked ? "dark" : "default")
                  }
                  className={switchClassName}
                >
                  <Switch.Thumb className={switchThumbClassName} />
                </Switch.Root>
              ) : (
                <Tooltip content={auth.profile.buyDarkMode}>
                  <Link
                    href={shopUrl}
                    onClick={(event) => {
                      if (
                        event.button !== 0 ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return;
                      event.preventDefault();
                      if (navigationTimer.current) return;
                      const navigate = () => {
                        setOpen(false);
                        router.push(shopUrl);
                      };
                      if (
                        window.matchMedia("(prefers-reduced-motion: reduce)")
                          .matches
                      ) {
                        navigate();
                      } else {
                        setAttemptingPurchase(true);
                        navigationTimer.current = setTimeout(() => {
                          setAttemptingPurchase(false);
                          navigationTimer.current = setTimeout(() => {
                            navigationTimer.current = null;
                            navigate();
                          }, 180);
                        }, 180);
                      }
                    }}
                    aria-label={auth.profile.buyDarkMode}
                    data-attempting={attemptingPurchase ? "true" : undefined}
                    className={`${switchClassName} data-[attempting=true]:bg-primary`}
                  >
                    <span
                      aria-hidden="true"
                      data-attempting={attemptingPurchase ? "true" : undefined}
                      className={`${switchThumbClassName} rtl:data-[attempting=true]:-translate-x-3 ltr:data-[attempting=true]:translate-x-3`}
                    />
                  </Link>
                </Tooltip>
              )}
            </div>
          </div>
          <LogoutButton
            variant="ghost"
            className="mt-1 min-h-10 w-full justify-start gap-2 px-content py-2 text-foreground hover:bg-destructive/15 hover:text-destructive"
            errorClassName="px-content py-2 text-caption text-destructive"
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};
