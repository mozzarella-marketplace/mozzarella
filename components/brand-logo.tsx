"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FC,
  type HTMLAttributes,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { getMessages } from "@/lib/i18n/messages";
import { CheeseLogo } from "./cheese-logo";
import styles from "./brand-logo.module.css";

export const BrandLogo: FC<{
  gradientId: string;
  href?: string;
  className: string;
  priority?: boolean;
}> = ({ gradientId, href, className, priority = false }) => {
  const { app } = getMessages();
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClick = useRef(false);
  const [animating, setAnimating] = useState(false);

  const cancelHold = useCallback(() => {
    if (holdTimer.current !== null) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }, []);

  const startHold = () => {
    cancelHold();
    if (
      animating ||
      document.hidden ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      suppressClick.current = true;
      setAnimating(true);
    }, 3000);
  };

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reset = () => {
      cancelHold();
      setAnimating(false);
    };
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    preference.addEventListener("change", reset);
    return () => {
      cancelHold();
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
      preference.removeEventListener("change", reset);
    };
  }, [cancelHold]);

  const controlProps: HTMLAttributes<HTMLElement> & {
    "data-cheese-pull": boolean;
  } = {
    "aria-label": app.title,
    draggable: false,
    className: `${styles.logo} relative block shrink-0 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${className}`,
    "data-cheese-pull": animating,
    onPointerDown: (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      suppressClick.current = false;
      startHold();
    },
    onPointerUp: cancelHold,
    onPointerLeave: cancelHold,
    onPointerCancel: cancelHold,
    onBlur: cancelHold,
    onKeyDown: (event) => {
      if (event.key === "Enter") suppressClick.current = false;
      if (event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) startHold();
    },
    onKeyUp: (event) => {
      if (event.key === " ") {
        event.preventDefault();
        cancelHold();
      }
    },
    onClick: (event) => {
      if (suppressClick.current) event.preventDefault();
    },
  };

  const artwork = (
    <>
      <Image
        src="/logo-horizontal.svg"
        alt=""
        width={984}
        height={244}
        sizes="192px"
        priority={priority}
        draggable={false}
        className={`${styles.wordmark} h-auto w-full`}
      />
      <span
        className={styles.symbol}
        onAnimationEnd={() => setAnimating(false)}
      >
        <CheeseLogo gradientId={gradientId} viewBox="0 0 320 212" />
      </span>
    </>
  );

  return href ? (
    <Link href={href} {...controlProps}>
      {artwork}
    </Link>
  ) : (
    <button type="button" {...controlProps}>
      {artwork}
    </button>
  );
};
