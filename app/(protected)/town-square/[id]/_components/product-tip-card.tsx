"use client";

import { useEffect, useRef, useState, type FC } from "react";
import { apiRoutes } from "@/consts/routes";
import { Lightbulb, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import {
  productTipDeliveryResponseSchema,
  type DeliveredProductTip,
} from "@/lib/product-tips/delivery-response";

type TipState =
  | { kind: "loading" }
  | { kind: "ready"; tip: DeliveredProductTip }
  | { kind: "empty" }
  | { kind: "error"; message: string };

const requestProductTip = async (): Promise<TipState> => {
  try {
    const response = await fetch(apiRoutes.productTips.next, {
      method: "POST",
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        kind: "error",
        message: getRequestErrorMessage(
          response.status,
          getMessages().productTip.error,
        ),
      };
    }

    const parsed = productTipDeliveryResponseSchema.safeParse(
      await response.json(),
    );

    if (!parsed.success) {
      return { kind: "error", message: getMessages().productTip.error };
    }

    return parsed.data.tip
      ? { kind: "ready", tip: parsed.data.tip }
      : { kind: "empty" };
  } catch {
    return { kind: "error", message: getMessages().productTip.error };
  }
};

// Delivers one tip per mount of the card, which happens only when a student actually opens a customer page. The
// request is kept per component instance, so Strict Mode's repeated effect and later rerenders reuse it instead of
// consuming another tip, and a response arriving after the student navigates away is ignored.
export const ProductTipCard: FC = () => {
  const messages = getMessages().productTip;
  const [state, setState] = useState<TipState>({ kind: "loading" });
  const requestRef = useRef<Promise<TipState> | null>(null);

  useEffect(() => {
    let isCurrent = true;

    requestRef.current ??= requestProductTip();
    void requestRef.current.then((result) => {
      if (isCurrent) {
        setState(result);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, []);

  const retry = () => {
    setState({ kind: "loading" });
    const request = requestProductTip();
    requestRef.current = request;
    void request.then((result) => {
      if (requestRef.current === request) {
        setState(result);
      }
    });
  };

  return (
    <section
      aria-label={messages.label}
      className="flex flex-col gap-control rounded-panel border border-accent/40 border-s-4 border-s-accent bg-accent-soft/50 p-content"
    >
      <div
        aria-live="polite"
        aria-busy={state.kind === "loading"}
        className="flex flex-col gap-2"
      >
        <h3 className="flex items-center gap-2 text-title font-bold text-accent-foreground">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-tile bg-accent/50 text-accent-foreground">
            <Lightbulb aria-hidden className="size-4" />
          </span>
          {state.kind === "ready" ? state.tip.title : messages.label}
        </h3>
        {state.kind === "loading" && (
          <p className="text-muted">{messages.loading}</p>
        )}
        {state.kind === "ready" && (
          <>
            <p>{state.tip.body}</p>
            <p className="rounded-control bg-background p-control font-medium">
              <span className="font-bold text-accent-foreground">
                {messages.actionLabel}
              </span>{" "}
              {state.tip.action}
            </p>
          </>
        )}
        {state.kind === "empty" && (
          <p className="text-muted">{messages.empty}</p>
        )}
        {state.kind === "error" && (
          <div className="flex flex-wrap items-center justify-center gap-control">
            <p className="text-destructive">{state.message}</p>
            <Button type="button" onClick={retry}>
              <RotateCcw aria-hidden />
              {messages.retry}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};
