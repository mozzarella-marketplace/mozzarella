import type { FC } from "react";
import { Leaf, Sparkles, Store } from "lucide-react";
import { getMessages } from "@/lib/i18n/messages";
import styles from "./factory-shop.module.css";

const FactoryShopPage: FC = () => {
  const { navigation, factoryShop } = getMessages();

  return (
    <section className="mx-auto flex w-full max-w-content grow items-center px-page-inline py-section">
      <article
        className={`${styles.card} relative grid w-full overflow-hidden rounded-panel border border-border bg-linear-to-bl from-secondary via-background to-accent-soft text-foreground shadow-floating content:grid-cols-2`}
      >
        <div className="relative z-10 flex flex-col items-start justify-center gap-content p-section text-start">
          <span
            className={`${styles.badge} inline-flex items-center gap-2 rounded-pill border border-accent/40 bg-accent-soft px-4 py-2 text-label font-bold text-accent-foreground`}
          >
            <span
              className="size-2 rounded-pill bg-accent"
              aria-hidden="true"
            />
            {factoryShop.comingSoon}
          </span>
          <h1 className={`${styles.heading} font-extrabold`}>
            {navigation.factoryShop}
          </h1>
          <p className="text-title font-semibold text-accent-foreground">
            {factoryShop.headline}
          </p>
        </div>
        <div
          aria-hidden="true"
          className={`${styles.scene} relative flex min-h-64 items-center justify-center overflow-hidden content:min-h-96`}
        >
          <div
            className={`${styles.ring} absolute size-64 rounded-pill border border-accent/30`}
          />
          <div
            className={`${styles.ringInner} absolute size-48 rounded-pill border border-accent/20`}
          />
          <div
            className={`${styles.shop} relative flex size-36 items-center justify-center rounded-panel bg-accent text-accent-foreground shadow-floating`}
          >
            <Store className="size-16" strokeWidth={1.5} />
          </div>
          <span
            className={`${styles.spark} absolute top-10 end-10 flex size-12 items-center justify-center rounded-pill bg-accent-soft text-accent-foreground shadow-panel`}
          >
            <Sparkles className="size-6" />
          </span>
          <span
            className={`${styles.leaf} absolute bottom-10 start-10 flex size-12 items-center justify-center rounded-pill bg-success-soft text-success-foreground shadow-panel`}
          >
            <Leaf className="size-6" />
          </span>
        </div>
      </article>
    </section>
  );
};

export default FactoryShopPage;
