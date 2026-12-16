import React, { type FC } from "react";
import { LoadingState, SkeletonBlock } from "@/components/loading-skeleton";

const LoginLoading: FC = () => (
  <main>
    <LoadingState className="flex min-h-dvh flex-col items-center justify-center gap-section bg-background-subtle px-page-inline py-section text-center">
      <header className="flex flex-col items-center">
        <SkeletonBlock className="h-16 w-64" />
      </header>
      <div className="flex w-full max-w-lg flex-col gap-content rounded-panel border border-border bg-background p-content text-start shadow-panel content:p-section">
        {[0, 1].map((index) => (
          <div key={index} className="flex flex-col gap-2">
            <SkeletonBlock className="h-5 w-28" />
            <SkeletonBlock className="h-14 w-full bg-neutral-soft" />
          </div>
        ))}
        <SkeletonBlock className="mt-2 h-12 w-full" />
      </div>
    </LoadingState>
  </main>
);

export default LoginLoading;
