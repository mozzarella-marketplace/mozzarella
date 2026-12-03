import type { FC, ReactNode } from "react";
import { CodeXml, Leaf, Sparkles } from "lucide-react";
import styles from "./status-page.module.css";

export const StatusPage: FC<{
  title: string;
  description: string;
  code?: string;
  alert?: boolean;
  children: ReactNode;
}> = ({ title, description, code, alert, children }) => (
  <main className="flex min-h-dvh items-center justify-center bg-background-subtle px-page-inline py-section text-center">
    <section
      className={`${styles.card} flex w-full max-w-content flex-col items-center gap-content`}
    >
      <div
        aria-hidden="true"
        className={`${styles.scene} relative flex size-56 items-center justify-center`}
      >
        <div
          className={`${styles.ring} absolute size-48 rounded-pill border border-dashed border-accent/30`}
        />
        <div
          className={`${styles.ringInner} absolute size-36 rounded-pill border border-dashed border-primary/20`}
        />
        <div
          className={`${styles.code} relative flex size-24 items-center justify-center rounded-panel bg-primary text-primary-foreground shadow-floating`}
        >
          <CodeXml className="size-12" strokeWidth={1.5} />
        </div>
        <span
          className={`${styles.spark} absolute start-4 top-8 flex size-10 items-center justify-center rounded-pill bg-accent-soft text-accent-foreground shadow-panel`}
        >
          <Sparkles className="size-5" />
        </span>
        <span
          className={`${styles.leaf} absolute end-4 bottom-8 flex size-10 items-center justify-center rounded-pill bg-success-soft text-success-foreground shadow-panel`}
        >
          <Leaf className="size-5" />
        </span>
      </div>
      {code && (
        <p className="text-display font-extrabold text-accent-foreground">
          {code}
        </p>
      )}
      <h1 className="text-heading font-semibold">{title}</h1>
      <p role={alert ? "alert" : undefined} className="text-muted">
        {description}
      </p>
      {children}
    </section>
  </main>
);
