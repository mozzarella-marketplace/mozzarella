import React, { type FC } from "react";
import { Store } from "lucide-react";
import { LoadingState, SkeletonBlock } from "@/components/loading-skeleton";
import { getMessages } from "@/lib/i18n/messages";

const FactoryShopLoading: FC = () => {
  const { factoryShop, navigation } = getMessages();
  return (
    <LoadingState className="mx-auto flex w-full max-w-content grow flex-col gap-section px-page-inline py-section content:min-h-0">
      <header className="flex shrink-0 flex-col gap-content rounded-panel border border-border bg-background bg-linear-to-br from-primary/15 from-[-10%] via-background to-primary/15 to-[110%] p-content shadow-panel content:flex-row content:items-center content:justify-between content:gap-section content:px-section rtl:bg-linear-to-bl">
        <div className="flex min-w-0 items-start gap-control">
          <span className="flex size-18 shrink-0 items-center justify-center rounded-tile bg-secondary text-secondary-foreground shadow-panel">
            <Store className="size-9" />
          </span>
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-page-heading font-extrabold">
              {navigation.factoryShop}
            </h1>
            <p className="max-w-prose text-muted">{factoryShop.description}</p>
          </div>
        </div>
        <SkeletonBlock className="h-10 w-32" />
      </header>
      <div className="grid w-full gap-section content:min-h-0 content:flex-1 content:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div className="flex w-full max-w-60 flex-col items-center gap-control justify-self-center rounded-panel border-4 border-primary/60 bg-secondary p-content pb-14 content:max-w-72">
          <SkeletonBlock className="h-7 w-28 bg-background/70" />
          <SkeletonBlock className="size-36 bg-background/70 content:size-56" />
        </div>
        <div className="flex min-w-0 flex-col gap-content">
          <SkeletonBlock className="h-12 w-full" />
          <div className="grid grid-cols-2 gap-content min-[36rem]:grid-cols-3 min-[64rem]:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div
                key={index}
                className="flex flex-col gap-2 rounded-tile border border-border bg-background p-2"
              >
                <SkeletonBlock className="aspect-2/1 w-full" />
                <SkeletonBlock className="mx-auto h-4 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </LoadingState>
  );
};

export default FactoryShopLoading;
